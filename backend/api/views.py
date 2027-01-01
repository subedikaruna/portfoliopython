import hashlib
from datetime import timedelta

from django.conf import settings
from django.db.models import Q
from django.http import Http404, HttpResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .auth import SESSION_KEY, CanReadJournal, enforce_csrf, verify_google_token
from .mail import deliver
from .models import (
    BlogPost, ContactMessage, JournalEntry, JournalImage, JourneyItem,
    Profile, Project, SkillGroup, live,
)
from .serializers import (
    BlogPostSerializer,
    ContactMessageSerializer,
    JournalEntrySerializer,
    JournalListSerializer,
    JourneyItemSerializer,
    ProfileSerializer,
    ProjectSerializer,
    SkillGroupSerializer,
)


class PublicView:
    permission_classes = [AllowAny]
    authentication_classes = []


class ProfileDetailView(PublicView, generics.RetrieveAPIView):
    serializer_class = ProfileSerializer

    def get_object(self):
        profile = Profile.objects.first()
        if profile is None:
            raise Http404
        return profile


class ProjectListView(PublicView, generics.ListAPIView):
    queryset = Project.objects.filter(published=True).prefetch_related('gallery')
    serializer_class = ProjectSerializer


class ProjectDetailView(PublicView, generics.RetrieveAPIView):
    queryset = Project.objects.filter(published=True).prefetch_related('gallery')
    serializer_class = ProjectSerializer


class BlogPostListView(PublicView, generics.ListAPIView):
    serializer_class = BlogPostSerializer

    def get_queryset(self):
        return BlogPost.objects.filter(live())


class BlogPostDetailView(PublicView, generics.RetrieveAPIView):
    serializer_class = BlogPostSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return BlogPost.objects.filter(live())


class AboutView(PublicView, APIView):
    def get(self, request):
        return Response({
            'skills': SkillGroupSerializer(SkillGroup.objects.all(), many=True).data,
            'journey': JourneyItemSerializer(JourneyItem.objects.all(), many=True).data,
        })


# --- Contact ---------------------------------------------------------------

def sender_key(request):
    """A salted hash of the client address, so raw IPs are never stored."""
    meta = request.META
    forwarded = meta.get('HTTP_X_FORWARDED_FOR', '').split(',')[0].strip()
    address = meta.get('HTTP_CF_CONNECTING_IP') or forwarded or meta.get('REMOTE_ADDR', '')
    return hashlib.sha256(f'{settings.SECRET_KEY}:{address}'.encode()).hexdigest()


class ContactMessageCreateView(PublicView, APIView):
    def post(self, request):
        serializer = ContactMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sent = Response({'detail': 'Your message has been delivered.'}, status=status.HTTP_201_CREATED)
        if serializer.validated_data.pop('website', ''):
            return sent  # a bot filled the hidden field: accept and discard

        # Counted in the database so the limit holds across server processes. The
        # overall cap still applies when someone forges their forwarding headers.
        key = sender_key(request)
        recent = ContactMessage.objects.filter(sent_at__gte=timezone.now() - timedelta(hours=1))
        if (recent.filter(sender_key=key).count() >= settings.CONTACT_LIMIT_PER_SENDER
                or recent.count() >= settings.CONTACT_LIMIT_TOTAL):
            return Response(
                {'detail': 'Too many messages were sent recently. Please try again in an hour.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        message = serializer.save(sender_key=key)
        if deliver(message):
            return sent
        return Response(
            {'detail': 'Your message was saved, but the email notification failed, so a reply may '
                       'take longer. There is no need to send it again.', 'saved': True},
            status=status.HTTP_502_BAD_GATEWAY,
        )


# --- Sign-in ---------------------------------------------------------------

class SessionView(APIView):
    """GET describes the visitor, POST signs in with Google, DELETE signs out."""
    permission_classes = [AllowAny]
    throttle_scope = 'sign-in'

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == 'POST' else []

    def describe(self, request, visitor):
        response = Response({
            'email': getattr(visitor, 'email', None),
            'name': getattr(visitor, 'name', None),
            'is_admin': getattr(visitor, 'is_site_admin', False),
            'can_read_journal': getattr(visitor, 'can_read_journal', False),
            'csrf_token': get_token(request._request),
            'google_client_id': settings.GOOGLE_CLIENT_ID,
        })
        response['Cache-Control'] = 'private, no-store'
        return response

    def get(self, request):
        return self.describe(request, request.user)

    def post(self, request):
        enforce_csrf(request._request)
        visitor = verify_google_token(str(request.data.get('credential', '')))
        request.session.cycle_key()
        request.session[SESSION_KEY] = {'email': visitor.email, 'name': visitor.name}
        return self.describe(request, visitor)

    def delete(self, request):
        enforce_csrf(request._request)
        request.session.flush()
        return self.describe(request, None)


# --- Private journal -------------------------------------------------------

class JournalView:
    permission_classes = [CanReadJournal]

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response['Cache-Control'] = 'private, no-store'
        return response

    def get_queryset(self):
        return JournalEntry.objects.filter(live())


class JournalListView(JournalView, generics.ListAPIView):
    serializer_class = JournalListSerializer


class JournalDetailView(JournalView, generics.RetrieveAPIView):
    serializer_class = JournalEntrySerializer
    lookup_field = 'slug'


class JournalImageView(JournalView, APIView):
    def get(self, request, pk):
        if not request.user.is_site_admin:
            used = Q(cover=pk) | Q(body__contains=str(pk))
            if not JournalEntry.objects.filter(live(), used).exists():
                raise Http404
        image = generics.get_object_or_404(JournalImage, pk=pk)
        response = HttpResponse(bytes(image.data), content_type='image/webp')
        response['X-Content-Type-Options'] = 'nosniff'
        return response

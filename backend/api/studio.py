"""Content management endpoints. Every view here is admin-only (the project default)."""
import logging
import threading

import requests
from django.conf import settings
from django.utils.text import slugify
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from rest_framework.views import APIView

from .auth import IsSiteAdmin
from .images import to_webp, validate_upload
from .mail import deliver
from .models import (
    AuthorizedReader, BlogPost, ContactMessage, JournalEntry, JournalImage,
    JourneyItem, Profile, Project, ProjectImage, SkillGroup,
)
from .serializers import (
    JournalEntrySerializer, JourneyItemSerializer, ReaderSerializer,
    SkillGroupSerializer, StudioBlogSerializer, StudioGallerySerializer,
    StudioMessageSerializer, StudioProfileSerializer, StudioProjectSerializer,
)

logger = logging.getLogger(__name__)


def rebuild_frontend():
    """Ask Vercel for a fresh build, without holding up the response."""
    def call():
        try:
            requests.post(settings.VERCEL_DEPLOY_HOOK_URL, timeout=10).raise_for_status()
        except requests.RequestException as error:
            logger.warning('Deploy hook failed: %s', type(error).__name__)

    if settings.VERCEL_DEPLOY_HOOK_URL:
        threading.Thread(target=call, daemon=True).start()


class StudioViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSiteAdmin]


class PublicContentViewSet(StudioViewSet):
    def perform_create(self, serializer):
        super().perform_create(serializer)
        rebuild_frontend()

    def perform_update(self, serializer):
        super().perform_update(serializer)
        rebuild_frontend()

    def perform_destroy(self, instance):
        super().perform_destroy(instance)
        rebuild_frontend()


def unique_slug(model, title, max_length):
    base = slugify(title)[:max_length - 5] or 'entry'
    slug, n = base, 2
    while model.objects.filter(slug=slug).exists():
        slug, n = f'{base}-{n}', n + 1
    return slug


class ProfileViewSet(PublicContentViewSet):
    queryset = Profile.objects.all()
    serializer_class = StudioProfileSerializer


class ProjectViewSet(PublicContentViewSet):
    queryset = Project.objects.prefetch_related('gallery')
    serializer_class = StudioProjectSerializer


class GalleryViewSet(StudioViewSet):
    queryset = ProjectImage.objects.all()
    serializer_class = StudioGallerySerializer


class BlogViewSet(PublicContentViewSet):
    queryset = BlogPost.objects.all()
    serializer_class = StudioBlogSerializer

    def perform_create(self, serializer):
        data = serializer.validated_data
        serializer.save(slug=data.get('slug') or unique_slug(BlogPost, data['title'], 50))
        rebuild_frontend()


class JournalViewSet(StudioViewSet):
    queryset = JournalEntry.objects.all()
    serializer_class = JournalEntrySerializer

    def perform_create(self, serializer):
        data = serializer.validated_data
        serializer.save(slug=data.get('slug') or unique_slug(JournalEntry, data['title'], 220))


class JournalImageUpload(APIView):
    permission_classes = [IsSiteAdmin]

    def post(self, request):
        upload = request.FILES.get('image')
        if upload is None:
            raise ValidationError({'image': 'Choose an image to upload.'})
        image = JournalImage.objects.create(data=to_webp(validate_upload(upload)))
        return Response({'id': image.id}, status=status.HTTP_201_CREATED)


class ReaderViewSet(StudioViewSet):
    queryset = AuthorizedReader.objects.all()
    serializer_class = ReaderSerializer


class MessageViewSet(mixins.ListModelMixin, mixins.UpdateModelMixin,
                     mixins.DestroyModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsSiteAdmin]
    queryset = ContactMessage.objects.all()
    serializer_class = StudioMessageSerializer

    @action(detail=True, methods=['post'])
    def resend(self, request, pk=None):
        message = self.get_object()
        if not deliver(message):
            return Response({'detail': 'Email delivery failed again. Check the mail settings on the server.'},
                            status=status.HTTP_502_BAD_GATEWAY)
        return Response(self.get_serializer(message).data)


class SkillViewSet(StudioViewSet):
    queryset = SkillGroup.objects.all()
    serializer_class = SkillGroupSerializer


class JourneyViewSet(StudioViewSet):
    queryset = JourneyItem.objects.all()
    serializer_class = JourneyItemSerializer


class StudioRouter(DefaultRouter):
    include_root_view = False


router = StudioRouter()
router.register('profile', ProfileViewSet)
router.register('projects', ProjectViewSet)
router.register('gallery', GalleryViewSet)
router.register('blogs', BlogViewSet)
router.register('journal', JournalViewSet)
router.register('readers', ReaderViewSet)
router.register('messages', MessageViewSet)
router.register('skills', SkillViewSet)
router.register('journey', JourneyViewSet)

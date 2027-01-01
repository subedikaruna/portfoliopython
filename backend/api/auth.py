"""Google sign-in, sessions and permissions for the journal and the studio.

The browser sends a Google ID token once. After it is verified, only the email
address is kept in a server-side session. Access is looked up on every request,
so removing a reader takes effect immediately.
"""
import logging
from dataclasses import dataclass

from django.conf import settings
from django.middleware.csrf import CsrfViewMiddleware
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import exceptions, permissions
from rest_framework.authentication import BaseAuthentication

from .models import GMAIL_DOMAINS, AuthorizedReader, email_key

logger = logging.getLogger(__name__)
SESSION_KEY = 'visitor'


@dataclass(frozen=True)
class Visitor:
    email: str
    name: str
    is_authenticated = True

    @property
    def pk(self):  # the throttle identifies people by this
        return email_key(self.email)

    @property
    def is_site_admin(self):
        return email_key(self.email) in {email_key(e) for e in settings.ADMIN_EMAILS}

    @property
    def can_read_journal(self):
        return self.is_site_admin or AuthorizedReader.objects.filter(key=email_key(self.email)).exists()


class _CsrfCheck(CsrfViewMiddleware):
    def _reject(self, request, reason):
        return reason


def enforce_csrf(request):
    check = _CsrfCheck(lambda _request: None)
    check.process_request(request)
    reason = check.process_view(request, None, (), {})
    if reason:
        raise exceptions.PermissionDenied(f'CSRF check failed: {reason}')


class VisitorAuthentication(BaseAuthentication):
    def authenticate(self, request):
        data = request._request.session.get(SESSION_KEY)
        if not data:
            return None
        enforce_csrf(request._request)
        return Visitor(**data), None

    def authenticate_header(self, request):
        return 'Session'  # makes signed-out requests a 401 rather than a 403


class IsSiteAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(getattr(request.user, 'is_site_admin', False))


class CanReadJournal(permissions.BasePermission):
    message = 'This Google account is not on the journal reader list.'

    def has_permission(self, request, view):
        return bool(getattr(request.user, 'can_read_journal', False))


def verify_google_token(token):
    """Return a Visitor for a valid Google ID token, or raise AuthenticationFailed."""
    if not settings.GOOGLE_CLIENT_ID:
        raise exceptions.APIException('Google sign-in is not configured.')
    try:
        # Checks the signature, audience, issuer and expiry.
        claims = id_token.verify_oauth2_token(
            token, google_requests.Request(), settings.GOOGLE_CLIENT_ID, clock_skew_in_seconds=10
        )
    except Exception as error:
        logger.warning('Rejected Google sign-in: %s', type(error).__name__)
        raise exceptions.AuthenticationFailed('Google could not verify that sign-in.')

    email = str(claims.get('email', '')).lower()
    # Google only vouches for an address it hosts: Gmail, or Workspace (`hd`).
    hosted = email.rpartition('@')[2] in GMAIL_DOMAINS or claims.get('hd')
    if not email or claims.get('email_verified') is not True or not hosted:
        raise exceptions.AuthenticationFailed('Please use a verified Gmail account.')
    return Visitor(email=email, name=str(claims.get('name', ''))[:100])

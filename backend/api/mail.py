"""Delivery of contact form messages to CONTACT_EMAIL."""
import logging

import requests
from django.conf import settings
from django.core.mail import EmailMessage

logger = logging.getLogger(__name__)


def deliver(message):
    """Email a ContactMessage and record the outcome. Returns True when accepted."""
    subject = ' '.join(f'Portfolio: {message.subject}'.split())
    body = (
        f'Name: {message.name}\n'
        f'Email: {message.email}\n'
        f'Subject: {message.subject}\n'
        f'Sent: {message.sent_at:%d %B %Y, %H:%M} UTC\n\n'
        f'{message.message}\n\n'
        '--\nReply to this email to answer the sender directly.'
    )
    try:
        if not settings.CONTACT_EMAIL:
            raise RuntimeError('CONTACT_EMAIL is not set')
        if settings.RESEND_API_KEY:
            response = requests.post(
                'https://api.resend.com/emails',
                headers={'Authorization': f'Bearer {settings.RESEND_API_KEY}'},
                json={
                    'from': settings.DEFAULT_FROM_EMAIL,
                    'to': [settings.CONTACT_EMAIL],
                    'reply_to': message.email,
                    'subject': subject,
                    'text': body,
                },
                timeout=15,
            )
            if not response.ok:
                raise RuntimeError(f'Resend answered {response.status_code}: {response.text[:300]}')
        elif settings.EMAIL_HOST:
            EmailMessage(
                subject, body, settings.DEFAULT_FROM_EMAIL,
                [settings.CONTACT_EMAIL], reply_to=[message.email],
            ).send()
        else:
            raise RuntimeError('neither RESEND_API_KEY nor EMAIL_HOST is set')
    except Exception as error:
        logger.error('Contact message %s was not emailed: %s', message.pk, error)
        return False

    message.email_delivered = True
    message.save(update_fields=['email_delivered'])
    return True

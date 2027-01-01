import datetime
import io
import json
import shutil
import tempfile
import time
from unittest.mock import patch

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from google.auth import crypt, jwt
from PIL import Image

from .models import (
    AuthorizedReader, BlogPost, ContactMessage, JournalEntry, JournalImage, Profile, Project, email_key,
)

CLIENT_ID = 'test-client.apps.googleusercontent.com'
ADMIN = 'owner.name@gmail.com'
MEDIA = tempfile.mkdtemp()


def make_key():
    """A key pair and certificate, standing in for Google's signing key."""
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'test')])
    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(1).not_valid_before(now - datetime.timedelta(days=1))
            .not_valid_after(now + datetime.timedelta(days=1)).sign(key, hashes.SHA256()))
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL,
                            serialization.NoEncryption())
    return crypt.RSASigner.from_string(pem, key_id='k1'), cert.public_bytes(serialization.Encoding.PEM).decode()


SIGNER, CERT = make_key()
OTHER_SIGNER, _ = make_key()


def google_token(email, signer=SIGNER, **claims):
    now = int(time.time())
    payload = {'iss': 'https://accounts.google.com', 'aud': CLIENT_ID, 'sub': '1', 'iat': now, 'exp': now + 3600,
               'email': email, 'email_verified': True, 'name': 'Test Person', **claims}
    return jwt.encode(signer, payload).decode()


def picture(name='a.png', fmt='PNG', size=(40, 30)):
    buffer = io.BytesIO()
    Image.new('RGB', size, 'orange').save(buffer, fmt)
    return SimpleUploadedFile(name, buffer.getvalue(), content_type='image/png')


@override_settings(
    GOOGLE_CLIENT_ID=CLIENT_ID, ADMIN_EMAILS=[ADMIN], CONTACT_EMAIL='inbox@example.com', RESEND_API_KEY='',
    EMAIL_HOST='smtp.example.com', MEDIA_ROOT=MEDIA, VERCEL_DEPLOY_HOOK_URL='',
    STORAGES={'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
              'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'}},
)
class ApiTestCase(TestCase):
    """CSRF checks stay on, as in a browser."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        certs = patch('google.oauth2.id_token._fetch_certs', return_value={'k1': CERT})
        certs.start()
        self.addCleanup(certs.stop)
        self.client = Client(enforce_csrf_checks=True)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def csrf(self):
        return {'X-CSRFToken': self.client.get('/api/auth/session/').json()['csrf_token']}

    def sign_in(self, email, **kwargs):
        return self.client.post('/api/auth/session/', json.dumps({'credential': google_token(email, **kwargs)}),
                                content_type='application/json', headers=self.csrf())

    def send(self, method, url, data=None, **kwargs):
        return getattr(self.client, method)(url, json.dumps(data or {}), content_type='application/json',
                                            headers=self.csrf(), **kwargs)


class PublicApiTests(ApiTestCase):
    def test_existing_endpoints_keep_their_shape(self):
        Profile.objects.create(name='Karuna', tagline='t', bio='b')
        project = Project.objects.create(title='P', description='d', tags='a,b', live_demo_url='https://x.com')
        BlogPost.objects.create(title='B', slug='b', headline_1='h', description_1='word ' * 500)
        self.assertEqual(self.client.get('/api/profile/').json()['name'], 'Karuna')
        self.assertEqual(self.client.get('/api/projects/').json()[0]['title'], 'P')
        self.assertIn('microlink', self.client.get(f'/api/projects/{project.pk}/').json()['image'])
        post = self.client.get('/api/blogs/b/').json()
        self.assertEqual((post['headline_1'], post['reading_minutes']), ('h', 3))

    def test_missing_profile_is_404(self):
        self.assertEqual(self.client.get('/api/profile/').status_code, 404)

    def test_hidden_and_scheduled_content_is_not_public(self):
        hidden = Project.objects.create(title='P', description='d', tags='', published=False)
        BlogPost.objects.create(title='B', slug='draft', headline_1='h', description_1='d', published=False)
        BlogPost.objects.create(title='B', slug='later', headline_1='h', description_1='d',
                                published_at=datetime.date.today() + datetime.timedelta(days=3))
        self.assertEqual(self.client.get('/api/projects/').json(), [])
        self.assertEqual(self.client.get('/api/blogs/').json(), [])
        for url in (f'/api/projects/{hidden.pk}/', '/api/blogs/draft/', '/api/blogs/later/'):
            self.assertEqual(self.client.get(url).status_code, 404)


class SignInTests(ApiTestCase):
    def test_bad_tokens_are_rejected(self):
        past = int(time.time()) - 7200
        for bad in ({'signer': OTHER_SIGNER}, {'aud': 'someone-else'}, {'iss': 'https://evil.example'},
                    {'iat': past, 'exp': past + 60}, {'email_verified': False}):
            with self.subTest(bad=bad):
                self.assertEqual(self.sign_in(ADMIN, **bad).status_code, 401)
                self.assertIsNone(self.client.get('/api/auth/session/').json()['email'])
        self.assertEqual(self.sign_in('me@example.com').status_code, 401)  # Google does not host this address

    def test_sign_in_needs_csrf_token(self):
        response = self.client.post('/api/auth/session/', {'credential': google_token(ADMIN)})
        self.assertEqual(response.status_code, 403)

    def test_switching_account(self):
        self.sign_in('stranger@gmail.com')
        self.assertTrue(self.sign_in(ADMIN).json()['is_admin'])

    def test_sign_out(self):
        self.assertTrue(self.sign_in(ADMIN).json()['is_admin'])
        self.assertEqual(self.client.delete('/api/auth/session/', headers=self.csrf()).status_code, 200)
        self.assertEqual(self.client.get('/api/studio/readers/').status_code, 401)

    def test_gmail_variants_match(self):
        self.assertEqual(email_key('Owner.Name+x@googlemail.com'), email_key(ADMIN))
        self.assertNotEqual(email_key('a.b@work.com'), email_key('ab@work.com'))


class JournalAccessTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.image = JournalImage.objects.create(data=b'img')
        self.hidden_image = JournalImage.objects.create(data=b'img')
        JournalEntry.objects.create(title='Open', slug='open', body=f'secret ![](journal:{self.image.pk})', published=True)
        JournalEntry.objects.create(title='Draft', slug='draft', body=f'![](journal:{self.hidden_image.pk})')
        self.urls = ['/api/journal/', '/api/journal/open/', f'/api/journal/images/{self.image.pk}/']

    def statuses(self):
        return [self.client.get(url).status_code for url in self.urls]

    def test_anonymous(self):
        self.assertEqual(self.statuses(), [401] * 3)
        self.assertNotContains(self.client.get('/api/journal/open/'), 'secret', status_code=401)

    def test_signed_in_but_not_listed(self):
        self.assertFalse(self.sign_in('stranger@gmail.com').json()['can_read_journal'])
        self.assertEqual(self.statuses(), [403] * 3)

    def test_listed_reader_until_removed(self):
        reader = AuthorizedReader.objects.create(email='Friend.One@gmail.com')
        self.assertTrue(self.sign_in('friendone@gmail.com').json()['can_read_journal'])
        self.assertEqual(self.statuses(), [200] * 3)
        self.assertIn('no-store', self.client.get('/api/journal/open/')['Cache-Control'])
        self.assertEqual([e['slug'] for e in self.client.get('/api/journal/').json()], ['open'])
        self.assertEqual(self.client.get('/api/journal/draft/').status_code, 404)
        self.assertEqual(self.client.get(f'/api/journal/images/{self.hidden_image.pk}/').status_code, 404)
        reader.delete()
        self.assertEqual(self.statuses(), [403] * 3)  # same session, immediate effect


class StudioTests(ApiTestCase):
    endpoints = ['profile', 'projects', 'gallery', 'blogs', 'journal', 'readers', 'messages', 'skills', 'journey']

    def test_only_the_admin_gets_in(self):
        AuthorizedReader.objects.create(email='friend@gmail.com')
        for email, expected in ((None, 401), ('friend@gmail.com', 403), (ADMIN, 200)):
            if email:
                self.sign_in(email)
            for name in self.endpoints:
                with self.subTest(email=email, name=name):
                    self.assertEqual(self.client.get(f'/api/studio/{name}/').status_code, expected)
            if expected != 200:
                self.assertEqual(self.send('post', '/api/studio/readers/', {'email': 'x@gmail.com'}).status_code, expected)
                self.assertEqual(self.send('post', '/api/studio/journal-images/').status_code, expected)
        self.assertEqual(AuthorizedReader.objects.count(), 1)

    def test_writes_need_csrf_token(self):
        self.sign_in(ADMIN)
        self.assertEqual(self.client.post('/api/studio/readers/', {'email': 'x@gmail.com'}).status_code, 403)

    def test_manage_readers(self):
        self.sign_in(ADMIN)
        created = self.send('post', '/api/studio/readers/', {'email': 'New.Reader@gmail.com', 'note': 'Cousin'})
        self.assertEqual(created.status_code, 201)
        self.assertEqual(self.send('post', '/api/studio/readers/', {'email': 'newreader@gmail.com'}).status_code, 400)
        self.assertEqual(self.send('post', '/api/studio/readers/', {'email': 'a@work.com'}).status_code, 400)
        self.assertEqual(self.send('delete', f"/api/studio/readers/{created.json()['id']}/").status_code, 204)

    def test_project_with_upload_and_clear(self):
        self.sign_in(ADMIN)
        data = {'title': 'New', 'description': 'd', 'tags': 'x', 'published': 'true', 'image': picture()}
        created = self.client.post('/api/studio/projects/', data, headers=self.csrf())
        self.assertEqual(created.status_code, 201, created.content)
        pk = created.json()['id']
        self.assertIn('/media/projects/', self.client.get(f'/api/projects/{pk}/').json()['image'])
        gallery = self.client.post('/api/studio/gallery/', {'project': pk, 'image': picture()}, headers=self.csrf())
        self.assertEqual(gallery.status_code, 201, gallery.content)
        self.assertEqual(len(self.client.get(f'/api/projects/{pk}/').json()['gallery']), 1)
        cleared = self.send('patch', f'/api/studio/projects/{pk}/', {'clear_images': 'image', 'published': False})
        self.assertIsNone(cleared.json()['image'])
        self.assertEqual(self.client.get(f'/api/projects/{pk}/').status_code, 404)

    def test_rejects_files_that_are_not_images(self):
        self.sign_in(ADMIN)
        fake = SimpleUploadedFile('x.png', b'<svg onload=alert(1)>', content_type='image/png')
        self.assertEqual(self.client.post('/api/studio/journal-images/', {'image': fake}, headers=self.csrf()).status_code, 400)

    def test_journal_lifecycle(self):
        self.sign_in(ADMIN)
        image = self.client.post('/api/studio/journal-images/', {'image': picture(size=(3000, 10))}, headers=self.csrf()).json()['id']
        served = self.client.get(f'/api/journal/images/{image}/')
        self.assertEqual(Image.open(io.BytesIO(served.content)).width, 1600)
        entry = self.send('post', '/api/studio/journal/', {'title': 'Night sky', 'body': 'x', 'cover': image}).json()
        self.assertEqual((entry['slug'], entry['published']), ('night-sky', False))
        self.assertEqual(self.client.get('/api/journal/night-sky/').status_code, 404)
        self.send('patch', f"/api/studio/journal/{entry['id']}/", {'published': True})
        self.assertEqual(self.client.get('/api/journal/night-sky/').status_code, 200)
        self.assertEqual(self.send('post', '/api/studio/journal/', {'title': 'Night sky', 'body': 'y'}).json()['slug'], 'night-sky-2')

    def test_blog_create(self):
        self.sign_in(ADMIN)
        post = self.send('post', '/api/studio/blogs/', {'title': 'Hello World', 'headline_1': 'h', 'description_1': 'd', 'category': 'AI'})
        self.assertEqual(post.status_code, 201, post.content)
        self.assertEqual(self.client.get('/api/blogs/hello-world/').json()['category'], 'AI')


class ContactTests(ApiTestCase):
    valid = {'name': 'Asha', 'email': 'asha@example.com', 'subject': 'Hi\nthere', 'message': 'A complete message.'}

    def submit(self, **changes):
        return self.client.post('/api/contact/', json.dumps({**self.valid, **changes}), content_type='application/json')

    def test_delivers_by_smtp(self):
        self.assertEqual(self.submit().status_code, 201)
        sent = mail.outbox[0]
        self.assertEqual((sent.to, sent.reply_to), (['inbox@example.com'], ['asha@example.com']))
        for text in ('Asha', 'asha@example.com', 'A complete message.'):
            self.assertIn(text, sent.body)
        self.assertTrue(ContactMessage.objects.get().email_delivered)

    @override_settings(RESEND_API_KEY='key')
    def test_delivers_by_resend(self):
        with patch('api.mail.requests.post') as post:
            post.return_value.ok = True
            self.assertEqual(self.submit().status_code, 201)
        self.assertEqual(post.call_args.kwargs['json']['to'], ['inbox@example.com'])
        self.assertEqual(post.call_args.kwargs['json']['reply_to'], 'asha@example.com')

    def test_validation(self):
        for field, value in (('name', ''), ('email', 'nope'), ('subject', ''), ('message', 'short')):
            self.assertIn(field, self.submit(**{field: value}).json())
        self.assertFalse(ContactMessage.objects.exists())

    def test_delivery_failure_is_reported_and_retryable(self):
        with override_settings(CONTACT_EMAIL=''):
            response = self.submit()
        self.assertEqual((response.status_code, response.json()['saved']), (502, True))
        message = ContactMessage.objects.get()
        self.assertFalse(message.email_delivered)
        self.sign_in(ADMIN)
        self.assertTrue(self.send('post', f'/api/studio/messages/{message.pk}/resend/').json()['email_delivered'])

    def test_honeypot(self):
        self.assertEqual(self.submit(website='http://spam').status_code, 201)
        self.assertFalse(ContactMessage.objects.exists() or mail.outbox)

    def test_rate_limit(self):
        self.assertEqual([self.submit().status_code for _ in range(6)], [201] * 5 + [429])

import uuid

from django.db import models
from django.db.models import Q
from django.utils import timezone


def live():
    """Filter for content that is published and not scheduled for a later date."""
    return Q(published=True) & (Q(published_at__isnull=True) | Q(published_at__lte=timezone.localdate()))


class Profile(models.Model):
    name = models.CharField(max_length=100)
    tagline = models.CharField(max_length=255)
    bio = models.TextField()
    hero_cover_image = models.ImageField(upload_to='profile/', blank=True, null=True) # Optional
    avatar = models.ImageField(upload_to='profile/', blank=True, null=True) # Optional
    github_url = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    email = models.EmailField(blank=True, null=True)

    def __str__(self):
        return self.name


class Project(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField()
    image = models.ImageField(upload_to='projects/', blank=True, null=True) # Optional (Auto-screenshot fallback)
    tags = models.CharField(max_length=200, help_text="Comma separated tags e.g. React, Django, Tailwind")
    live_demo_url = models.URLField(blank=True, default='', help_text="Link to Vercel, Render, Netlify, etc.")
    github_url = models.URLField(blank=True, null=True)
    featured = models.BooleanField(default=False, help_text="Check to feature on home page (up to 3)")
    published = models.BooleanField(default=True, help_text="Untick to archive the project")
    sort_order = models.PositiveIntegerField(default=0, help_text="Lower numbers come first")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['sort_order', '-created_at']

    def __str__(self):
        return self.title


class ProjectImage(models.Model):
    project = models.ForeignKey(Project, related_name='gallery', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='projects/gallery/')
    caption = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.caption or f"{self.project} image"


class BlogPost(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    cover_image = models.ImageField(upload_to='blogs/covers/', blank=True, null=True) # Optional
    excerpt = models.CharField(max_length=300, blank=True)
    category = models.CharField(max_length=60, blank=True)
    tags = models.CharField(max_length=200, blank=True, help_text="Comma separated")
    featured = models.BooleanField(default=False)
    published = models.BooleanField(default=True)
    published_at = models.DateField(blank=True, null=True, help_text="Defaults to the creation date")
    created_at = models.DateTimeField(auto_now_add=True)

    # Modular Content Block 1
    headline_1 = models.CharField(max_length=255)
    description_1 = models.TextField()
    image_1 = models.ImageField(upload_to='blogs/sections/', blank=True, null=True)

    # Block 2
    headline_2 = models.CharField(max_length=255, blank=True, null=True)
    description_2 = models.TextField(blank=True, null=True)
    image_2 = models.ImageField(upload_to='blogs/sections/', blank=True, null=True)

    # Block 3
    headline_3 = models.CharField(max_length=255, blank=True, null=True)
    description_3 = models.TextField(blank=True, null=True)
    image_3 = models.ImageField(upload_to='blogs/sections/', blank=True, null=True)

    # Block 4
    headline_4 = models.CharField(max_length=255, blank=True, null=True)
    description_4 = models.TextField(blank=True, null=True)
    image_4 = models.ImageField(upload_to='blogs/sections/', blank=True, null=True)

    # Block 5
    headline_5 = models.CharField(max_length=255, blank=True, null=True)
    description_5 = models.TextField(blank=True, null=True)
    image_5 = models.ImageField(upload_to='blogs/sections/', blank=True, null=True)

    # Block 6
    headline_6 = models.CharField(max_length=255, blank=True, null=True)
    description_6 = models.TextField(blank=True, null=True)
    image_6 = models.ImageField(upload_to='blogs/sections/', blank=True, null=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200)
    message = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    email_delivered = models.BooleanField(default=False)
    archived = models.BooleanField(default=False)
    sender_key = models.CharField(max_length=64, blank=True, db_index=True, editable=False)

    class Meta:
        ordering = ['-sent_at']

    def __str__(self):
        return f"Message from {self.name} - {self.subject}"


class SkillGroup(models.Model):
    name = models.CharField(max_length=80)
    items = models.CharField(max_length=400, help_text="Comma separated")
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.name


class JourneyItem(models.Model):
    period = models.CharField(max_length=60)
    title = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    link = models.URLField(blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return f"{self.period}: {self.title}"


# --- Private journal -------------------------------------------------------

GMAIL_DOMAINS = ('gmail.com', 'googlemail.com')


def email_key(email):
    """Canonical form for comparing addresses. Gmail ignores dots and +suffixes."""
    local, _, domain = email.strip().lower().rpartition('@')
    if domain in GMAIL_DOMAINS:
        return f"{local.split('+')[0].replace('.', '')}@gmail.com"
    return f'{local}@{domain}'


class AuthorizedReader(models.Model):
    email = models.EmailField()
    key = models.CharField(max_length=254, unique=True, editable=False)
    note = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['email']

    def save(self, *args, **kwargs):
        self.email = self.email.strip().lower()
        self.key = email_key(self.email)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


class JournalImage(models.Model):
    """Stored in the database because a Cloudinary URL works for anyone who has it."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    data = models.BinaryField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return str(self.id)


class JournalEntry(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    description = models.CharField(max_length=300, blank=True)
    body = models.TextField(help_text="Markdown")
    tags = models.CharField(max_length=200, blank=True, help_text="Comma separated")
    cover = models.ForeignKey(JournalImage, null=True, blank=True, on_delete=models.SET_NULL)
    published = models.BooleanField(default=False)
    published_at = models.DateField(default=timezone.localdate)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-published_at', '-id']
        verbose_name_plural = 'journal entries'

    def __str__(self):
        return self.title

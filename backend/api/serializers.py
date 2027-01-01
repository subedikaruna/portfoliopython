from rest_framework import serializers
from .images import validate_upload
from .models import (
    AuthorizedReader, BlogPost, ContactMessage, GMAIL_DOMAINS, JournalEntry,
    JourneyItem, Profile, Project, ProjectImage, SkillGroup, email_key,
)
import math
import urllib.parse


def absolute_url(serializer, image):
    if not image:
        return None
    request = serializer.context.get('request')
    return request.build_absolute_uri(image.url) if request else image.url


class ProfileSerializer(serializers.ModelSerializer):
    hero_cover_image = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = '__all__'

    def get_hero_cover_image(self, obj):
        return absolute_url(self, obj.hero_cover_image)

    def get_avatar(self, obj):
        return absolute_url(self, obj.avatar)


class ProjectImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = ProjectImage
        fields = ['id', 'image', 'caption']

    def get_image(self, obj):
        return absolute_url(self, obj.image)


class ProjectSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    gallery = ProjectImageSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = '__all__'

    def get_image(self, obj):
        # 1. If custom image was uploaded, return full absolute URL
        if obj.image:
            return absolute_url(self, obj.image)

        # 2. Otherwise, take screenshot directly from live homepage URL
        if obj.live_demo_url:
            encoded_url = urllib.parse.quote_plus(obj.live_demo_url)
            return f"https://api.microlink.io/?url={encoded_url}&screenshot=true&meta=false&embed=screenshot.url"

        # 3. Nothing to show: the frontend draws a typographic cover
        return None


BLOG_IMAGES = ['cover_image', 'image_1', 'image_2', 'image_3', 'image_4', 'image_5', 'image_6']


def reading_minutes(text):
    return max(1, math.ceil(len(text.split()) / 220))


class BlogPostSerializer(serializers.ModelSerializer):
    reading_minutes = serializers.SerializerMethodField()

    class Meta:
        model = BlogPost
        fields = '__all__'

    def get_reading_minutes(self, obj):
        return reading_minutes(' '.join(getattr(obj, f'description_{n}') or '' for n in range(1, 7)))

    def to_representation(self, obj):
        data = super().to_representation(obj)
        for field in BLOG_IMAGES:
            data[field] = absolute_url(self, getattr(obj, field))
        data['published_at'] = data['published_at'] or data['created_at'][:10]
        return data


class SkillGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillGroup
        fields = '__all__'


class JourneyItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = JourneyItem
        fields = '__all__'


class ContactMessageSerializer(serializers.ModelSerializer):
    # Hidden from people, tempting to bots. See ContactMessageCreateView.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)
    name = serializers.CharField(min_length=2, max_length=100)
    message = serializers.CharField(min_length=10, max_length=5000)

    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'subject', 'message', 'website']


class JournalEntrySerializer(serializers.ModelSerializer):
    reading_minutes = serializers.SerializerMethodField()

    class Meta:
        model = JournalEntry
        fields = ['id', 'title', 'slug', 'description', 'body', 'tags', 'cover',
                  'published', 'published_at', 'reading_minutes', 'updated_at']
        extra_kwargs = {'slug': {'required': False}}

    def get_reading_minutes(self, obj):
        return reading_minutes(obj.body)


class JournalListSerializer(JournalEntrySerializer):
    class Meta(JournalEntrySerializer.Meta):
        fields = [f for f in JournalEntrySerializer.Meta.fields if f != 'body']


# --- Studio (admin only) ---------------------------------------------------

class StudioSerializer(serializers.ModelSerializer):
    """Model serializer that validates uploads and can clear an image.

    Multipart forms cannot send null, so `clear_images` carries a comma separated
    list of image fields to empty.
    """
    clear_images = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate(self, attrs):
        names = [n for n in attrs.pop('clear_images', '').split(',') if n]
        image_fields = {n for n, f in self.fields.items() if isinstance(f, serializers.ImageField)}
        for name in names:
            if name not in image_fields:
                raise serializers.ValidationError({'clear_images': f'{name} is not an image field.'})
            attrs[name] = None
        for name in image_fields & attrs.keys():
            if attrs[name]:
                try:
                    validate_upload(attrs[name])
                except serializers.ValidationError as error:
                    raise serializers.ValidationError({name: error.detail})
        return attrs


class StudioProfileSerializer(StudioSerializer):
    class Meta:
        model = Profile
        fields = '__all__'


class StudioProjectSerializer(StudioSerializer):
    gallery = ProjectImageSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = '__all__'


class StudioGallerySerializer(StudioSerializer):
    class Meta:
        model = ProjectImage
        fields = '__all__'


class StudioBlogSerializer(StudioSerializer):
    class Meta:
        model = BlogPost
        fields = '__all__'
        extra_kwargs = {'slug': {'required': False}}


class ReaderSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuthorizedReader
        fields = ['id', 'email', 'note', 'created_at']

    def validate_email(self, value):
        if value.lower().rpartition('@')[2] not in GMAIL_DOMAINS:
            raise serializers.ValidationError('Enter a Gmail address, such as name@gmail.com.')
        others = AuthorizedReader.objects.exclude(pk=getattr(self.instance, 'pk', None))
        if others.filter(key=email_key(value)).exists():
            raise serializers.ValidationError('This account is already on the list.')
        return value


class StudioMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'subject', 'message', 'sent_at', 'email_delivered', 'archived']
        read_only_fields = ['name', 'email', 'subject', 'message', 'sent_at', 'email_delivered']

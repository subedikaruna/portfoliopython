"""Validation and compression for uploaded images."""
import io

from PIL import Image, ImageOps
from rest_framework import serializers

MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 40_000_000
FORMATS = ('JPEG', 'PNG', 'WEBP', 'GIF')


def validate_upload(upload):
    if upload.size > MAX_BYTES:
        raise serializers.ValidationError('Images can be at most 8 MB.')
    try:
        upload.seek(0)
        with Image.open(upload, formats=FORMATS) as image:
            if image.width * image.height > MAX_PIXELS:
                raise serializers.ValidationError('That image has too many pixels (limit: 40 megapixels).')
            image.verify()
    except serializers.ValidationError:
        raise
    except Exception:
        raise serializers.ValidationError('Use a JPEG, PNG, WebP or GIF image.')
    finally:
        upload.seek(0)
    return upload


def to_webp(upload, longest_side=1600):
    """Re-encode as WebP. This also drops EXIF data such as the GPS position."""
    with Image.open(upload, formats=FORMATS) as source:
        image = ImageOps.exif_transpose(source)
        image = image.convert('RGBA' if 'A' in image.getbands() or 'transparency' in image.info else 'RGB')
        image.thumbnail((longest_side, longest_side))
        out = io.BytesIO()
        image.save(out, 'WEBP', quality=82)
    return out.getvalue()

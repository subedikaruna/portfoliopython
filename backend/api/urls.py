from django.urls import include, path

from .studio import JournalImageUpload, router
from .views import (
    AboutView,
    BlogPostDetailView,
    BlogPostListView,
    ContactMessageCreateView,
    JournalDetailView,
    JournalImageView,
    JournalListView,
    ProfileDetailView,
    ProjectDetailView,
    ProjectListView,
    SessionView,
)

urlpatterns = [
    path('profile/', ProfileDetailView.as_view(), name='profile-detail'),
    path('about/', AboutView.as_view(), name='about'),
    path('projects/', ProjectListView.as_view(), name='project-list'),
    path('projects/<int:pk>/', ProjectDetailView.as_view(), name='project-detail'),
    path('blogs/', BlogPostListView.as_view(), name='blog-list'),
    path('blogs/<slug:slug>/', BlogPostDetailView.as_view(), name='blog-detail'),
    path('contact/', ContactMessageCreateView.as_view(), name='contact-create'),

    path('auth/session/', SessionView.as_view(), name='session'),

    path('journal/', JournalListView.as_view(), name='journal-list'),
    path('journal/images/<uuid:pk>/', JournalImageView.as_view(), name='journal-image'),
    path('journal/<slug:slug>/', JournalDetailView.as_view(), name='journal-detail'),

    path('studio/journal-images/', JournalImageUpload.as_view(), name='studio-journal-images'),
    path('studio/', include(router.urls)),
]

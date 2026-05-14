from django.urls import path, include, re_path
from django.views.generic import TemplateView

urlpatterns = [
    path('api/', include('trips.urls')),
    # Catch-all: serve React's index.html for every non-API route.
    # React Router handles client-side navigation from there.
    re_path(r'^.*$', TemplateView.as_view(template_name='index.html')),
]

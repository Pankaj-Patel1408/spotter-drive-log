from django.urls import path
from . import views

urlpatterns = [
    path('trips/plan/', views.PlanTripView.as_view()),
    path('trips/autocomplete/', views.AutocompleteView.as_view()),
    path('trips/<uuid:trip_id>/', views.GetTripView.as_view()),
]

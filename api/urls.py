from django.urls import path
from . import views

urlpatterns = [
    path('', views.map_view, name='map-home'),
    path('simple/', views.simple_map_view, name='simple-map'),
    path('points/', views.PointsListAPIView.as_view(), name='points-list'),
    path('points/<int:id_0>/', views.PointsDetailAPIView.as_view(), name='points-detail'),
    path('points/filter/', views.PointsFilterAPIView.as_view(), name='points-filter'),
    path('points/nearby/', views.PointsNearbyAPIView.as_view(), name='points-nearby'),
    path('regions/', views.RegionsListAPIView.as_view(), name='regions-list'),
]
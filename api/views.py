# Create your views here.
from rest_framework import generics, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.gis.geos import Point
from django.contrib.gis.measure import D
from django.shortcuts import render
from .models import Points
from .models import Regions
from .serializers import PointsSerializer, RegionsSerializer

class PointsListAPIView(generics.ListAPIView):
    """
    Liste tous les points
    GET /api/points/
    """
    queryset = Points.objects.all()
    serializer_class = PointsSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nom', 'localite']
    ordering_fields = ['id_0', 'nom', 'altitude']
    ordering = ['id_0']

class RegionsListAPIView(generics.ListAPIView):
    """
    Liste toutes les régions
    GET /api/regions/
    """
    queryset = Regions.objects.all()
    serializer_class = RegionsSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nomreg']
    ordering_fields = ['idreg', 'nomreg']
    ordering = ['idreg']

class PointsDetailAPIView(generics.RetrieveAPIView):
    """
    Détail d'un point
    GET /api/points/<id>/
    """
    queryset = Points.objects.all()
    serializer_class = PointsSerializer
    lookup_field = 'id_0'

class PointsFilterAPIView(APIView):
    """
    Filtre les points selon différents critères
    GET /api/points/filter/?nom=...&localite=...&altitude_min=...
    """
    def get(self, request):
        queryset = Points.objects.all()
        
        # Filtre par nom
        nom = request.query_params.get('nom', None)
        if nom:
            queryset = queryset.filter(nom__icontains=nom)
        
        # Filtre par localité
        localite = request.query_params.get('localite', None)
        if localite:
            queryset = queryset.filter(localite__icontains=localite)
        
        # Filtre par altitude
        altitude_min = request.query_params.get('altitude_min', None)
        if altitude_min:
            queryset = queryset.filter(altitude__gte=altitude_min)
        
        altitude_max = request.query_params.get('altitude_max', None)
        if altitude_max:
            queryset = queryset.filter(altitude__lte=altitude_max)
        
        # Filtre par ordre
        ordre = request.query_params.get('ordre', None)
        if ordre:
            queryset = queryset.filter(ordre=ordre)
        
        serializer = PointsSerializer(queryset, many=True)
        return Response({
            'count': queryset.count(),
            'results': serializer.data
        })

class PointsNearbyAPIView(APIView):
    """
    Trouve les points proches d'une coordonnée
    GET /api/points/nearby/?lat=...&lng=...&radius=...
    """
    def get(self, request):
        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
            radius = float(request.query_params.get('radius', 1000))  # en mètres
            
            point = Point(lng, lat, srid=4326)
            queryset = Points.objects.filter(geom__distance_lte=(point, D(m=radius)))
            
            serializer = PointsSerializer(queryset, many=True)
            return Response({
                'center': {'lat': lat, 'lng': lng},
                'radius': radius,
                'count': queryset.count(),
                'results': serializer.data
            })
        except (ValueError, TypeError):
            return Response({'error': 'Paramètres invalides'}, status=400)

def map_view(request):
    """
    Vue pour la page de carte interactive
    """
    return render(request, 'index.html')

def simple_map_view(request):
    """
    Vue pour la carte simple et minimaliste
    """
    return render(request, 'simple_map.html')
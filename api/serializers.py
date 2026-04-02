from rest_framework import serializers
from .models import Points, Regions

class PointsSerializer(serializers.ModelSerializer):
    """
    Sérialiseur pour les points géodésiques
    """
    # Ajout des propriétés longitude et latitude
    longitude = serializers.SerializerMethodField()
    latitude = serializers.SerializerMethodField()
    
    class Meta:
        model = Points
        fields = [
            'id_0', 'id', 'nom', 'est', 'nord', 
            'altitude', 'ordre', 'localite', 'photo',
            'longitude', 'latitude'
        ]
    
    def get_longitude(self, obj):
        return obj.longitude
    
    def get_latitude(self, obj):
        return obj.latitude

class RegionsSerializer(serializers.ModelSerializer):
    """
    Sérialiseur pour les régions
    """
    class Meta:
        model = Regions
        fields = [
            'idreg', 'nomreg', 'geom'
        ]

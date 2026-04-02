from django.contrib.gis.db import models

class Points(models.Model):
    """
    Modèle pour les points géodésiques
    Correspond à la table public.points
    """
    id_0 = models.IntegerField(primary_key=True)
    geom = models.PointField(srid=4326, null=True, blank=True)
    id = models.BigIntegerField(null=True, blank=True)
    nom = models.CharField(max_length=254, null=True, blank=True)
    est = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    nord = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    altitude = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ordre = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    localite = models.CharField(max_length=254, null=True, blank=True)
    photo = models.CharField(max_length=100, null=True, blank=True)

    class Meta:
        managed = False  # Django ne gère pas la table
        db_table = 'points'
        ordering = ['nom']
        indexes = [
            models.Index(fields=['geom']),
        ]

    def __str__(self):
        return self.nom or f"Point {self.id_0}"

    @property
    def longitude(self):
        """Retourne la longitude du point"""
        if self.geom:
            return self.geom.x
        return None

    @property
    def latitude(self):
        """Retourne la latitude du point"""
        if self.geom:
            return self.geom.y
        return None

    def to_geojson(self):
        if not self.geom:
            return None
        return {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [self.geom.x, self.geom.y],
            },
            "properties": {
                "id": self.id_0,
                "nom": self.nom,
                "localite": self.localite,
                "altitude": float(self.altitude) if self.altitude else None,
            },
        }

class Regions(models.Model):
    """
    Modèle pour les régions
    Correspond à la table public.region
    """
    idreg = models.IntegerField(primary_key=True)
    nomreg = models.CharField(max_length=254, null=True, blank=True)
    geom = models.PolygonField(srid=4326, null=True, blank=True)

    class Meta:
        managed = False  # Django ne gère pas la table
        db_table = 'region'
        ordering = ['nomreg']
        indexes = [
            models.Index(fields=['geom']),
        ]

    def __str__(self):
        return self.nomreg or f"Région {self.idreg}"

    def to_geojson(self):
        if not self.geom:
            return None
        return {
            "type": "Feature",
            "geometry": self.geom.geojson,
            "properties": {
                "id": self.idreg,
                "nom": self.nomreg,
            },
        }
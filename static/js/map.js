// Variables globales
let map;
let pointsLayer = L.layerGroup();
let regionsLayer = L.layerGroup();
let centerMarker = null;
let searchCircle = null;
let currentCenter = null;

// Configuration de la carte
const mapConfig = {
    center: [14.4974, -14.4524], // Centre du Sénégal
    zoom: 6,
    minZoom: 5,
    maxZoom: 18
};

// Icônes personnalisées
const icons = {
    point: L.divIcon({
        html: '<i class="fas fa-map-marker-alt" style="color: #dc3545; font-size: 20px;"></i>',
        iconSize: [20, 20],
        className: 'custom-div-icon'
    }),
    center: L.divIcon({
        html: '<i class="fas fa-crosshairs" style="color: #007bff; font-size: 24px;"></i>',
        iconSize: [24, 24],
        className: 'custom-div-icon'
    })
};

// Initialisation au chargement de la page
document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
    loadStatistics();
    loadRegions();
    loadAllPoints();
});

// Initialisation de la carte
function initializeMap() {
    map = L.map('map').setView(mapConfig.center, mapConfig.zoom);
    
    // Ajout des couches de tuiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: mapConfig.maxZoom
    }).addTo(map);
    
    // Ajout des couches de marqueurs
    pointsLayer.addTo(map);
    regionsLayer.addTo(map);
    
    // Gestion du clic sur la carte
    map.on('click', function(e) {
        setCenterPoint(e.latlng);
    });
}

// Chargement des statistiques
async function loadStatistics() {
    try {
        showLoading(true);
        
        const [pointsResponse, regionsResponse] = await Promise.all([
            fetch('/api/points/'),
            fetch('/api/regions/')
        ]);
        
        const points = await pointsResponse.json();
        const regions = await regionsResponse.json();
        
        document.getElementById('totalPoints').textContent = points.length;
        document.getElementById('totalRegions').textContent = regions.length;
        
    } catch (error) {
        console.error('Erreur lors du chargement des statistiques:', error);
        showNotification('Erreur lors du chargement des statistiques', 'error');
    } finally {
        showLoading(false);
    }
}

// Chargement de toutes les régions
async function loadRegions() {
    try {
        const response = await fetch('/api/regions/');
        const regions = await response.json();
        
        // Peupler le sélecteur de régions
        const regionSelect = document.getElementById('searchRegion');
        regions.forEach(region => {
            const option = document.createElement('option');
            option.value = region.idreg;
            option.textContent = region.nomreg;
            regionSelect.appendChild(option);
        });
        
        // Afficher les régions sur la carte
        regions.forEach(region => {
            if (region.geom) {
                try {
                    const geoJsonLayer = L.geoJSON(JSON.parse(region.geom), {
                        style: {
                            color: '#6c757d',
                            weight: 2,
                            fillOpacity: 0.1,
                            fillColor: '#6c757d'
                        },
                        onEachFeature: function(feature, layer) {
                            layer.bindPopup(`
                                <strong>${region.nomreg}</strong><br>
                                ID: ${region.idreg}
                            `);
                        }
                    });
                    regionsLayer.addLayer(geoJsonLayer);
                } catch (e) {
                    console.warn('Impossible de parser la géométrie de la région:', region.nomreg, e);
                }
            }
        });
        
    } catch (error) {
        console.error('Erreur lors du chargement des régions:', error);
    }
}

// Chargement de tous les points
async function loadAllPoints() {
    try {
        showLoading(true);
        const response = await fetch('/api/points/');
        const points = await response.json();
        
        displayPoints(points);
        updateResultsList(points);
        
        // Ajuster la vue pour montrer tous les points
        if (points.length > 0) {
            const bounds = L.latLngBounds(points.map(p => [p.latitude, p.longitude]));
            map.fitBounds(bounds, { padding: [50, 50] });
        }
        
    } catch (error) {
        console.error('Erreur lors du chargement des points:', error);
        showNotification('Erreur lors du chargement des points', 'error');
    } finally {
        showLoading(false);
    }
}

// Recherche de points avec filtres
async function searchPoints() {
    const name = document.getElementById('searchName').value;
    const localite = document.getElementById('searchLocalite').value;
    const altitudeMin = document.getElementById('altitudeMin').value;
    const altitudeMax = document.getElementById('altitudeMax').value;
    
    const params = new URLSearchParams();
    if (name) params.append('nom', name);
    if (localite) params.append('localite', localite);
    if (altitudeMin) params.append('altitude_min', altitudeMin);
    if (altitudeMax) params.append('altitude_max', altitudeMax);
    
    try {
        showLoading(true);
        const response = await fetch(`/api/points/filter/?${params}`);
        const data = await response.json();
        
        displayPoints(data.results);
        updateResultsList(data.results);
        
        if (data.results.length === 0) {
            showNotification('Aucun résultat trouvé', 'info');
        } else {
            showNotification(`${data.results.length} point(s) trouvé(s)`, 'success');
        }
        
    } catch (error) {
        console.error('Erreur lors de la recherche:', error);
        showNotification('Erreur lors de la recherche', 'error');
    } finally {
        showLoading(false);
    }
}

// Recherche de points à proximité
async function searchNearby() {
    if (!currentCenter) {
        showNotification('Veuillez d\'abord cliquer sur la carte pour définir le centre', 'warning');
        return;
    }
    
    const radius = document.getElementById('searchRadius').value;
    
    try {
        showLoading(true);
        const response = await fetch(`/api/points/nearby/?lat=${currentCenter.lat}&lng=${currentCenter.lng}&radius=${radius}`);
        const data = await response.json();
        
        displayPoints(data.results);
        updateResultsList(data.results);
        
        // Afficher le cercle de recherche
        if (searchCircle) {
            map.removeLayer(searchCircle);
        }
        searchCircle = L.circle(currentCenter, {
            radius: parseInt(radius),
            color: '#007bff',
            fillColor: '#007bff',
            fillOpacity: 0.1,
            weight: 2
        }).addTo(map);
        
        if (data.results.length === 0) {
            showNotification('Aucun point trouvé dans cette zone', 'info');
        } else {
            showNotification(`${data.results.length} point(s) trouvé(s) à proximité`, 'success');
        }
        
    } catch (error) {
        console.error('Erreur lors de la recherche par proximité:', error);
        showNotification('Erreur lors de la recherche par proximité', 'error');
    } finally {
        showLoading(false);
    }
}

// Affichage des points sur la carte
function displayPoints(points) {
    pointsLayer.clearLayers();
    
    points.forEach(point => {
        if (point.latitude && point.longitude) {
            const marker = L.marker([point.latitude, point.longitude], { icon: icons.point });
            
            const popupContent = `
                <div style="min-width: 200px;">
                    <h6>${point.nom || 'Sans nom'}</h6>
                    <p class="mb-1"><strong>ID:</strong> ${point.id_0}</p>
                    <p class="mb-1"><strong>Localité:</strong> ${point.localite || 'N/A'}</p>
                    <p class="mb-1"><strong>Altitude:</strong> ${point.altitude || 'N/A'} m</p>
                    <p class="mb-1"><strong>Coordonnées:</strong><br>
                    <small class="coordinates">${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}</small></p>
                    <p class="mb-0"><strong>Est/Nord:</strong><br>
                    <small>${point.est}, ${point.nord}</small></p>
                </div>
            `;
            
            marker.bindPopup(popupContent);
            pointsLayer.addLayer(marker);
        }
    });
}

// Mise à jour de la liste des résultats
function updateResultsList(points) {
    const resultsList = document.getElementById('resultsList');
    
    if (points.length === 0) {
        resultsList.innerHTML = '<p class="text-muted">Aucun résultat</p>';
        return;
    }
    
    resultsList.innerHTML = points.map(point => `
        <div class="result-item" onclick="focusPoint(${point.latitude}, ${point.longitude}, '${point.nom}')">
            <h6>${point.nom || 'Sans nom'}</h6>
            <small>ID: ${point.id_0} | ${point.localite || 'N/A'}</small><br>
            <small class="coordinates">${point.latitude?.toFixed(4)}, ${point.longitude?.toFixed(4)}</small>
        </div>
    `).join('');
}

// Définir le point central pour la recherche par proximité
function setCenterPoint(latlng) {
    currentCenter = latlng;
    
    // Mettre à jour le marqueur
    if (centerMarker) {
        map.removeLayer(centerMarker);
    }
    centerMarker = L.marker(latlng, { icon: icons.center }).addTo(map);
    
    // Mettre à jour l'affichage
    document.getElementById('centerCoords').textContent = 
        `Centre: ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`;
    document.getElementById('nearbyBtn').disabled = false;
}

// Focus sur un point spécifique
function focusPoint(lat, lng, name) {
    if (lat && lng) {
        map.setView([lat, lng], 15);
        
        // Ouvrir le popup du marqueur
        pointsLayer.eachLayer(function(layer) {
            if (layer.getLatLng().lat === lat && layer.getLatLng().lng === lng) {
                layer.openPopup();
            }
        });
    }
}

// Réinitialiser les filtres
function resetFilters() {
    document.getElementById('searchName').value = '';
    document.getElementById('searchLocalite').value = '';
    document.getElementById('altitudeMin').value = '';
    document.getElementById('altitudeMax').value = '';
    document.getElementById('searchRegion').value = '';
    
    // Nettoyer la recherche par proximité
    if (centerMarker) {
        map.removeLayer(centerMarker);
        centerMarker = null;
    }
    if (searchCircle) {
        map.removeLayer(searchCircle);
        searchCircle = null;
    }
    currentCenter = null;
    document.getElementById('centerCoords').textContent = 'Centre: Non défini';
    document.getElementById('nearbyBtn').disabled = true;
    
    loadAllPoints();
}

// Afficher/masquer le panneau (mobile)
function togglePanel() {
    const panel = document.getElementById('queryPanel');
    panel.classList.toggle('show');
}

// Gestion du chargement
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = show ? 'flex' : 'none';
}

// Affichage des notifications
function showNotification(message, type = 'info') {
    // Créer une alerte Bootstrap
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 3000; min-width: 300px;';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Auto-suppression après 5 secondes
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.parentNode.removeChild(alertDiv);
        }
    }, 5000);
}

// Gestion du clavier
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        if (document.activeElement.id === 'searchRadius') {
            searchNearby();
        } else {
            searchPoints();
        }
    }
});

mapboxgl.accessToken = 'pk.eyJ1Ijoicm9jaG90ZSIsImEiOiJjbHRrYmY0Z3EwcTV4Mmlxd2o0OW90Ymo4In0.QSmkyWVFeeRbn8Np6Om-UA';

var map = new mapboxgl.Map({
    container: 'map',
    style: 'mapbox://styles/rochote/cm3tyv8c5005t01si3pw64drv', 
    center: [-2.808408, 43.410043],
    zoom: 11.30,
    pitch: 55.42,
    bearing: 126.80,
    antialias: true,
    interactive: true
});

// Add Mapbox Geocoder
var geocoder = new MapboxGeocoder({
    accessToken: mapboxgl.accessToken,
    mapboxgl: mapboxgl
});

map.addControl(geocoder);

var chapters = {};
var activeChapterName = '';
var introComplete = false; // Flag to check if intro is complete

map.on('load', function() {
    var layers = map.getStyle().layers;

    var labelLayerId;
    for (var i = 0; i < layers.length; i++) {
        if (layers[i].type === 'symbol' && layers[i].layout['text-field']) {
            labelLayerId = layers[i].id;
            break;
        }
    }

    map.addLayer({
        'id': '3d-buildings',
        'source': 'composite',
        'source-layer': 'building',
        'filter': ['==', 'extrude', 'true'],
        'type': 'fill-extrusion',
        'minzoom': 15,
        'paint': {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': [
                "interpolate", ["linear"], ["zoom"],
                15, 0,
                15.05, ["get", "height"]
            ],
            'fill-extrusion-base': [
                "interpolate", ["linear"], ["zoom"],
                15, 0,
                15.05, ["get", "min_height"]
            ],
            'fill-extrusion-opacity': .6
        }
    }, labelLayerId);

    // Fetch chapters data
    fetch('data/points-of-interest.json')
        .then(response => response.json())
        .then(data => {
            chapters = data;
            // Animate the intro view
            animateIntro();
        })
        .catch(error => console.error('Error loading chapters:', error));
});

function animateIntro() {
    const intro = chapters['intro'];
    if (intro) {
        map.flyTo({
            center: intro.center,
            zoom: intro.zoom,
            pitch: intro.pitch,
            bearing: intro.bearing,
            duration: intro.duration
        });
        setTimeout(() => {
            introComplete = true;
            setActiveChapter('gorliz');
        }, intro.duration);
    }
}

function goToChapter(chapterId) {
    const chapter = chapters[chapterId];
    if (chapter) {
        map.flyTo({
            center: chapter.center,
            zoom: chapter.zoom,
            pitch: chapter.pitch || 0,
            bearing: chapter.bearing || 0,
            duration: chapter.duration || 3000
        });
    }
}

function setActiveChapter(chapterName) {
    if (chapterName === activeChapterName) return;

    goToChapter(chapterName);
    activeChapterName = chapterName;

    document.querySelectorAll('.section').forEach(function(chapter) {
        chapter.classList.remove('active');
    });
    document.getElementById(chapterName).classList.add('active');

    updateNavigationDots(chapterName);
}

function checkChapterInView() {
    const chapterNames = Object.keys(chapters).filter(name => name !== 'intro');
    chapterNames.forEach(function(chapterName) {
        const chapterElement = document.getElementById(chapterName);
        const rect = chapterElement.getBoundingClientRect();
        if (rect.top >= 0 && rect.top <= window.innerHeight / 2) {
            setActiveChapter(chapterName);
        }
    });
}

window.addEventListener('scroll', function() {
    if (!introComplete) {
        introComplete = true; // Ensure intro is marked as complete
        setActiveChapter('gorliz'); // Go directly to the first chapter
    } else {
        checkChapterInView();
    }
});

document.getElementById('gorliz-button').addEventListener('click', () => {
    if (!introComplete) {
        introComplete = true; // Ensure intro is marked as complete
    }
    setActiveChapter('gorliz');
});

document.getElementById('barinatxe-button').addEventListener('click', () => {
    if (!introComplete) {
        introComplete = true; // Ensure intro is marked as complete
    }
    setActiveChapter('barinatxe');
});
document.getElementById('arrigunaga-button').addEventListener('click', () => {
    if (!introComplete) {
        introComplete = true; // Ensure intro is marked as complete
    }
    setActiveChapter('arrigunaga');
});
document.getElementById('laga-button').addEventListener('click', () => {
    if (!introComplete) {
        introComplete = true; // Ensure intro is marked as complete
    }
    setActiveChapter('laga');
});
// Add more event listeners for other chapters

// Check if we can access the GeoJSON data



map.on('load', () => {
    // Add a source for your GeoJSON data
    map.addSource('beaches', {
        'type': 'geojson',
        'data': 'data/final_geo_data.geojson' // Path to your GeoJSON data
    });

    // Log the GeoJSON data to the console
    fetch('data/final_geo_data.geojson')
        .then(response => response.json())
        .then(data => console.log('GeoJSON Data:', data))
        .catch(err => console.error('Error loading GeoJSON:', err));

    // Add a layer showing the beach polygons
    map.addLayer({
        'id': 'beaches-layer',
        'type': 'fill',
        'source': 'beaches',
        'paint': {
            'fill-color': 'rgba(200, 100, 240, 0.0)',
            'fill-outline-color': 'rgba(200, 100, 240, 0.0)'
        },
        'minzoom': 5,  // Ensure the layer is visible at zoom level 5 or higher
        'maxzoom': 20  // Ensure the layer is visible at zoom level 15 or lower
    });

    map.on('click', 'beaches-layer', (e) => {
        const feature = e.features[0];
        const properties = feature.properties;
        
        // Format keywords into a readable string
        const keywords = properties.review_keywords.split(', ')
            .map(keyword => keyword.charAt(0).toUpperCase() + keyword.slice(1))
            .join(' • ');
    
        // Format sentiment score as percentage
        const sentimentPercent = Math.round(properties.combined_score * 100);
        
        const getDominantStatus = (distribution) => {
            // If distribution is a string, parse it
            if (typeof distribution === "string") {
                try {
                    distribution = JSON.parse(distribution);
                } catch (error) {
                    console.error("Failed to parse distribution string:", distribution);
                    return null;
                }
            }
        
            // Ensure the distribution is a valid object
            if (
                !distribution ||
                typeof distribution !== "object" ||
                Array.isArray(distribution) ||
                Object.keys(distribution).length === 0
            ) {
                console.warn("Invalid or empty distribution:", distribution);
                return null;
            }
        
            let maxKey = null;
            let maxValue = -Infinity;
        
            for (const [key, value] of Object.entries(distribution)) {
                if (typeof value === "number" && value > maxValue) {
                    maxKey = key;
                    maxValue = value;
                }
            }
        
            if (maxKey === null) {
                console.warn("No valid key found in distribution:", distribution);
            }
        
            return maxKey;
        };


    
        const flagEmojis = { 'Berdea': '🟢', 'Horia': '🟡', 'Gorria': '🔴' };
        const waveEmojis = { 'Ahula': '🌊', 'Neurrizkoa': '🌊🌊', 'Indartsua': '🌊🌊🌊' };
        const occupancyEmojis = { 'Baxua': '👥', 'Ertaina': '👥👥', 'Altua': '👥👥👥', 'Ezezaguna': '❓' };
    
        const safeDistribution = (dist) => dist && Object.keys(dist).length > 0 ? dist : { Default: 1 };
    
        const currentFlag = flagEmojis[getDominantStatus(safeDistribution(properties.flag_distribution))] || '⚪';
        const currentWave = waveEmojis[getDominantStatus(safeDistribution(properties.wave_distribution))] || '🌊';
        const currentOccupancy = occupancyEmojis[getDominantStatus(safeDistribution(properties.occupancy_distribution))] || '👥';



        console.log(properties.flag_distribution, properties.wave_distribution, properties.occupancy_distribution);

        const popupContent = `
            <div 
                role="dialog"
                aria-labelledby="popup-title"
                style="
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial;
                    max-width: 300px;
                    padding: 0;
                    border-radius: 8px;
                    overflow: hidden;
                "
            >
                ${properties.featured_image ? `
                    <div style="
                        width: 100%;
                        height: 150px;
                        overflow: hidden;
                        position: relative;
                    ">
                        <img 
                            src="${properties.featured_image}" 
                            alt="Photo of ${properties.name}"
                            style="
                                width: 100%;
                                height: 100%;
                                object-fit: cover;
                                display: block;
                            "
                            onerror="this.style.display='none'"
                        />
                    </div>
                ` : ''}
                <div style="padding: 12px;">
                    <div style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 12px;
                    ">
                        <h3 
                            id="popup-title"
                            style="
                                margin: 0;
                                color: #333;
                                font-size: 16px;
                                font-weight: 600;
                                display: flex;
                                align-items: center;
                                gap: 8px;
                            "
                        >
                            ${properties.name}
                            <span style="
                                background-color: ${properties.Color};
                                color: #333;
                                padding: 2px 6px;
                                border-radius: 4px;
                                font-size: 12px;
                                font-weight: 500;
                            ">
                                #${properties.Ranking}
                            </span>
                        </h3>
                    </div>
    
                    <!-- Status Bar -->
                    <div style="
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        margin-bottom: 12px;
                        font-size: 16px;
                    ">
                        <span title="Flag Status">${currentFlag}</span>
                        <span title="Wave Conditions">${currentWave}</span>
                        <span title="Beach Occupancy">${currentOccupancy}</span>
                        ${properties.jellyfish_warning_ratio > 0 ? '<span title="Jellyfish Warning">🪼</span>' : ''}
                    </div>
    
                    <!-- Temperature Information -->
                    <div style="
                        display: flex;
                        gap: 8px;
                        margin-bottom: 12px;
                    ">
                        <div style="
                            flex: 1;
                            background: #f5f5f5;
                            padding: 8px;
                            border-radius: 6px;
                            text-align: center;
                        ">
                            <div style="font-size: 12px; color: #666;">🌡️ Aire</div>
                            <div style="font-size: 16px; font-weight: 600; color: #333;">
                                ${properties.avg_air_temp.toFixed(1)}°C
                            </div>
                        </div>
                        <div style="
                            flex: 1;
                            background: #f5f5f5;
                            padding: 8px;
                            border-radius: 6px;
                            text-align: center;
                        ">
                            <div style="font-size: 12px; color: #666;">💧 Agua</div>
                            <div style="font-size: 16px; font-weight: 600; color: #333;">
                                ${properties.avg_water_temp.toFixed(1)}°C
                            </div>
                        </div>
                    </div>
    
                    <!-- Keywords Section -->
                    <div style="
                        background-color: #f5f5f5;
                        border-radius: 6px;
                        padding: 8px;
                        margin-bottom: 12px;
                    ">
                        <p style="
                            margin: 0;
                            color: #333;
                            font-size: 12px;
                            line-height: 1.4;
                        ">${keywords}</p>
                    </div>
    
                    <!-- Bottom Section with Ratings and Navigation -->
                    <div style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        gap: 8px;
                    ">
                        <div style="
                            display: flex;
                            align-items: center;
                            flex: 1;
                        ">
                            <span style="
                                color: #333;
                                font-weight: 500;
                                font-size: 13px;
                            ">⭐ ${properties.rating}</span>
                            <span style="
                                color: #666;
                                margin-left: 4px;
                                font-size: 12px;
                            ">(${properties.reviews.toLocaleString()})</span>
                        </div>
                        <div style="
                            padding: 2px 6px;
                            border-radius: 4px;
                            background-color: #f5f5f5;
                            color: ${properties.combined_score >= 0.50 ? '#22c55e' : 
                                   properties.combined_score >= 0.33 ? '#eab308' : 
                                   '#ef4444'};
                            font-size: 12px;
                            font-weight: 500;
                        ">
                            ${sentimentPercent}% 😊
                        </div>
                    </div>
    
                    <!-- Google Maps Link -->
                    ${properties.link ? `
                        <a 
                            href="${properties.link}"
                            target="_blank"
                            rel="noopener noreferrer"
                            style="
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                gap: 8px;
                                margin-top: 12px;
                                padding: 8px;
                                background-color: #4285f4;
                                color: white;
                                text-decoration: none;
                                border-radius: 6px;
                                font-size: 14px;
                            "
                        >
                            📍 Abrir en Google Maps
                        </a>
                    ` : ''}
                </div>
            </div>
        `;
    
        // Calculate popup position
        const coordinates = e.lngLat;
        
        // Get map bounds
        const bounds = map.getBounds();
        
        // Calculate center point
        const center = bounds.getCenter();
        
        // Adjust popup position to be more centered
        const popupCoordinates = new mapboxgl.LngLat(
            coordinates.lng,
            coordinates.lat + (center.lat - coordinates.lat) * 0.3 // Adjust this multiplier to fine-tune the position
        );
        
        // Create and show the popup
        const popup = new mapboxgl.Popup({
            closeButton: true,
            closeOnClick: true,
            maxWidth: '300px',
            className: 'custom-popup',
            offset: [0, -15],
            anchor: 'center' // Change anchor to center
        })
        .setLngLat(popupCoordinates)
        .setHTML(popupContent)
        .addTo(map);
    
        // Remove aria-hidden from close button
        const closeButton = popup.getElement().querySelector('.mapboxgl-popup-close-button');
        if (closeButton) {
            closeButton.removeAttribute('aria-hidden');
        }
    });
    
    // Change the cursor to a pointer when the mouse is over the beaches layer
    map.on('mouseenter', 'beaches-layer', () => {
        map.getCanvas().style.cursor = 'pointer';
    });

    // Change the cursor back to normal when it leaves the beaches layer
    map.on('mouseleave', 'beaches-layer', () => {
        map.getCanvas().style.cursor = '';
    });
});



function updateNavigationDots(chapterName) {
    var navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(function(navItem) {
        navItem.classList.remove('w--current');
    });
    var activeNavItem = document.querySelector(`a[href="#${chapterName}"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('w--current');
    }
}

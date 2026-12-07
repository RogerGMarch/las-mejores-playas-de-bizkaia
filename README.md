# Las mejores playas de Bizkaia

**Winner of the Open Data Bizkaia AI Datathon 2024** (Lantik, BizkaiaTech and Diputación Foral de Bizkaia).

Live site: **[las-mejores-playas-de-bizkaia.pages.dev](https://las-mejores-playas-de-bizkaia.pages.dev/)** (in Spanish)

What makes a beach a good beach? This project answers that from what visitors actually say. It ranks the beaches of Bizkaia using visitor reviews from Google Maps, and presents the result as an interactive scrollytelling map.

## How it works

1. **Data collection:** scraped visitor reviews for every beach in Bizkaia from Google Maps, and combined them with open data on occupancy, air quality and weather.
2. **Sentiment analysis:** used NLP models to score each review and detect emotions such as happiness, frustration and surprise.
3. **Ranking:** grouped beaches into tiers (*Satisfactoria*, *Aceptable*, *Regular*, and so on) from their aggregated sentiment.
4. **Storytelling:** an interactive Mapbox map with a scrollytelling layer. Click any beach to see its ranking and details.

This repository contains the web front end: plain HTML, CSS and JavaScript with Mapbox GL JS, with no build step.

## Run locally

Serve the folder with any static file server, for example:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

# Prototipo de Simulación de Congestión y Accesibilidad Vial - Puno

Prototipo funcional en Python + Streamlit + OSMnx + NetworkX + Folium para simular el impacto de nuevas urbanizaciones y rutas interurbanas sobre la congestión vial (relación V/C con función BPR) en Puno.

## Instalación y ejecución

1. Crea y activa un entorno virtual (recomendado):
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
2. Instala las dependencias:
   ```bash
   pip install -r requirements.txt
   ```
3. Ejecuta la aplicación:
   ```bash
   streamlit run app.py
   ```

## Estructura del proyecto

- `app.py`: Interfaz principal en Streamlit, controles laterales, métricas y renderizado del mapa.
- `src/graph_loader.py`: Carga/descarga del grafo vial de Puno, caché local (`data/cache/puno.graphml`), velocidades, capacidades y tiempos base (`t0`).
- `src/simulator.py`: Simulación iterativa de flujo vehicular y congestión mediante la función BPR.
- `src/map_view.py`: Construcción del mapa interactivo Folium con colores por nivel de saturación (`V/C`).
- `data/raw/`: Carpeta para colocar CSV/Excel de Ositrán/PNDA/MTC, conteos de campo o archivos geoespaciales.
- `data/cache/`: Caché local del grafo descargado para acelerar futuras ejecuciones.

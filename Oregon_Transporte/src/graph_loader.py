from pathlib import Path
import osmnx as ox
import streamlit as st

CACHE_PATH = Path("data/cache/puno.graphml")
PUNO_CENTRO = (-15.8402, -70.0219)


def estimar_capacidad(highway_tag):
    """Capacidad horaria referencial (veh/h) según tipo de vía en OSM."""
    if isinstance(highway_tag, list):
        highway_tag = highway_tag[0] if highway_tag else "unclassified"
    capacidades = {
        "motorway": 1800,
        "trunk": 1400,
        "primary": 1100,
        "secondary": 850,
        "tertiary": 650,
        "residential": 350,
        "unclassified": 400,
        "living_street": 250,
    }
    return capacidades.get(highway_tag, 450)


@st.cache_data(show_spinner="Cargando red vial real de Puno (OpenStreetMap)...")
def cargar_grafo_puno(radio_metros=1600, forzar_descarga=False):
    """Carga el grafo vial real desde caché o descarga desde OSM alrededor de Puno."""
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)

    if not forzar_descarga and CACHE_PATH.exists():
        G = ox.load_graphml(CACHE_PATH)
    else:
        ox.settings.use_cache = True
        ox.settings.timeout = 45
        G = ox.graph_from_point(PUNO_CENTRO, dist=radio_metros, network_type="drive")
        G = ox.add_edge_speeds(G)
        G = ox.add_edge_travel_times(G)
        ox.save_graphml(G, CACHE_PATH)

    for u, v, k, data in G.edges(keys=True, data=True):
        longitud_m = float(data.get("length", 100.0))

        vel_raw = data.get("speed_kph", 30.0)
        if isinstance(vel_raw, list):
            vel_raw = vel_raw[0] if vel_raw else 30.0
        try:
            vel_kmh = float(vel_raw)
        except (TypeError, ValueError):
            vel_kmh = 30.0

        t0 = longitud_m / max(vel_kmh / 3.6, 1.5)
        capacidad = estimar_capacidad(data.get("highway"))

        data["t0"] = t0
        data["t_actual"] = t0
        data["capacidad"] = max(capacidad, 50.0)
        data["volumen_base"] = data["capacidad"] * 0.35
        data["volumen"] = float(data["volumen_base"])

    return G

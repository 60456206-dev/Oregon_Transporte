import folium
import pandas as pd
from shapely import wkt


def color_por_vc(vc):
    """Devuelve color hexadecimal según nivel de saturación volumen/capacidad."""
    if vc > 0.85:
        return "#d73027"  # saturado
    if vc >= 0.60:
        return "#fc8d59"  # carga media-alta
    return "#1a9850"      # fluido


def _extraer_coords(G_sim, u, v, data):
    """Extrae coordenadas (lat, lon) siguiendo la geometría real de la calle."""
    geom = data.get("geometry")

    if isinstance(geom, str) and geom.strip():
        try:
            geom = wkt.loads(geom)
        except Exception:
            geom = None

    if geom is not None:
        if hasattr(geom, "coords"):
            coords = [(float(lat), float(lon)) for lon, lat in geom.coords]
            if len(coords) >= 2:
                return coords
        elif hasattr(geom, "geoms"):
            coords = []
            for parte in geom.geoms:
                if hasattr(parte, "coords"):
                    coords.extend((float(lat), float(lon)) for lon, lat in parte.coords)
            if len(coords) >= 2:
                return coords

    return [
        (float(G_sim.nodes[u]["y"]), float(G_sim.nodes[u]["x"])),
        (float(G_sim.nodes[v]["y"]), float(G_sim.nodes[v]["x"])),
    ]


def construir_mapa(G_sim, info_escenario=None, max_tramos=800):
    """Construye un mapa interactivo Folium con tramos por V/C y marcadores de escenario."""
    centro_lat, centro_lon = -15.8402, -70.0219
    mapa = folium.Map(location=[centro_lat, centro_lon], zoom_start=15, tiles="OpenStreetMap")

    tramos = list(G_sim.edges(keys=True, data=True))
    tramos_cercanos = []
    for u, v, k, data in tramos:
        lat_u = float(G_sim.nodes[u]["y"])
        lon_u = float(G_sim.nodes[u]["x"])
        dist2 = (lat_u - centro_lat) ** 2 + (lon_u - centro_lon) ** 2
        tramos_cercanos.append((dist2, u, v, k, data))

    tramos_cercanos.sort(key=lambda item: item[0])
    bounds = []

    for _, u, v, k, data in tramos_cercanos[:max_tramos]:
        coords = _extraer_coords(G_sim, u, v, data)
        bounds.extend(coords)

        capacidad = max(float(data.get("capacidad", 500.0)), 1.0)
        volumen = float(data.get("volumen", 0.0))
        vc = volumen / capacidad

        nombre = data.get("name", "Vía sin nombre")
        if isinstance(nombre, list):
            nombre = ", ".join(str(n) for n in nombre)

        popup_html = (
            f"<b>{nombre}</b><br>"
            f"Volumen: {volumen:.0f} veh/h<br>"
            f"Capacidad: {capacidad:.0f} veh/h<br>"
            f"Relación V/C: {vc:.2f}<br>"
            f"Tiempo tramo: {data.get('t_actual', 0.0):.1f} s"
        )

        folium.PolyLine(
            locations=coords,
            color=color_por_vc(vc),
            weight=5 if vc > 0.85 else 3.5,
            opacity=0.88,
            popup=popup_html,
        ).add_to(mapa)

    if info_escenario:
        lat_u, lon_u = info_escenario["coords_urb"]
        folium.Marker(
            location=[lat_u, lon_u],
            popup=f"Nueva urbanización: {info_escenario['zona_urb']}",
            tooltip=f"Urbanización: {info_escenario['zona_urb']}",
            icon=folium.Icon(color="blue", icon="home", prefix="fa"),
        ).add_to(mapa)

        lat_i, lon_i = info_escenario["coords_interurb"]
        folium.Marker(
            location=[lat_i, lon_i],
            popup=f"Corredor interurbano: {info_escenario['corredor_interurb']}",
            tooltip=f"Interurbano: {info_escenario['corredor_interurb']}",
            icon=folium.Icon(color="purple", icon="bus", prefix="fa"),
        ).add_to(mapa)

    if bounds:
        mapa.fit_bounds(bounds, padding=(15, 15))

    return mapa


def resumen_tramos_criticos(G_sim, top_n=8):
    """Devuelve un DataFrame con los tramos de mayor relación volumen/capacidad."""
    filas = []
    for u, v, k, data in G_sim.edges(keys=True, data=True):
        capacidad = max(float(data.get("capacidad", 500.0)), 1.0)
        volumen = float(data.get("volumen", 0.0))
        vc = volumen / capacidad
        nombre = data.get("name", "Vía sin nombre")
        if isinstance(nombre, list):
            nombre = ", ".join(str(n) for n in nombre)
        filas.append({
            "Vía": nombre,
            "Volumen (veh/h)": round(volumen, 0),
            "Capacidad (veh/h)": round(capacidad, 0),
            "V/C": round(vc, 2),
            "Tiempo (s)": round(float(data.get("t_actual", 0.0)), 1),
        })

    df = pd.DataFrame(filas)
    if df.empty:
        return df
    return df.sort_values(by="V/C", ascending=False).head(top_n).reset_index(drop=True)

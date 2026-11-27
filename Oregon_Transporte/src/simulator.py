import networkx as nx


ZONES_PUNO = {
    "Zona Alta / Ladera Oeste": (-15.8445, -70.0315),
    "Eje Norte (Salida Juliaca)": (-15.8310, -70.0255),
    "Eje Sur (Salida Ilave)": (-15.8510, -70.0175),
    "Zona Lago / Este": (-15.8395, -70.0140),
}

DESTINOS_PUNO = {
    "Centro / Plaza": (-15.8402, -70.0219),
    "Mercado / Comercio": (-15.8375, -70.0230),
}


def _nodo_mas_cercano(G, lat, lon):
    mejor_nodo = None
    mejor_dist = float("inf")
    for nid, data in G.nodes(data=True):
        d2 = (float(data["y"]) - lat) ** 2 + (float(data["x"]) - lon) ** 2
        if d2 < mejor_dist:
            mejor_dist = d2
            mejor_nodo = nid
    return mejor_nodo


def simular_red(
    G_base,
    viajes_urb,
    frecuencias_interurb,
    zona_urb="Zona Alta / Ladera Oeste",
    corredor_interurb="Eje Norte (Salida Juliaca)",
    iteraciones=4,
    alpha=0.15,
    beta=4.0,
):
    """Asigna viajes de urbanización y rutas interurbanas recalcularndo tiempos BPR."""
    G = G_base.copy()
    nodos = list(G.nodes)
    if len(nodos) < 2:
        return G, {}

    lat_u, lon_u = ZONES_PUNO.get(zona_urb, (-15.8445, -70.0315))
    lat_i, lon_i = ZONES_PUNO.get(corredor_interurb, (-15.8310, -70.0255))

    nodo_urb = _nodo_mas_cercano(G, lat_u, lon_u)
    nodo_interurb = _nodo_mas_cercano(G, lat_i, lon_i)
    destinos = [
        (_nodo_mas_cercano(G, lat_d, lon_d), 0.5)
        for lat_d, lon_d in DESTINOS_PUNO.values()
    ]

    # Factor de equivalencia vehicular (un bus/custer interurbano pesa más que un auto ligero)
    flujo_buses = frecuencias_interurb * 2.2

    for u, v, k, data in G.edges(keys=True, data=True):
        data["t_actual"] = float(data["t0"])
        data["volumen"] = float(data["volumen_base"])

    tiempos_acceso_min = []

    for it in range(max(iteraciones, 1)):
        # 1. Actualizar tiempos de viaje por congestión (BPR)
        for u, v, k, data in G.edges(keys=True, data=True):
            cap = max(float(data.get("capacidad", 500.0)), 1.0)
            vc = data["volumen"] / cap
            data["t_actual"] = float(data["t0"]) * (1.0 + alpha * (vc ** beta))

        # 2. Reiniciar volúmenes al flujo base
        for u, v, k, data in G.edges(keys=True, data=True):
            data["volumen"] = float(data["volumen_base"])

        # 3. Asignar rutas según t_actual (los vehículos migran si un tramo se satura)
        flujo_extra = {}
        tiempos_iter = []

        demandas = [
            (nodo_urb, viajes_urb, True),
            (nodo_interurb, flujo_buses, False),
        ]

        for origen, demanda, es_urb in demandas:
            if demanda <= 0 or origen is None:
                continue
            for dest, peso in destinos:
                if dest is None or origen == dest:
                    continue
                try:
                    costo_total = nx.shortest_path_length(G, source=origen, target=dest, weight="t_actual")
                    ruta = nx.shortest_path(G, source=origen, target=dest, weight="t_actual")
                    if es_urb:
                        tiempos_iter.append((costo_total * peso) / 60.0)
                    for i in range(len(ruta) - 1):
                        a, b = ruta[i], ruta[i + 1]
                        for k in G[a][b]:
                            flujo_extra[(a, b, k)] = flujo_extra.get((a, b, k), 0.0) + demanda * peso
                except nx.NetworkXNoPath:
                    continue

        if tiempos_iter and it == max(iteraciones, 1) - 1:
            tiempos_acceso_min = tiempos_iter

        for u, v, k, data in G.edges(keys=True, data=True):
            data["volumen"] = float(data["volumen_base"]) + flujo_extra.get((u, v, k), 0.0)

    # Última actualización de t_actual con el volumen final asignado
    for u, v, k, data in G.edges(keys=True, data=True):
        cap = max(float(data.get("capacidad", 500.0)), 1.0)
        vc = data["volumen"] / cap
        data["t_actual"] = float(data["t0"]) * (1.0 + alpha * (vc ** beta))

    info_escenario = {
        "zona_urb": zona_urb,
        "coords_urb": (lat_u, lon_u),
        "corredor_interurb": corredor_interurb,
        "coords_interurb": (lat_i, lon_i),
        "tiempo_acceso_min": sum(tiempos_acceso_min) if tiempos_acceso_min else 0.0,
    }
    return G, info_escenario

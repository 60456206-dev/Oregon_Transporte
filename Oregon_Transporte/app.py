import streamlit as st
from streamlit_folium import st_folium

from src.graph_loader import cargar_grafo_puno
from src.simulator import ZONES_PUNO, simular_red
from src.map_view import construir_mapa, resumen_tramos_criticos

st.set_page_config(page_title="Prototipo Movilidad - Puno", layout="wide")
st.title("Simulador de Congestión y Accesibilidad Vial - Puno")
st.caption("Evaluación de demanda de urbanizaciones, rutas interurbanas y saturación vial (V/C - BPR)")

st.sidebar.header("1. Nueva Urbanización")
zona_urb = st.sidebar.selectbox("Sector de expansión / acceso", list(ZONES_PUNO.keys()), index=0)
viviendas_nuevas = st.sidebar.slider("Viviendas / lotes nuevos", 0, 2500, 600, step=50)
tasa_viaje_pico = st.sidebar.slider("Viajes por vivienda en hora punta", 0.2, 2.0, 0.9, step=0.1)

st.sidebar.header("2. Ruta Interurbana")
corredor_interurb = st.sidebar.selectbox(
    "Eje de ingreso / salida interurbana",
    list(ZONES_PUNO.keys()),
    index=1,
)
frec_interurb = st.sidebar.slider("Frecuencia interurbana (unid/hora)", 0, 60, 18, step=2)

st.sidebar.header("3. Red y Simulación")
iteraciones = st.sidebar.slider("Iteraciones de equilibrio", 1, 8, 4)
radio_m = st.sidebar.slider("Radio de red OSM (metros)", 800, 3500, 1600, step=200)
forzar_descarga = st.sidebar.checkbox("Forzar nueva descarga desde OSM", value=False)

viajes_urb_hora = viviendas_nuevas * tasa_viaje_pico
G_orig = cargar_grafo_puno(radio_metros=radio_m, forzar_descarga=forzar_descarga)
G_sim, info_escenario = simular_red(
    G_orig,
    viajes_urb_hora,
    frec_interurb,
    zona_urb=zona_urb,
    corredor_interurb=corredor_interurb,
    iteraciones=iteraciones,
)

tiempos_sim = []
tramos_saturados = 0
tramos_carga_alta = 0

for _, _, _, data in G_sim.edges(keys=True, data=True):
    vc = data["volumen"] / max(data["capacidad"], 1.0)
    tiempos_sim.append(data["t_actual"])
    if vc > 0.85:
        tramos_saturados += 1
    elif vc >= 0.60:
        tramos_carga_alta += 1

col1, col2, col3, col4 = st.columns(4)
col1.metric("Viajes extra urbanización", f"{viajes_urb_hora:.0f} veh/h")
col2.metric("Tramos saturados (V/C > 0.85)", f"{tramos_saturados}")
col3.metric("Tramos en carga media-alta", f"{tramos_carga_alta}")
col4.metric("Acceso prom. a centro/mercado", f"{info_escenario['tiempo_acceso_min']:.1f} min")

# Criterio técnico orientativo para permisos/habilitaciones
if tramos_saturados >= 5:
    st.error(
        "Alerta técnica: Se generan múltiples tramos saturados (V/C > 0.85). "
        "Condicionar autorización a vías colectoras/auxiliares, paraderos formales o ajuste de frecuencia."
    )
elif tramos_saturados > 0 or tramos_carga_alta >= 10:
    st.warning(
        "Precaución técnica: Aparecen cuellos de botella o carga media-alta en la red. "
        "Revisar accesos de la urbanización y superposición de rutas antes de aprobar."
    )
else:
    st.success(
        "Condición favorable: El escenario actual no satura tramos críticos (V/C <= 0.85) "
        "bajo los parámetros configurados."
    )

mapa = construir_mapa(G_sim, info_escenario=info_escenario)
st_folium(mapa, width="100%", height=540, returned_objects=[], key="mapa_puno")

st.subheader("Vías con mayor saturación proyectada (Top 8)")
df_criticos = resumen_tramos_criticos(G_sim, top_n=8)
if not df_criticos.empty:
    st.dataframe(df_criticos, use_container_width=True)

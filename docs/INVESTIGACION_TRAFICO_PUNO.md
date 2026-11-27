# Investigación Profunda: Dinámica Histórica del Tráfico Vehicular y Vehículos Menores en la Ciudad de Puno

> Documento base de investigación aplicada para el diseño del **Cronograma Histórico de Congestión** y el **Algoritmo de Detección y Redirección Diferenciada por Paradas** para vehículos menores (*combis* y *colectivos*) en la ciudad de Puno, Perú (3,827 m.s.n.m.).

---

## 1. Diagnóstico Estructural del Transporte Urbano en Puno

La congestión vehicular en la ciudad de Puno presenta características distintas a las metrópolis costeras: combina un **trazado urbano colonial/republicano de vías estrechas** en el Cercado (encajonado entre los cerros Huajsapata/Azoguini y la bahía interior del Lago Titicaca) con una **alta fragmentación de vehículos de baja capacidad** (categoría M2: camionetas rurales o *combis*, además de *colectivos* y taxis).

### Indicadores clave recopilados (MPP, DRTC Puno, UNA Puno, INEI)

| Indicador | Valor de Referencia | Fuente / Contexto |
| :--- | :--- | :--- |
| **Empresas formales de transporte urbano** | **45 – 48 empresas** registradas | Plan Regulador de Rutas — Municipalidad Provincial de Puno (MPP) |
| **Rutas urbanas autorizadas (RTU)** | **> 50 rutas** (operación radial hacia el centro) | Catastro RTU — Gerencia de Transportes y Seguridad Vial (MPP) |
| **Tasa estimada de informalidad en combis** | **~15 %** (unidades sin autorización o fuera de ruta) | Reportes de fiscalización MPP |
| **Parque interprovincial regional** | **~136 empresas / ~4,000 unidades** | DRTC Puno (convergencia en Terminal Terrestre y accesos) |
| **Masa estudiantil universitaria (UNA Puno)** | **> 19,000 estudiantes** activos diarios | Universidad Nacional del Altiplano (Campus Av. Floral / Sesquicentenario) |
| **Concentración de viajes en corredores básicos** | **> 60 %** de los viajes motorizados diarios | Estudios de Movilidad Urbana MPP |
| **Nivel de Servicio (LOS) en intersecciones críticas** | **LOS E y LOS F** en horas punta | Tesis de microsimulación vial (HCM / Synchro / Vissim) — UNA Puno |
| **Marco normativo reciente** | **Ordenanza Municipal N.° 106-2026** | Reordenamiento de autorizaciones, itinerarios y fiscalización |

### Causas raíz de congestión atribuibles a vehículos menores (combis / colectivos)
1. **Superposición de rutas largas y locales en el Cercado:** Rutas de largo recorrido (p. ej. *Alto Puno ↔ Salcedo / Jayllihuaya*) ingresan a calles angostas del centro histórico compitiendo por el mismo carril con rutas cortas que necesitan recoger pasajeros en mercados y hospitales.
2. **Paraderos informales y "correteo":** Detenciones en doble o triple fila frente a *Mercado Central*, *Mercado Laykakota*, *Mercado Unión y Dignidad* y *Av. La Torre*, reduciendo la capacidad efectiva de la vía hasta en 40–55 %.
3. **Interferencia por ferias y comercio ambulatorio:** Cierres parciales o totales en arterias clave (especialmente la *Feria Sabatina* en Av. El Sol / Av. Titicaca / Bellavista).
4. **Estacionalidad climática (lluvias altiplánicas):** Entre diciembre y marzo, lluvias intensas generan aniegos y baches que reducen la velocidad promedio de flujo libre en 20–35 %.

---

## 2. Jerarquía Vial y Puntos Críticos Históricos de Puno

| Corredor / Vía | Rol Vial | Puntos de Fricción Crítica | Comportamiento en Pico |
| :--- | :--- | :--- | :--- |
| **Av. El Sol** | Corredor estructurador | Mercado Laykakota, Hospital Regional Manuel Núñez Butrón, Feria Sabatina | **LOS E–F** (colapso total los sábados y horas punta) |
| **Av. Simón Bolívar** | Corredor longitudinal | Cruces con Jr. Lampa, Av. Titicaca, Terminal Terrestre, Mercado Unión y Dignidad | **LOS E–F** (eje de pasacalles en Candelaria y Aniversario) |
| **Av. La Torre** | Vía colectora céntrica | Intersecciones con Jr. Deza, Jr. Oquendo, Jr. Los Incas, colegios | **LOS D–F** (fuerte embotellamiento escolar 07:15–08:30) |
| **Av. Floral** | Colectora norte / universitaria | Ingreso UNA Puno, Estadio Enrique Torres Belón, Bellavista | **LOS D–E** (picos universitarios y eventos en estadio) |
| **Jr. Tacna / Jr. Lampa / Jr. Lima** | Calles céntricas angostas | Plaza de Armas, Mercado Central, Parque Pino, Plaza Vea | **LOS E–F** (ancho reducido, estacionamiento indebido) |
| **Av. Costanera (Norte / Sur)** | **Arterial periférica ribereña** | Enlace Bahía Titicaca ↔ Terminal ↔ Salcedo / UNA Puno | **LOS B–C** (principal vía de alivio para rutas largas) |
| **Av. Circunvalación (Norte / Sur)** | **Arterial periférica alta** | Conexión Alto Puno ↔ Salida Juliaca ↔ Salcedo / Sur | **LOS B–C** (ideal para desvío de tránsito de paso) |
| **Av. El Ejército / Av. Sesquicentenario** | Ejes de expansión norte/sur | Conexión hacia Chanu Chanu, Salcedo y campus universitario | **LOS C–D** (alternativa intermedia de alta capacidad) |

---

## 3. Patrones Temporales: Horarios Punta y Frecuencia Semanal

### Curva horaria típica en día laborable (Lunes a Viernes)
- **Madrugada (05:00 – 06:30):** Flujo ligero (LOS A–B), movimiento concentrado en Terminal Terrestre y mercados mayoristas.
- **Hora Punta Mañana (07:00 – 09:00):** **Pico máximo (+85 % demanda)**. Coinciden ingresos escolares, oficinas públicas del Cercado y entrada a la UNA Puno. Velocidades caen de 32 km/h a 9–14 km/h en Av. La Torre, Av. El Sol y Av. Floral.
- **Valle Matutino (09:30 – 12:00):** Flujo moderado (LOS C), congestión localizada en mercados (*Laykakota*, *Unión y Dignidad*, *Central*).
- **Hora Punta Mediodía (12:30 – 14:30):** **Segundo pico crítico (+75 % demanda)**. Salida escolar, receso laboral/universitario y carga/descarga comercial.
- **Hora Punta Tarde-Noche (17:30 – 20:00):** **Tercer pico crítico (+80 % demanda)**. Retorno masivo hacia *Alto Puno*, *Salcedo*, *Jayllihuaya* y *Chanu Chanu*.

### Patrón Semanal Recurrente
- **Sábados (06:00 – 17:00) — Feria Sabatina:** Ocupación masiva de tramos de *Av. El Sol*, *Av. Titicaca* y periferia de *Bellavista*. Bloqueo efectivo de carriles centrales; obliga a desviar flujos hacia *Av. Costanera* y *Av. Simón Bolívar*.
- **Domingos (08:00 – 14:00):** Congestión focalizada en ferias barriales (*Bellavista*, *Laykakota*), Plaza Mayor (izamiento dominical) y acceso a cementerios/salidas turísticas.

---

## 4. Cronograma Histórico Anual de Fechas Críticas en Puno

| Mes / Fechas | Evento Histórico / Estacional | Multiplicador Demanda | Corredores Afectados / Cerrados | Impacto en Combis y Colectivos |
| :--- | :--- | :---: | :--- | :--- |
| **Ene 01 – 06** | **Feria de Alasitas y Reyes Magos** | `1.35×` | Parque Dinámico, Av. Floral, Bellavista, Cercado | Cierres por puestos feriales y desvíos hacia Av. Costanera |
| **Ene – Mar (Lluvias)** | **Temporada de Lluvias Altiplánicas** | `1.30×` | Toda la red (aniegos en Av. El Sol, Av. Bolívar, Av. Costanera baja) | Reducción de capacidad vial (-25 %) y caída severa de velocidad |
| **Feb 01 – 15** | **Festividad Virgen de la Candelaria (UNESCO)** | `2.10×` | **Cierre total** en Av. Simón Bolívar, Av. Floral, Jr. Lima, Estadio Torres Belón | Máximo colapso anual; rutas largas deben operar exclusivamente por Circunvalación / Costanera Sur |
| **Mar 10 – 20** | **Inicio del Año Escolar y Semestre I UNA Puno** | `1.55×` | Av. La Torre, Av. Floral, Av. El Sol, Jr. Tacna | Sobresaturación en 07:00–08:45 y 12:30–14:15 |
| **Abr (Semana Santa)** | **Procesiones de Semana Santa y Feriado Largo** | `1.45×` | Plaza de Armas, Jr. Lima, Jr. Puno, Terminal Terrestre | Cierres temporales céntricos + pico interprovincial en Terminal |
| **May 01 – 15** | **Fiesta de las Cruces (Cruces de Mayo)** | `1.25×` | Accesos a cerros (Huajsapata, Azoguini), Av. Circunvalación Norte, Bellavista | Congestión intermitente por procesiones barriales |
| **Jun 21 – 29** | **Año Nuevo Andino, San Juan y Concursos de Sikuris** | `1.35×` | Av. Floral, Estadio Torres Belón, Puerto Muelle, Av. Costanera | Alta concentración peatonal y desvíos puntuales |
| **Jul 26 – 29** | **Fiestas Patrias y Desfiles Cívicos-Escolares** | `1.65×` | Av. Simón Bolívar, Plaza de Armas, Av. El Sol, Terminal Terrestre | Cierres por desfiles + pico turístico hacia Lago Titicaca |
| **Ago 25 – Sep 10** | **Inicio Semestre II UNA Puno** | `1.50×` | Av. Floral, Av. Sesquicentenario, Av. El Sol, Alto Puno ↔ UNA | Retorno de >19,000 universitarios a horarios punta |
| **Nov 01 – 02** | **Día de Todos los Santos (T'anta Wawas)** | `1.70×` | Accesos a Cementerio Central, Cementerio Yanamayo, Av. Circunvalación, Av. Bolívar | Redirección masiva de demanda hacia zonas de cementerios |
| **Nov 03 – 08** | **Aniversario de Puno (4 de Nov) y Corso Eco-Alegórico** | `1.90×` | Av. Simón Bolívar, Av. El Sol, Jr. Lima, Puerto Muelle (Manco Cápac y Mama Ocllo) | Segundo evento más crítico del año tras Candelaria |
| **Dic 18 – 31** | **Feria Navideña, Miniaturas y Campaña Comercial** | `1.65×` | Mercado Central, Mercado Laykakota, Unión y Dignidad, Av. El Sol + Lluvias | Comercio ambulatorio desbordado + lluvias de inicio de verano |

---

## 5. Modelo Algorítmico Propuesto: Redirección Diferenciada por Paradas

Para evitar que el algoritmo trate a todas las combis por igual (lo que generaría nuevos cuellos de botella o dejaría sin servicio a pasajeros del centro), se formula un **modelo de enrutamiento dinámico consciente de paradas y longitud de viaje**:

1. **Función de Costo Vial BPR Calibrada para Puno:**
   $$T_e(V_e) = T_{0,e} \cdot \left(1 + \alpha_h \left(\frac{V_e}{C_e \cdot \gamma_{\text{clima}}}\right)^{\beta_h}\right)$$
   donde $T_{0,e}$ es el tiempo a flujo libre, $V_e$ el flujo total (base horaria × factor calendario + combis asignadas + carga por incidente), $C_e$ la capacidad de la vía y $\gamma_{\text{clima}} \in [0.72, 1.0]$ el factor por lluvia altiplánica.

2. **Detección Automática de Congestión:**
   Todo arco con saturación $r_e = V_e / (C_e \cdot \gamma_{\text{clima}}) \ge \tau_{\text{detect}}$ (configurable, por defecto `0.78`) o estado `bloqueado` dispara una alerta de detección y activa la recalculación de trayectorias.

3. **Diferenciación por Perfil de Ruta y Paradas Obligatorias:**
   - **Vehículos de Ruta Larga / Expresa** (ej. *Alto Puno ↔ Salcedo / Jayllihuaya*, pocas paradas céntricas): se aplica una penalización de ingreso al casco histórico (`calle_centrica` × `2.8`) y una bonificación a vías de alivio (`arterial_periferica`: *Av. Costanera*, *Av. Circunvalación*). El algoritmo los extrae del centro de Puno.
   - **Vehículos de Ruta Intermedia** (ej. *UNA Puno ↔ Terminal Terrestre / Chanu Chanu*): ejecutan Dijkstra por tramos garantizando sus nodos hub obligatorios, migrando de *Av. El Sol / La Torre* hacia corredores paralelos (*Av. Simón Bolívar*, *Av. Costanera*, *Av. El Ejército*).
   - **Vehículos de Ruta Corta / Local con Paradas Obligatorias** (ej. *Bellavista ↔ Mercado Central ↔ Mercado Laykakota*): **mantienen estrictamente su secuencia de paradas obligatorias** ($O \to s_1 \to s_2 \to \dots \to D$), rodeando únicamente las cuadras bloqueadas o saturadas por colectoras contiguas (*Jr. Deza*, *Av. La Torre*, *Jr. Tacna*).

4. **Balanceo Iterativo de Carga:** Al recalcular la flota en orden de prioridad (*rutas largas primero*, luego *intermedias*, luego *locales*), cada ruta asignada actualiza el flujo virtual en los arcos alternos para distribuir las combis entre *Costanera*, *Circunvalación* y *El Ejército* sin trasladar el atasco a una sola avenida.

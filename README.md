# PunoFlow *(nombre provisional pendiente)* — Gestión Inteligente de Tráfico Urbano en Puno

Aplicación web desarrollada en **Next.js (App Router)** para el análisis histórico, detección de congestión y **redirección diferenciada por paradas** de vehículos menores (*combis* y *colectivos*) en la ciudad de **Puno, Perú** (3,827 m.s.n.m.).

## Objetivo del Proyecto
Abordar la congestión vehicular crítica en el casco histórico y ejes estructuradores de Puno (*Av. El Sol*, *Av. Simón Bolívar*, *Av. La Torre*, *Av. Floral*, *Jr. Tacna*) mediante un algoritmo que:
1. **Detecta congestión en tiempo real** usando la función de demora **BPR** calibrada para Puno y clasificación **LOS (A–F)**.
2. **Diferencia rutas según longitud y paradas obligatorias**:
   - **Rutas Largas / Expresas** (*Alto Puno ↔ Salcedo / Jayllihuaya*): son desviadas prioritariamente hacia arterias periféricas de alivio (*Av. Costanera* y *Av. Circunvalación*).
   - **Rutas Intermedias**: garantizan hubs clave (*UNA Puno*, *Terminal Terrestre*) migrando hacia corredores alternos.
   - **Rutas Cortas / Locales**: preservan el 100 % de sus paradas obligatorias (*Mercado Central*, *Hospital Regional*, *Mercado Laykakota*) rodeando únicamente las cuadras congestionadas o cerradas.
3. **Integra un cronograma histórico anual de Puno** (Feria Sabatina, Virgen de la Candelaria, Aniversario de Puno, Todos los Santos, inicio escolar/UNA Puno, Fiestas Patrias y temporada de lluvias).
4. **Permite insertar y simular datos propios**: nuevos bloqueos/incidentes, nuevas rutas de combis con paradas obligatorias y nuevas fechas del cronograma (con exportación/importación JSON).
5. **Incluye un Modo Presentación interactivo** integrado para exposición académica o técnica.

## Skills de Agente Implementados
- **Comunidad (`.agents/skills/`):** `frontend-design`, `vercel-react-best-practices`, `vercel-composition-patterns`, `nextjs-app-router-patterns`, `geospatial-frontend`, `presentation-deck`.
- **Dominio del proyecto (`.agent/skills/`):** `puno-traffic-simulation`, `ui-polish`, `verify-and-ship`.

## Ejecución Local
```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. Para verificar tipos y build de producción:
```bash
npm run verify
```

## Personalizar el Nombre del Proyecto
Edita `workingName` e `isNamePending` en [src/lib/brand.ts](src/lib/brand.ts) para actualizar el nombre en toda la interfaz.

## Documentación de Investigación
El estudio histórico completo de tráfico en Puno se encuentra en [docs/INVESTIGACION_TRAFICO_PUNO.md](docs/INVESTIGACION_TRAFICO_PUNO.md).

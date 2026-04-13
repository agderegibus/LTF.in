# Lock In — Life Tracker App

## Resumen

App de tracking de vida personal con dashboard único, input por lenguaje natural desde Claude Code (skill `/track`), input manual desde la web, integración con Strava, y sistema de gamificación completo. Estética dark minimal con acentos de fuego (warm gradient).

## Categorías (8)

| Categoría | Emoji | Qué trackea | Métrica principal |
|-----------|-------|-------------|-------------------|
| Gym & Running | 🏋️ | Entrenamientos, km, PRs, Strava sync | km / sesión completada |
| Comer bien | 🥗 | Comidas, calidad | Comidas sanas / total |
| Finanzas | 💰 | Gastos diarios | Monto gastado vs límite |
| Maestría | 📚 | Horas de estudio, entregas | Horas vs meta diaria |
| Aprender | 🧠 | Temas libres, exploración | Minutos dedicados |
| Programar | 💻 | Proyectos personales, skills | Horas vs meta diaria |
| No Bedrotting | 🚫🛏️ | No quedarse en cama sin razón | Sí/No binario |
| Madrugar | ⏰ | Hora de levantarse | Hora real vs meta |

## Arquitectura

```
tracker/
├── frontend/                → React + Vite
│   ├── src/
│   │   ├── components/      → Dashboard, InputBar, ProgressCard, ScoreBanner, WeekHeatmap, AchievementBadge
│   │   ├── hooks/           → useApi, useStrava
│   │   ├── styles/          → theme dark + fire accents
│   │   └── App.tsx
│   └── dist/                → build estático servido por FastAPI
├── backend/
│   ├── main.py              → FastAPI app, sirve frontend + API
│   ├── routers/
│   │   ├── entries.py       → CRUD de registros + bulk insert
│   │   ├── stats.py         → Scores, streaks, progreso, logros
│   │   └── strava.py        → OAuth flow + sync
│   ├── models.py            → SQLAlchemy models
│   ├── database.py          → SQLite connection (data/lockin.db)
│   └── services/
│       ├── scoring.py       → Sistema de puntos y rachas
│       └── strava.py        → Client de Strava API
├── data/                    → SQLite DB
├── requirements.txt
├── start.bat                → Script de inicio Windows
└── .env                     → Strava credentials (Client ID, Secret, tokens)
```

### Stack

- **Frontend:** React 18 + Vite + TypeScript
- **Backend:** FastAPI + SQLAlchemy + SQLite
- **Skill:** Claude Code custom skill (`/track`)
- **Strava:** OAuth2 + REST API v3

### Flujo de datos

1. **Desde skill `/track`:** Usuario escribe en Claude Code → Claude parsea → POST `/api/entries/bulk` → DB → dashboard se actualiza al recargar
2. **Desde web:** Usuario escribe en input bar → POST `/api/entries/bulk` con texto raw que el backend guarda tal cual (el parseo ya lo hizo el usuario al elegir categoría en formulario, o se guarda como texto libre)
3. **Desde Strava:** OAuth connect → sync periódico → actividades se convierten en entries automáticas

## Base de datos

### Tabla `entries`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INTEGER PK | Auto-increment |
| timestamp | DATETIME | Momento del registro |
| fecha | DATE | Fecha del día que aplica |
| categoria | TEXT | gym_running, comer_bien, finanzas, maestria, aprender, programar, no_bedrotting, madrugar |
| tipo | TEXT | Subtipo: running, gym, comida, gasto, estudio, hora, etc. |
| datos | JSON | Datos estructurados (km, tiempo, monto, horas, etc.) |
| texto_original | TEXT | Texto que escribió el usuario |
| fuente | TEXT | manual, skill, strava |

### Tabla `daily_scores`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INTEGER PK | Auto-increment |
| fecha | DATE UNIQUE | Un registro por día |
| scores_por_categoria | JSON | {gym_running: 12, finanzas: 5, ...} |
| score_total | INTEGER | Suma 0-100 |
| streak_general | INTEGER | Días consecutivos ≥ 70 |

### Tabla `streaks`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INTEGER PK | Auto-increment |
| categoria | TEXT | Categoría |
| streak_actual | INTEGER | Racha actual |
| streak_max | INTEGER | Mejor racha histórica |
| ultima_fecha | DATE | Último día activo |

### Tabla `strava_tokens`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INTEGER PK | Siempre 1 (single user) |
| client_id | TEXT | YOUR_CLIENT_ID |
| client_secret | TEXT | Encriptado o en .env |
| access_token | TEXT | Token actual |
| refresh_token | TEXT | Para renovar |
| expires_at | INTEGER | Timestamp de expiración |
| athlete_id | INTEGER | ID del atleta en Strava |

## Sistema de Scoring

### Score diario (0-100)

| Categoría | Peso | Cómo puntúa |
|-----------|------|-------------|
| Gym & Running | 15 | Entrenó = 15, no entrenó = 0. Bonus no aplica al score sino a logros |
| Comer bien | 15 | (comidas_sanas / total_comidas) × 15 |
| Madrugar | 15 | hora ≤ meta = 15, escala lineal -1pt por cada 8min tarde, mín 0 |
| No Bedrotting | 10 | Sí = 10, No = 0 |
| Maestría | 15 | (horas / meta_horas) × 15, cap en 15 |
| Programar | 15 | (horas / meta_horas) × 15, cap en 15 |
| Aprender | 10 | Dedicó ≥ 30min = 10, 15-30min = 5, < 15min = 0 |
| Finanzas | 5 | Bajo presupuesto = 5, sobre = 0 |

### Streaks

- **Por categoría:** Días consecutivos con actividad en esa categoría
- **General:** Días consecutivos con score ≥ 70
- Se rompe si un día no se cumple la condición
- Se recalcula al cerrar el día (medianoche o al registrar del día siguiente)

### Niveles semanales

- **S:** 95-100 (promedio semanal)
- **A:** 85-94
- **B:** 70-84
- **C:** 50-69
- **D:** < 50

### Logros (badges)

Ejemplos iniciales:
- "Primera semana" — completar 7 días seguidos
- "Racha de fuego" — 30 días con score ≥ 70
- "Centurión" — correr 100km acumulados
- "Semana S" — promedio semanal ≥ 95
- "Madrugador" — 14 días seguidos levantándose a la hora meta
- "Cero excusas" — 7 días seguidos con todas las categorías activas
- "Bestia" — score de 100 en un día

## Dashboard (UI)

### Diseño visual
- **Paleta:** Fondo #111, cards #1a1a1a, bordes #222, texto #fff/#888/#555
- **Acentos de fuego:** Gradiente #ff6b2b → #ff8c42 → #ffb347 en barras de progreso altas, badges, scores
- **Barras de progreso:** Grises cuando bajas, se encienden a naranja/ámbar al subir
- **Tipografía:** System font, pesos 200-700, uppercase con letter-spacing para labels

### Layout (single page, responsive)

1. **Top bar:** Logo "lock in" + badge del día de racha + fecha + settings
2. **Score banner:** Score del día /100 + delta vs ayer + racha general + hábitos completados + nivel semanal
3. **Quick input:** Barra de texto para registrar desde la web
4. **Cards grid:** 4 columnas desktop, 2 mobile. Una card por categoría con: label, emoji, dato principal, barra de progreso, streak
5. **Heatmap semanal:** 7 cuadrados (lun-dom) con score del día, color = intensidad de fuego

### Responsive
- Desktop: grid 4 columnas
- Tablet: grid 3 columnas
- Mobile: grid 2 columnas, score banner se stackea vertical
- Accesible desde el celular via `http://<ip-local>:8000`

## Skill `/track`

### Uso
```
/track hoy corrí 5km en 28 min, almorcé milanesa con ensalada, me levanté 7:15
```

### Comportamiento
1. Claude Code recibe el texto del usuario
2. El skill instruye a Claude a parsear el texto e identificar categorías y valores
3. Arma JSON con entries estructuradas
4. POST a `http://localhost:8000/api/entries/bulk`
5. Muestra confirmación:

```
✅ Registrado:
  🏋️ Running: 5km en 28:00 (5:36/km)
  🥗 Comer bien: milanesa con ensalada → 1 comida registrada
  ⏰ Madrugar: 7:15 (meta: 7:00, +15 min)

  📊 Score parcial: 45/100
```

### Subcomandos
- `/track` (sin args o con texto) → registrar entries
- `/track status` → score de hoy, qué falta, streaks activas
- `/track week` → resumen semanal con nivel
- `/track undo` → borrar último registro

### Formato del POST
```json
{
  "entries": [
    {
      "categoria": "gym_running",
      "tipo": "running",
      "datos": {"km": 5, "tiempo_min": 28},
      "texto_original": "corrí 5km en 28 min",
      "fuente": "skill"
    }
  ]
}
```

## Integración Strava

### Setup
- Client ID: YOUR_CLIENT_ID (en .env)
- Client Secret: en .env
- Callback URL: `http://localhost:8000/api/strava/callback`

### OAuth2 Flow
1. Botón "Conectar Strava" en la card de Gym → redirige a Strava authorize
2. Usuario aprueba → Strava redirige a callback con code
3. Backend intercambia code por tokens → guarda en DB
4. Access token se renueva automáticamente con refresh token

### Sync
- Al abrir dashboard: chequea actividades de últimas 24hs
- Botón manual "Sincronizar" en card de Gym
- Convierte actividades en entries de gym_running
- Anti-duplicado: si existe entry manual del mismo día con km ±20%, no duplica; prioriza dato Strava

### Actividades mapeadas
- Run → tipo "running" (km, tiempo, pace)
- Ride → tipo "cycling" (km, tiempo)
- WeightTraining → tipo "gym" (duración)
- Otras → tipo genérico con duración

## API Endpoints

| Método | Path | Descripción |
|--------|------|-------------|
| POST | `/api/entries/bulk` | Crear múltiples entries |
| GET | `/api/entries?fecha=YYYY-MM-DD` | Entries de un día |
| DELETE | `/api/entries/{id}` | Borrar entry |
| DELETE | `/api/entries/last` | Borrar último entry (para /track undo) |
| GET | `/api/stats/today` | Score de hoy, streaks, progreso por categoría |
| GET | `/api/stats/week` | Resumen semanal, nivel, heatmap |
| GET | `/api/stats/achievements` | Logros desbloqueados |
| GET | `/api/strava/connect` | Inicia OAuth flow (redirect) |
| GET | `/api/strava/callback` | Callback de OAuth |
| POST | `/api/strava/sync` | Sync manual de actividades |

## Configuración del usuario

Metas por defecto (modificables desde settings en la web):

| Setting | Default |
|---------|---------|
| Meta hora madrugar | 07:00 |
| Meta horas maestría/día | 2 |
| Meta horas programar/día | 2 |
| Presupuesto diario | $20.000 |
| Meta km running/semana | 20 |

Se guardan en una tabla `config` (key-value) en la DB.

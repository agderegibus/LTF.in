import { useEffect, useState, useCallback } from 'react'
import type { StatsToday, StatsWeek, EntryOut } from './types'
import { getStatsToday, getStatsWeek, postEntries } from './api'
import TopBar from './components/TopBar'
import ScoreBanner from './components/ScoreBanner'
import QuickInput from './components/QuickInput'
import CategoryCard from './components/CategoryCard'
import WeekHeatmap from './components/WeekHeatmap'
import EntryModal from './components/EntryModal'

// ── Definición de categorías ────────────────────────────────────────────────

interface CatDef {
  id: string
  nombre: string
  emoji: string
  peso: number
}

const CATEGORIAS: CatDef[] = [
  { id: 'gym_running',    nombre: 'Gym & Running',   emoji: '🏋️',  peso: 15 },
  { id: 'finanzas',       nombre: 'Finanzas',         emoji: '💰',  peso: 5  },
  { id: 'maestria',       nombre: 'Maestría',         emoji: '📚',  peso: 15 },
  { id: 'comer_bien',     nombre: 'Comer bien',       emoji: '🥗',  peso: 15 },
  { id: 'programar',      nombre: 'Programar',        emoji: '💻',  peso: 15 },
  { id: 'aprender',       nombre: 'Aprender',         emoji: '🧠',  peso: 10 },
  { id: 'rutina',         nombre: 'Rutina',            emoji: '🛏️',  peso: 10 },
  { id: 'madrugar',       nombre: 'Madrugar',         emoji: '⏰',  peso: 15 },
]

// ── Helper: label por categoría ─────────────────────────────────────────────

function getDatoLabel(
  catId: string,
  entries: EntryOut[],
  _config: Record<string, any>
): string {
  const mias = entries.filter((e) => e.categoria === catId)
  if (mias.length === 0) return '—'

  switch (catId) {
    case 'gym_running': {
      // Buscar minutos, km, o tipo de actividad
      const minutos = mias.reduce((s, e) => s + (Number(e.datos?.minutos) || 0), 0)
      const km = mias.reduce((s, e) => s + (Number(e.datos?.km) || 0), 0)
      if (km > 0) return `${km.toFixed(1)} km`
      if (minutos > 0) return `${minutos} min`
      return `${mias.length} act.`
    }
    case 'finanzas': {
      const e = mias[mias.length - 1]
      const tipo = e.tipo ?? e.datos?.tipo ?? 'registrado'
      return tipo
    }
    case 'maestria': {
      const horas = mias.reduce((s, e) => s + (Number(e.datos?.horas) || 0), 0)
      const minutos = mias.reduce((s, e) => s + (Number(e.datos?.minutos) || 0), 0)
      const total = horas + minutos / 60
      if (total > 0) return `${total.toFixed(1)}h`
      return `${mias.length} sesión`
    }
    case 'comer_bien': {
      const sanas = mias.filter(e => e.datos?.sana !== false).length
      const total = mias.length
      if (total === 0) return '—'
      return `${sanas}/${total} 🥗`
    }
    case 'programar': {
      const horas = mias.reduce((s, e) => s + (Number(e.datos?.horas) || 0), 0)
      const minutos = mias.reduce((s, e) => s + (Number(e.datos?.minutos) || 0), 0)
      const total = horas + minutos / 60
      if (total > 0) return `${total.toFixed(1)}h`
      return `${mias.length} sesión`
    }
    case 'aprender': {
      const temas = mias.map((e) => e.datos?.tema).filter(Boolean)
      if (temas.length > 0) return String(temas[0]).slice(0, 12)
      return `${mias.length} entrada`
    }
    case 'rutina': {
      const noBedrot = mias.some((e) => e.tipo === 'no_bedrotting')
      const hizoCama = mias.some((e) => e.tipo === 'hacer_cama')
      if (noBedrot && hizoCama) return '✓✓'
      if (noBedrot || hizoCama) return '✓'
      return '—'
    }
    case 'madrugar': {
      const e = mias[0]
      const hora = e.datos?.hora_despertar ?? e.datos?.hora ?? ''
      if (hora) return String(hora).slice(0, 5)
      return 'madrugó'
    }
    default:
      return `${mias.length} entrada`
  }
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [statsHoy, setStatsHoy] = useState<StatsToday | null>(null)
  const [statsSemana, setStatsSemana] = useState<StatsWeek | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalCat, setModalCat] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      setError(null)
      const [hoy, semana] = await Promise.all([getStatsToday(), getStatsWeek()])
      setStatsHoy(hoy)
      setStatsSemana(semana)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar datos')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
    // Refrescar cada 5 minutos
    const intervalo = setInterval(cargar, 5 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [cargar])

  const handleQuickInput = async (texto: string) => {
    // Crear entrada genérica con texto libre — el backend la parsea
    await postEntries([
      {
        categoria: 'general',
        tipo: 'nota',
        datos: { texto },
        texto_original: texto,
        fuente: 'web',
      },
    ])
    await cargar()
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (cargando) {
    return (
      <div className="loading-screen">
        <div className="loading-flame">🔥</div>
        <span className="loading-text">cargando...</span>
      </div>
    )
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !statsHoy || !statsSemana) {
    return (
      <div className="loading-screen">
        <span style={{ fontSize: '32px' }}>⚠️</span>
        <span className="loading-text">{error ?? 'sin datos'}</span>
        <button
          onClick={cargar}
          style={{
            marginTop: '16px',
            background: 'rgba(255,107,43,0.1)',
            border: '1px solid rgba(255,107,43,0.3)',
            color: '#ff8c42',
            borderRadius: '8px',
            padding: '8px 20px',
            cursor: 'pointer',
            fontSize: '12px',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
          }}
        >
          reintentar
        </button>
      </div>
    )
  }

  // ── Racha global ───────────────────────────────────────────────────────────
  const rachaGlobal = Object.values(statsHoy.streaks).reduce(
    (max, s) => Math.max(max, s.actual),
    0
  )

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app fade-in">
      <TopBar racha={rachaGlobal} />

      <ScoreBanner stats={statsHoy} week={statsSemana} />

      <QuickInput onSubmit={handleQuickInput} />

      {/* Grid de categorías */}
      <div className="cards-grid section">
        {CATEGORIAS.map((cat) => {
          const score = statsHoy.scores_por_categoria[cat.id] ?? 0
          const streak = statsHoy.streaks[cat.id] ?? { actual: 0, max: 0 }
          const datoLabel = getDatoLabel(cat.id, statsHoy.entries_hoy, statsHoy.config)

          const catEntries = statsHoy.entries_hoy.filter(e => e.categoria === cat.id)

          return (
            <CategoryCard
              key={cat.id}
              catId={cat.id}
              nombre={cat.nombre}
              emoji={cat.emoji}
              datoLabel={datoLabel}
              score={score}
              peso={cat.peso}
              racha={streak.actual}
              maxRacha={streak.max}
              entries={catEntries}
              onClick={() => setModalCat(cat.id)}
            />
          )
        })}
      </div>

      <WeekHeatmap
        dias={statsSemana.dias}
        promedio={statsSemana.promedio}
        nivel={statsSemana.nivel}
      />

      {/* Modal de entrada manual */}
      {modalCat && (() => {
        const cat = CATEGORIAS.find((c) => c.id === modalCat)
        if (!cat) return null
        return (
          <EntryModal
            catId={cat.id}
            catNombre={cat.nombre}
            catEmoji={cat.emoji}
            entriesHoy={statsHoy.entries_hoy}
            onGuardar={async (entries) => {
              await postEntries(entries)
              setModalCat(null)
              await cargar()
            }}
            onCerrar={() => setModalCat(null)}
          />
        )
      })()}
    </div>
  )
}

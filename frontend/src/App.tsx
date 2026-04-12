import { useEffect, useState, useCallback } from 'react'
import type { StatsToday, StatsWeek, EntryOut } from './types'
import { getStatsToday, getStatsWeek, postEntries, deleteEntry } from './api'
import TopBar from './components/TopBar'
import ScoreBanner from './components/ScoreBanner'
import QuickInput from './components/QuickInput'
import CategoryCard from './components/CategoryCard'
import WeekHeatmap from './components/WeekHeatmap'
import EntryModal from './components/EntryModal'
import SettingsModal from './components/SettingsModal'
import FinanzasSection from './components/FinanzasSection'
import EntriesTable from './components/EntriesTable'

// ── Category definitions (5 scoring categories) ─────────────────────────────

interface CatDef {
  id: string
  nombre: string
  emoji: string
  peso: number
}

const CATEGORIAS: CatDef[] = [
  { id: 'gym_running',  nombre: 'Gym & Running', emoji: '🏋️',  peso: 20 },
  { id: 'comer_bien',   nombre: 'Eat Well',      emoji: '🥗',  peso: 20 },
  { id: 'madrugar',     nombre: 'Wake Up Early',  emoji: '⏰',  peso: 20 },
  { id: 'rutina',       nombre: 'Routine',        emoji: '🛏️',  peso: 15 },
  { id: 'intelectual',  nombre: 'Focus Time',     emoji: '🧠',  peso: 25 },
]

// ── Helper: label per category ──────────────────────────────────────────────

function getDatoLabel(
  catId: string,
  entries: EntryOut[],
  _config: Record<string, any>
): string {
  const mias = entries.filter((e) => e.categoria === catId)
  if (mias.length === 0) return '—'

  switch (catId) {
    case 'gym_running': {
      const minutos = mias.reduce((s, e) => s + (Number(e.datos?.minutos) || 0), 0)
      const km = mias.reduce((s, e) => s + (Number(e.datos?.km) || 0), 0)
      if (km > 0) return `${km.toFixed(1)} km`
      if (minutos > 0) return `${minutos} min`
      return `${mias.length} act.`
    }
    case 'comer_bien': {
      const sanas = mias.filter(e => e.datos?.sana !== false).length
      const total = mias.length
      if (total === 0) return '—'
      return `${sanas}/${total} 🥗`
    }
    case 'intelectual': {
      const horas = mias.reduce((s, e) => s + (Number(e.datos?.horas) || 0), 0)
      const minutos = mias.reduce((s, e) => s + (Number(e.datos?.minutos) || 0), 0)
      const total = horas + minutos / 60
      if (total > 0) return `${total.toFixed(1)}h`
      return `${mias.length} session`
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
      const goal = _config?.meta_hora_madrugar || '07:00'
      if (hora) return `Goal ${goal} · Today ${String(hora).slice(0, 5)}`
      return `Goal ${goal}`
    }
    default:
      return `${mias.length} entry`
  }
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [statsHoy, setStatsHoy] = useState<StatsToday | null>(null)
  const [statsSemana, setStatsSemana] = useState<StatsWeek | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalCat, setModalCat] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const cargar = useCallback(async () => {
    try {
      setError(null)
      const [hoy, semana] = await Promise.all([getStatsToday(), getStatsWeek()])
      setStatsHoy(hoy)
      setStatsSemana(semana)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
    // Refresh every 5 minutes
    const intervalo = setInterval(cargar, 5 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [cargar])

  const handleQuickInput = async (texto: string) => {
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
        <span className="loading-text">loading...</span>
      </div>
    )
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !statsHoy || !statsSemana) {
    return (
      <div className="loading-screen">
        <span style={{ fontSize: '32px' }}>&#9888;&#65039;</span>
        <span className="loading-text">{error ?? 'no data'}</span>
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
          retry
        </button>
      </div>
    )
  }

  // ── Global streak ─────────────────────────────────────────────────────────
  const rachaGlobal = Object.values(statsHoy.streaks).reduce(
    (max, s) => Math.max(max, s.actual),
    0
  )

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app fade-in">
      <TopBar racha={rachaGlobal} onSettingsClick={() => setShowSettings(true)} />

      <ScoreBanner stats={statsHoy} week={statsSemana} />

      <QuickInput onSubmit={handleQuickInput} />

      {/* Category cards grid */}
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

      <EntriesTable
        entries={statsHoy.entries_hoy}
        onDelete={async (id) => {
          await deleteEntry(id)
          await cargar()
        }}
      />

      <WeekHeatmap
        dias={statsSemana.dias}
        promedio={statsSemana.promedio}
        nivel={statsSemana.nivel}
      />

      {/* Finances section (separate from scoring) */}
      <FinanzasSection
        entries={statsHoy.entries_hoy}
        onRefresh={cargar}
      />

      {/* Entry modal */}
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

      {/* Settings modal */}
      {showSettings && (
        <SettingsModal onClose={() => { setShowSettings(false); cargar() }} />
      )}
    </div>
  )
}

import { useEffect, useState, useCallback, useRef } from 'react'
import type { StatsToday, StatsWeek, EntryOut } from './types'
import { getStatsToday, getStatsWeek, postEntries, deleteEntry } from './api'
import { ToastProvider, useToast } from './components/Toast'
import TopBar from './components/TopBar'
import ScoreBanner from './components/ScoreBanner'
import WhatsNext from './components/WhatsNext'
import QuickInput from './components/QuickInput'
import CategoryCard from './components/CategoryCard'
import WeekHeatmap from './components/WeekHeatmap'
import EntryModal from './components/EntryModal'
import SettingsModal from './components/SettingsModal'
import FinanzasSection from './components/FinanzasSection'
import StatsDashboard from './components/StatsDashboard'
import BodyMetrics from './components/BodyMetrics'
import EntriesTable from './components/EntriesTable'
import Celebration from './components/Celebration'
import FloatingTimer from './components/FloatingTimer'
import { usePomodoro } from './hooks/usePomodoro'
import { playSound } from './sounds'

// ── Category definitions (5 scoring categories) ─────────────────────────────

interface CatDef {
  id: string
  nombre: string
  emoji: string
  peso: number
}

const CATEGORIAS: CatDef[] = [
  { id: 'gym_running',  nombre: 'Gym & Running', emoji: '\u{1f3cb}\ufe0f',  peso: 20 },
  { id: 'comer_bien',   nombre: 'Eat Well',      emoji: '\u{1f957}',  peso: 20 },
  { id: 'madrugar',     nombre: 'Wake Up Early',  emoji: '\u23f0',  peso: 20 },
  { id: 'rutina',       nombre: 'Routine',        emoji: '\u{1f6cf}\ufe0f',  peso: 15 },
  { id: 'intelectual',  nombre: 'Focus / Deep Work', emoji: '\u{1f9e0}',  peso: 25 },
]

// ── Helper: label per category ──────────────────────────────────────────────

function getDatoLabel(
  catId: string,
  entries: EntryOut[],
  _config: Record<string, any>
): string {
  const mias = entries.filter((e) => e.categoria === catId)
  if (mias.length === 0) return '\u2014'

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
      if (total === 0) return '\u2014'
      return `${sanas}/${total} \u{1f957}`
    }
    case 'intelectual': {
      const horas = mias.reduce((s, e) => s + (Number(e.datos?.horas) || 0), 0)
      const minutos = mias.reduce((s, e) => s + (Number(e.datos?.minutos) || 0), 0)
      const total = horas + minutos / 60
      if (total > 0) return `${total.toFixed(1)}h`
      return `${mias.length} session`
    }
    case 'rutina': {
      const done = mias.filter(e => e.datos?.cumplido).length
      if (done === 0) return '\u2014'
      return `${done}/5 \u2713`
    }
    case 'madrugar': {
      const e = mias[0]
      const hora = e.datos?.hora_despertar ?? e.datos?.hora ?? ''
      if (hora) return String(hora).slice(0, 5)
      return '\u2014'
    }
    default:
      return `${mias.length} entry`
  }
}

// ── Inner App (uses toast context) ──────────────────────────────────────────

function AppInner() {
  const [statsHoy, setStatsHoy] = useState<StatsToday | null>(null)
  const [statsSemana, setStatsSemana] = useState<StatsWeek | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalCat, setModalCat] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | null>(null) // null = today
  const [celebrationTrigger, setCelebrationTrigger] = useState(false)
  const prevScoreRef = useRef<number>(0)
  const hasShownCelebration = useRef(false)

  const { addToast } = useToast()

  const cargarRef = useRef<() => Promise<void>>()

  const pomodoro = usePomodoro(async (subtype, minutes) => {
    await postEntries([{
      categoria: 'intelectual',
      tipo: subtype,
      datos: { minutos: minutes, subtipo: subtype, fuente: 'pomodoro' },
      fuente: 'manual',
    }])
    playSound('pomodoroComplete')
    addToast('Pomodoro complete!', 0)
    if (cargarRef.current) await cargarRef.current()
  })

  const cargar = useCallback(async () => {
    try {
      setError(null)
      const [hoy, semana] = await Promise.all([
        getStatsToday(selectedDate || undefined),
        getStatsWeek(),
      ])
      setStatsHoy(hoy)
      setStatsSemana(semana)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data')
    } finally {
      setCargando(false)
    }
  }, [selectedDate])

  cargarRef.current = cargar

  useEffect(() => {
    cargar()
    const intervalo = setInterval(cargar, 5 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [cargar])

  // Celebration trigger when score hits 100
  useEffect(() => {
    if (!statsHoy) return
    const score = Math.round(statsHoy.score_total)
    if (score >= 100 && prevScoreRef.current < 100 && !hasShownCelebration.current) {
      setCelebrationTrigger(true)
      hasShownCelebration.current = true
      playSound('celebration')
      // Reset trigger after animation
      setTimeout(() => setCelebrationTrigger(false), 4000)
    }
    prevScoreRef.current = score
  }, [statsHoy])

  const handleParsedEntries = async (entries: import('./smartParser').ParsedEntry[]) => {
    await postEntries(entries.map(e => ({
      ...e,
      fuente: 'web',
    })), selectedDate || undefined)
    playSound('log')
    addToast(`Logged ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}!`, 0)
    await cargar()
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (cargando) {
    return (
      <div className="loading-screen">
        <div className="loading-flame">{'\u{1f525}'}</div>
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

  // ── Score & streak ─────────────────────────────────────────────────────────
  const score = Math.round(statsHoy.score_total)

  const rachaGlobal = Object.values(statsHoy.streaks).reduce(
    (max, s) => Math.max(max, s.actual), 0
  )

  // Build category info for WhatsNext
  const catInfos = CATEGORIAS.map(cat => ({
    id: cat.id,
    nombre: cat.nombre,
    emoji: cat.emoji,
    peso: statsHoy.config?.[`peso_${cat.id}`] ?? cat.peso,
    score: statsHoy.scores_por_categoria[cat.id] ?? 0,
  }))

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app fade-in">

      <TopBar
        racha={rachaGlobal}
        score={score}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        onSettingsClick={() => setShowSettings(true)}
      />

      <ScoreBanner stats={statsHoy} week={statsSemana} />

      <WhatsNext
        categories={catInfos}
        totalScore={score}
        onCategoryClick={(catId) => setModalCat(catId)}
      />

      <QuickInput
        onParsedEntries={handleParsedEntries}
        onOpenModal={(catId) => setModalCat(catId)}
        onUnparsed={(text) => addToast(`Couldn't parse: "${text}"`, 0)}
      />

      {/* Ultrawide: 2 columns. Normal: single column */}
      <div className="app-ultrawide">
        <div className="app-col-left">
          {/* Category cards grid */}
          <div className="cards-grid section">
            {CATEGORIAS.map((cat, index) => {
              const catScore = statsHoy.scores_por_categoria[cat.id] ?? 0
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
                  score={catScore}
                  peso={statsHoy.config?.[`peso_${cat.id}`] ?? cat.peso}
                  racha={streak.actual}
                  maxRacha={streak.max}
                  entries={catEntries}
                  config={statsHoy.config}
                  onClick={() => setModalCat(cat.id)}
                  animationIndex={index}
                />
              )
            })}
            {/* X Mode card (only if enabled) */}
            {statsHoy.config?.x_mode_enabled === 'true' && (() => {
              const xScore = statsHoy.scores_por_categoria['x_mode'] ?? 0
              const xPeso = statsHoy.config?.peso_x_mode ? Number(statsHoy.config.peso_x_mode) : 0
              const xEntries = statsHoy.entries_hoy.filter(e => e.categoria === 'x_mode')
              const xStreak = statsHoy.streaks['x_mode'] ?? { actual: 0, max: 0 }
              const xDone = xEntries.some(e => e.datos?.cumplido)
              return (
                <CategoryCard
                  key="x_mode"
                  catId="x_mode"
                  nombre="X"
                  emoji="✖"
                  datoLabel={xDone ? '✓' : '—'}
                  score={xScore}
                  peso={xPeso || 1}
                  racha={xStreak.actual}
                  maxRacha={xStreak.max}
                  entries={xEntries}
                  config={statsHoy.config}
                  onClick={() => setModalCat('x_mode')}
                  animationIndex={5}
                />
              )
            })()}
          </div>

          <EntriesTable
            entries={statsHoy.entries_hoy}
            onDelete={async (id) => {
              await deleteEntry(id)
              await cargar()
            }}
          />

          <FinanzasSection />

          <BodyMetrics />
        </div>

        <div className="app-col-right">
          <WeekHeatmap
            dias={statsSemana.dias}
            promedio={statsSemana.promedio}
            nivel={statsSemana.nivel}
          />

          <StatsDashboard
            xModeEnabled={statsHoy.config?.x_mode_enabled === 'true'}
            streaks={statsHoy.streaks}
          />
        </div>
      </div>

      {/* Entry modal */}
      {modalCat && (() => {
        const cat = CATEGORIAS.find((c) => c.id === modalCat)
        const isXMode = modalCat === 'x_mode'
        if (!cat && !isXMode) return null
        return (
          <EntryModal
            catId={isXMode ? 'x_mode' : cat!.id}
            catNombre={isXMode ? 'X' : cat!.nombre}
            catEmoji={isXMode ? '✖' : cat!.emoji}
            entriesHoy={statsHoy.entries_hoy}
            onGuardar={async (entries) => {
              await postEntries(entries, selectedDate || undefined)
              setModalCat(null)
              const peso = isXMode ? Number(statsHoy.config?.peso_x_mode || 0) : (statsHoy.config?.[`peso_${cat!.id}`] ?? cat!.peso)
              playSound('log')
              addToast('Logged!', peso)
              await cargar()
            }}
            onCerrar={() => setModalCat(null)}
            pomodoroState={!isXMode && cat?.id === 'intelectual' ? pomodoro.state : undefined}
            pomodoroControls={!isXMode && cat?.id === 'intelectual' ? { start: pomodoro.start, pause: pomodoro.pause, reset: pomodoro.reset, setSubtype: pomodoro.setSubtype } : undefined}
          />
        )
      })()}

      {/* Settings modal */}
      {showSettings && (
        <SettingsModal onClose={() => { setShowSettings(false); cargar() }} />
      )}

      {/* Floating pomodoro timer */}
      <FloatingTimer
        state={pomodoro.state}
        onClick={() => setModalCat('intelectual')}
      />

      {/* Celebration overlay */}
      <Celebration trigger={celebrationTrigger} />
    </div>
  )
}

// ── App wrapper with ToastProvider ───────────────────────────────────────────

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  )
}

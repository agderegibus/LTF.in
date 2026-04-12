import { useEffect, useState, useCallback } from 'react'
import type { EntryOut } from '../types'
import type { PomodoroState } from '../hooks/usePomodoro'
import PomodoroTimer from './PomodoroTimer'
import { playSound } from '../sounds'

interface PomodoroControls {
  start: () => void
  pause: () => void
  reset: () => void
  setSubtype: (s: string) => void
}

interface EntryModalProps {
  catId: string
  catNombre: string
  catEmoji: string
  entriesHoy: EntryOut[]
  onGuardar: (entries: any[]) => Promise<void>
  onCerrar: () => void
  pomodoroState?: PomodoroState
  pomodoroControls?: PomodoroControls
}

// ── Subform: gym_running ─────────────────────────────────────────────────────

function FormGymRunning({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [tipo, setTipo] = useState<'corri' | 'gym' | 'otro'>('corri')
  const [km, setKm] = useState('')
  const [tiempo, setTiempo] = useState('')
  const [duracion, setDuracion] = useState('')
  const [tipoGym, setTipoGym] = useState('')
  const [descripcion, setDescripcion] = useState('')

  const handleGuardar = () => {
    let datos: Record<string, any> = { tipo_actividad: tipo }
    if (tipo === 'corri') {
      if (km) datos.km = parseFloat(km)
      if (tiempo) datos.minutos = parseInt(tiempo)
    } else if (tipo === 'gym') {
      if (duracion) datos.minutos = parseInt(duracion)
      if (tipoGym) datos.tipo = tipoGym
    } else {
      if (descripcion) datos.descripcion = descripcion
      if (duracion) datos.minutos = parseInt(duracion)
    }
    onSubmit([{ categoria: 'gym_running', tipo, datos }])
  }

  return (
    <>
      <div className="toggle-group">
        {(['corri', 'gym', 'otro'] as const).map((t) => (
          <button
            key={t}
            className={`toggle-btn${tipo === t ? ' active' : ''}`}
            onClick={() => setTipo(t)}
            type="button"
          >
            {t === 'corri' ? 'Run' : t === 'gym' ? 'Gym' : 'Other'}
          </button>
        ))}
      </div>

      {tipo === 'corri' && (
        <div className="modal-row">
          <div className="modal-field">
            <label>Kilometers</label>
            <input
              className="modal-input"
              type="number"
              step="0.1"
              min="0"
              placeholder="0.0"
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </div>
          <div className="modal-field">
            <label>Time (min)</label>
            <input
              className="modal-input"
              type="number"
              min="0"
              placeholder="0"
              value={tiempo}
              onChange={(e) => setTiempo(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === 'gym' && (
        <div className="modal-row">
          <div className="modal-field">
            <label>Duration (min)</label>
            <input
              className="modal-input"
              type="number"
              min="0"
              placeholder="60"
              value={duracion}
              onChange={(e) => setDuracion(e.target.value)}
            />
          </div>
          <div className="modal-field">
            <label>Workout type</label>
            <input
              className="modal-input"
              type="text"
              placeholder="chest & biceps"
              value={tipoGym}
              onChange={(e) => setTipoGym(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === 'otro' && (
        <div className="modal-row">
          <div className="modal-field">
            <label>Description</label>
            <input
              className="modal-input"
              type="text"
              placeholder="what did you do"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>
          <div className="modal-field">
            <label>Duration (min)</label>
            <input
              className="modal-input"
              type="number"
              min="0"
              placeholder="30"
              value={duracion}
              onChange={(e) => setDuracion(e.target.value)}
            />
          </div>
        </div>
      )}

      <button className="btn-fire" onClick={handleGuardar} type="button">
        Save
      </button>
    </>
  )
}

// ── Subform: comer_bien (3 meals) ────────────────────────────────────────────

const COMIDAS = [
  { key: 'almuerzo', label: 'Lunch', emoji: '🍽️' },
  { key: 'merienda', label: 'Snack', emoji: '☕' },
  { key: 'cena', label: 'Dinner', emoji: '🌙' },
] as const

type ComidaState = { descripcion: string; tipo: 'healthy' | 'cheat' | null }

function FormComerBien({
  entriesHoy,
  onSubmit,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
}) {
  const comidasHoy = entriesHoy.filter((e) => e.categoria === 'comer_bien')

  const getExisting = (key: string) => {
    const existing = comidasHoy.find((e) => e.datos?.comida === key || e.tipo === key)
    if (existing) return {
      descripcion: existing.datos?.descripcion || '',
      tipo: (existing.datos?.sana === false ? 'cheat' : 'healthy') as 'healthy' | 'cheat',
    }
    return { descripcion: '', tipo: null as 'healthy' | 'cheat' | null }
  }

  const [comidas, setComidas] = useState<Record<string, ComidaState>>({
    almuerzo: getExisting('almuerzo'),
    merienda: getExisting('merienda'),
    cena: getExisting('cena'),
  })

  const updateComida = (key: string, field: Partial<ComidaState>) => {
    setComidas(prev => ({ ...prev, [key]: { ...prev[key], ...field } }))
  }

  const handleGuardar = () => {
    const entries: any[] = []
    for (const c of COMIDAS) {
      const state = comidas[c.key]
      const yaExiste = comidasHoy.some(e => e.datos?.comida === c.key || e.tipo === c.key)
      if (state.tipo && !yaExiste) {
        entries.push({
          categoria: 'comer_bien',
          tipo: c.key,
          datos: {
            comida: c.key,
            descripcion: state.descripcion || c.label,
            sana: state.tipo === 'healthy',
          },
        })
      }
    }
    if (entries.length > 0) onSubmit(entries)
  }

  return (
    <>
      {COMIDAS.map(c => {
        const state = comidas[c.key]
        const yaExiste = comidasHoy.some(e => e.datos?.comida === c.key || e.tipo === c.key)
        const existing = comidasHoy.find(e => e.datos?.comida === c.key || e.tipo === c.key)

        return (
          <div key={c.key} style={{
            background: 'var(--bg-base)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px',
            marginBottom: 'var(--gap-sm)',
            opacity: yaExiste ? 0.6 : 1,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span>{c.emoji}</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {c.label}
              </span>
              {yaExiste && (
                <span style={{ fontSize: '10px', color: 'var(--fire-mid)', marginLeft: 'auto' }}>
                  ✓ {existing?.datos?.sana === false ? 'cheat' : 'healthy'}
                </span>
              )}
            </div>

            {!yaExiste && (
              <>
                <input
                  className="modal-input"
                  type="text"
                  placeholder={`What did you have for ${c.label.toLowerCase()}?`}
                  value={state.descripcion}
                  onChange={e => updateComida(c.key, { descripcion: e.target.value })}
                  style={{ marginBottom: '8px', fontSize: '13px' }}
                />
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className={`toggle-btn${state.tipo === 'healthy' ? ' active' : ''}`}
                    onClick={() => updateComida(c.key, { tipo: 'healthy' })}
                    style={{ flex: 1, padding: '6px', fontSize: '12px' }}
                  >
                    🥗 Healthy
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn${state.tipo === 'cheat' ? ' active' : ''}`}
                    onClick={() => updateComida(c.key, { tipo: 'cheat' })}
                    style={{
                      flex: 1, padding: '6px', fontSize: '12px',
                      ...(state.tipo === 'cheat' ? { background: 'rgba(255,80,80,0.15)', borderColor: '#ff5050', color: '#ff5050' } : {}),
                    }}
                  >
                    🍔 Cheat
                  </button>
                </div>
              </>
            )}
          </div>
        )
      })}

      <button className="btn-fire" onClick={handleGuardar} type="button" style={{ marginTop: 'var(--gap-sm)' }}>
        Save
      </button>
    </>
  )
}

// ── Subform: intelectual (with pomodoro) ────────────────────────────────────

const FOCUS_SUBTYPES = [
  { key: 'maestria', label: 'Study', emoji: '📚' },
  { key: 'programar', label: 'Code', emoji: '💻' },
  { key: 'aprender', label: 'Learn', emoji: '🧠' },
  { key: 'leer', label: 'Read', emoji: '📖' },
] as const

function FormIntelectual({
  entriesHoy,
  onSubmit,
  pomodoroState,
  pomodoroControls,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
  pomodoroState?: PomodoroState
  pomodoroControls?: PomodoroControls
}) {
  const [manualHours, setManualHours] = useState('')
  const [topic, setTopic] = useState('')

  const subtype = pomodoroState?.subtype ?? 'maestria'
  const pomodorosCompleted = pomodoroState?.pomodorosCompleted ?? 0

  const intEntries = entriesHoy.filter((e) => e.categoria === 'intelectual')
  const totalMinToday = intEntries.reduce((s, e) => {
    const d = e.datos || {}
    return s + (Number(d.horas) || 0) * 60 + (Number(d.minutos) || 0)
  }, 0)

  const handleManualSave = () => {
    if (!manualHours) return
    onSubmit([
      {
        categoria: 'intelectual',
        tipo: subtype,
        datos: {
          horas: parseFloat(manualHours),
          subtipo: subtype,
          ...(topic && { tema: topic }),
        },
      },
    ])
  }

  const totalHoursDisplay = (totalMinToday / 60).toFixed(1)

  return (
    <>
      {/* Sub-type selector */}
      <div className="toggle-group">
        {FOCUS_SUBTYPES.map((st) => (
          <button
            key={st.key}
            className={`toggle-btn${subtype === st.key ? ' active' : ''}`}
            onClick={() => pomodoroControls?.setSubtype(st.key)}
            type="button"
            style={{ fontSize: '12px', padding: '6px 4px' }}
          >
            {st.emoji} {st.label}
          </button>
        ))}
      </div>

      {/* Today's total */}
      <div style={{
        textAlign: 'center',
        marginBottom: '16px',
        padding: '8px',
        background: 'var(--bg-base)',
        borderRadius: 'var(--radius-sm)',
      }}>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Total focused today
        </span>
        <div style={{ fontSize: '20px', fontWeight: 300, color: '#ff8c42', marginTop: '4px' }}>
          {totalHoursDisplay}h
        </div>
      </div>

      {/* Pomodoro timer */}
      <div style={{ marginBottom: '20px' }}>
        {pomodoroState && pomodoroControls ? (
          <PomodoroTimer
            phase={pomodoroState.phase}
            secondsLeft={pomodoroState.secondsLeft}
            running={pomodoroState.running}
            onStart={pomodoroControls.start}
            onPause={pomodoroControls.pause}
            onReset={pomodoroControls.reset}
          />
        ) : null}
        {pomodorosCompleted > 0 && (
          <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
            {'\u{1f345}'} {pomodorosCompleted} pomodoro{pomodorosCompleted !== 1 ? 's' : ''} completed this session
          </div>
        )}
      </div>

      {/* Manual entry divider */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px', margin: '16px 0',
      }}>
        <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          or log manually
        </span>
        <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
      </div>

      {/* Manual entry */}
      <div className="modal-row">
        <div className="modal-field">
          <label>Hours</label>
          <input
            className="modal-input"
            type="number"
            min="0"
            step="0.5"
            placeholder="1.0"
            value={manualHours}
            onChange={(e) => setManualHours(e.target.value)}
          />
        </div>
        <div className="modal-field">
          <label>Topic (optional)</label>
          <input
            className="modal-input"
            type="text"
            placeholder="what you worked on..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
      </div>
      <button className="btn-fire" onClick={handleManualSave} type="button">
        Save
      </button>
    </>
  )
}

// ── Subform: rutina ──────────────────────────────────────────────────────────

const RUTINA_ITEMS = [
  { tipo: 'no_bedrotting', label: 'No bedrotting', desc: 'Got up productive' },
  { tipo: 'hacer_cama', label: 'Made bed', desc: 'Bed is made' },
  { tipo: 'orden', label: 'Tidy up', desc: 'Cleaned space / desk' },
  { tipo: 'higiene', label: 'Hygiene', desc: 'Shower / skincare / grooming' },
  { tipo: 'no_doomscroll', label: 'No doomscrolling', desc: 'No wasted time on socials' },
]

function FormRutina({
  entriesHoy,
  onSubmit,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
}) {
  const alreadyDone = new Set(
    entriesHoy
      .filter(e => e.categoria === 'rutina' && e.datos?.cumplido)
      .map(e => e.tipo)
  )

  const [checked, setChecked] = useState<Set<string>>(new Set())

  const toggle = (tipo: string) => {
    if (alreadyDone.has(tipo)) return
    playSound('click')
    setChecked(prev => {
      const next = new Set(prev)
      if (next.has(tipo)) next.delete(tipo)
      else next.add(tipo)
      return next
    })
  }

  const handleGuardar = () => {
    const entries = Array.from(checked)
      .filter(tipo => !alreadyDone.has(tipo))
      .map(tipo => ({ categoria: 'rutina', tipo, datos: { cumplido: true } }))
    if (entries.length > 0) onSubmit(entries)
  }

  const totalItems = RUTINA_ITEMS.length
  const doneCount = alreadyDone.size + checked.size

  return (
    <>
      <div style={{
        textAlign: 'center', marginBottom: '12px', padding: '8px',
        background: 'var(--bg-base)', borderRadius: 'var(--radius-sm)',
      }}>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Routine checklist
        </span>
        <div style={{ fontSize: '18px', fontWeight: 300, color: doneCount === totalItems ? '#ff8c42' : '#fff', marginTop: '4px' }}>
          {doneCount}/{totalItems}
        </div>
      </div>

      {RUTINA_ITEMS.map(item => {
        const done = alreadyDone.has(item.tipo)
        const isChecked = done || checked.has(item.tipo)

        return (
          <div
            key={item.tipo}
            className={`check-item${isChecked ? ' checked' : ''}`}
            onClick={() => toggle(item.tipo)}
            style={{ opacity: done ? 0.6 : 1, cursor: done ? 'default' : 'pointer' }}
          >
            <div className="check-box">
              {isChecked && <span style={{ fontSize: '12px', color: '#fff' }}>✓</span>}
            </div>
            <div>
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                {item.label}
              </span>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>
                {item.desc}
                {done && (
                  <span style={{ color: 'var(--fire-mid)', marginLeft: '8px' }}>
                    ✓ logged
                  </span>
                )}
              </div>
            </div>
          </div>
        )
      })}

      <div style={{ marginTop: 'var(--gap-md)' }}>
        <button className="btn-fire" onClick={handleGuardar} type="button">
          Save
        </button>
      </div>
    </>
  )
}

// ── Subform: madrugar ────────────────────────────────────────────────────────

function FormMadrugar({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [hora, setHora] = useState('')

  const handleGuardar = () => {
    if (!hora) return
    onSubmit([{
      categoria: 'madrugar',
      tipo: 'despertar',
      datos: { hora },
    }])
  }

  return (
    <>
      <div className="modal-field">
        <label>Wake up time</label>
        <input
          className="modal-input"
          type="time"
          value={hora}
          onChange={(e) => setHora(e.target.value)}
        />
      </div>
      <button className="btn-fire" onClick={handleGuardar} type="button">
        Save
      </button>
    </>
  )
}

// ── Subform: x_mode ─────────────────────────────────────────────────────────

function FormXMode({
  entriesHoy,
  onSubmit,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
}) {
  const alreadyDone = entriesHoy.some(
    e => e.categoria === 'x_mode' && e.datos?.cumplido
  )

  const handleLog = () => {
    if (alreadyDone) return
    playSound('click')
    onSubmit([{ categoria: 'x_mode', tipo: 'check', datos: { cumplido: true } }])
  }

  return (
    <>
      <div style={{
        textAlign: 'center', padding: '20px 0',
      }}>
        {alreadyDone ? (
          <>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>✓</div>
            <div style={{ fontSize: '14px', color: 'var(--fire-mid)' }}>Logged for today. Stay strong.</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Did you maintain discipline today?
            </div>
            <button className="btn-fire" onClick={handleLog} type="button" style={{ padding: '12px 40px', fontSize: '16px' }}>
              Yes — Lock In
            </button>
          </>
        )}
      </div>
    </>
  )
}

// ── EntryModal principal ─────────────────────────────────────────────────────

export default function EntryModal({
  catId,
  catNombre,
  catEmoji,
  entriesHoy,
  onGuardar,
  onCerrar,
  pomodoroState,
  pomodoroControls,
}: EntryModalProps) {
  const entriesCat = entriesHoy.filter((e) => e.categoria === catId)

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    },
    [onCerrar]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [handleKey])

  const handleSubmit = async (entries: any[]) => {
    await onGuardar(entries)
  }

  const renderForm = () => {
    switch (catId) {
      case 'gym_running':
        return <FormGymRunning onSubmit={handleSubmit} />
      case 'comer_bien':
        return <FormComerBien entriesHoy={entriesCat} onSubmit={handleSubmit} />
      case 'intelectual':
        return <FormIntelectual entriesHoy={entriesCat} onSubmit={handleSubmit} pomodoroState={pomodoroState} pomodoroControls={pomodoroControls} />
      case 'rutina':
        return <FormRutina entriesHoy={entriesCat} onSubmit={handleSubmit} />
      case 'madrugar':
        return <FormMadrugar onSubmit={handleSubmit} />
      case 'x_mode':
        return <FormXMode entriesHoy={entriesCat} onSubmit={handleSubmit} />
      default:
        return <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No form for this category.</p>
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <span className="emoji">{catEmoji}</span>
          <h2>{catNombre}</h2>
        </div>

        {/* Form */}
        {renderForm()}

        {/* Cancel */}
        <div style={{ textAlign: 'center', marginTop: 'var(--gap-md)' }}>
          <button
            onClick={onCerrar}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: '13px',
              cursor: 'pointer',
              padding: '4px 8px',
              letterSpacing: '0.05em',
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

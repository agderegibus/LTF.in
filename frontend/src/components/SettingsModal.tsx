import { useState, useEffect, useCallback } from 'react'
import { getConfig, putConfig } from '../api'

interface SettingsModalProps {
  onClose: () => void
}

const CATEGORIAS_CONFIG = [
  { id: 'gym_running',  nombre: 'Gym & Running',    emoji: '🏋️', key: 'peso_gym_running' },
  { id: 'comer_bien',   nombre: 'Eat Well',          emoji: '🥗', key: 'peso_comer_bien' },
  { id: 'madrugar',     nombre: 'Wake Up Early',     emoji: '⏰', key: 'peso_madrugar' },
  { id: 'rutina',       nombre: 'Routine',           emoji: '🛏️', key: 'peso_rutina' },
  { id: 'intelectual',  nombre: 'Focus / Deep Work', emoji: '🧠', key: 'peso_intelectual' },
]

const RUTINA_ITEMS = [
  '🛏️ Make the bed',
  '🧘 Morning stretch / meditation',
  '🚿 Shower',
  '📓 Journal / review goals',
  '🌙 Sleep on time',
]

const PRESETS: Record<string, number[]> = {
  'Balanced':           [25, 20, 15, 10, 30],
  'Fitness Focus':      [35, 15, 15, 10, 25],
  'Intellectual Focus': [20, 15, 15, 10, 40],
}

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const [wakeUpGoal, setWakeUpGoal]       = useState('07:00')
  const [focusHoursGoal, setFocusHoursGoal] = useState('4')
  const [weeklyKmGoal, setWeeklyKmGoal]   = useState('20')
  const [pesos, setPesos]                 = useState<number[]>([25, 20, 15, 10, 30])
  const [saving, setSaving]               = useState(false)
  const [loaded, setLoaded]               = useState(false)
  const [error, setError]                 = useState<string | null>(null)

  useEffect(() => {
    getConfig().then((cfg) => {
      setWakeUpGoal(cfg.meta_hora_madrugar || '07:00')
      setFocusHoursGoal(cfg.meta_horas_intelectual || '4')
      setWeeklyKmGoal(cfg.meta_km_semanal || '20')
      const defaults: Record<string, number> = { gym_running: 25, comer_bien: 20, madrugar: 15, rutina: 10, intelectual: 30 }
      setPesos(CATEGORIAS_CONFIG.map((c) => Number(cfg[c.key] ?? defaults[c.id] ?? 20)))
      setLoaded(true)
    })
  }, [])

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    },
    [onClose]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [handleKey])

  const totalPesos = pesos.reduce((s, p) => s + p, 0)

  const applyPreset = (nombre: string) => {
    const valores = PRESETS[nombre]
    if (valores) setPesos(valores)
  }

  const handlePesoChange = (idx: number, val: string) => {
    const nuevo = [...pesos]
    nuevo[idx] = Number(val) || 0
    setPesos(nuevo)
  }

  const handleSave = async () => {
    if (totalPesos !== 100) {
      setError(`Weights must sum to 100 (current: ${totalPesos})`)
      return
    }
    setError(null)
    setSaving(true)
    try {
      const payload = [
        { key: 'meta_hora_madrugar',    value: wakeUpGoal },
        { key: 'meta_horas_intelectual', value: focusHoursGoal },
        { key: 'meta_km_semanal',       value: weeklyKmGoal },
        ...CATEGORIAS_CONFIG.map((c, i) => ({ key: c.key, value: String(pesos[i]) })),
      ]
      await putConfig(payload)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="settings-page">
      <div className="settings-container">

        {/* Header */}
        <div className="settings-header">
          <h1>⚙️ Settings</h1>
          <button
            className="btn-ghost"
            onClick={onClose}
            type="button"
            style={{ flex: 'none', padding: '8px 14px', fontSize: '18px', lineHeight: 1 }}
          >
            ✕
          </button>
        </div>

        {!loaded ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Loading...</p>
        ) : (
          <>
            {/* Section 1: Goals */}
            <div className="settings-section">
              <h3>Goals</h3>

              <div className="settings-row">
                <label>⏰ Wake up time goal</label>
                <input
                  type="time"
                  value={wakeUpGoal}
                  onChange={(e) => setWakeUpGoal(e.target.value)}
                />
              </div>

              <div className="settings-row">
                <label>🧠 Daily focus hours goal</label>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={focusHoursGoal}
                  onChange={(e) => setFocusHoursGoal(e.target.value)}
                />
              </div>

              <div className="settings-row">
                <label>🏃 Weekly running km goal</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={weeklyKmGoal}
                  onChange={(e) => setWeeklyKmGoal(e.target.value)}
                />
              </div>
            </div>

            {/* Section 2: Category Weights */}
            <div className="settings-section">
              <h3>Category Weights</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Adjust how much each category contributes to your daily score. Total must equal 100.
              </p>

              {/* Preset buttons */}
              <div className="preset-buttons">
                {Object.keys(PRESETS).map((nombre) => (
                  <button
                    key={nombre}
                    className="preset-btn"
                    type="button"
                    onClick={() => applyPreset(nombre)}
                  >
                    {nombre}
                  </button>
                ))}
              </div>

              {CATEGORIAS_CONFIG.map((cat, idx) => (
                <div className="settings-row" key={cat.id}>
                  <label>
                    {cat.emoji} {cat.nombre}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={pesos[idx]}
                    onChange={(e) => handlePesoChange(idx, e.target.value)}
                  />
                </div>
              ))}

              <div className="weight-total">
                <span style={{ color: 'var(--text-secondary)', fontWeight: 400, fontSize: '13px' }}>
                  Total
                </span>
                <span style={{ color: totalPesos === 100 ? '#4caf50' : '#f44336', fontSize: '16px' }}>
                  {totalPesos}
                </span>
              </div>
            </div>

            {/* Section 3: Routine Items (read-only) */}
            <div className="settings-section">
              <h3>Routine Items</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Daily checklist items tracked under the Routine category.
              </p>
              {RUTINA_ITEMS.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    borderBottom: '1px solid #1a1a1a',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {item}
                </div>
              ))}
            </div>

            {/* Error message */}
            {error && (
              <p style={{ color: '#f44336', fontSize: '13px', marginBottom: '12px' }}>
                {error}
              </p>
            )}

            {/* Save button */}
            <button
              className="btn-fire"
              onClick={handleSave}
              type="button"
              disabled={saving}
              style={{ opacity: saving ? 0.6 : 1, width: '100%', marginBottom: '40px' }}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

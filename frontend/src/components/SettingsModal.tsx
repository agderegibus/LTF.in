import { useState, useEffect, useCallback } from 'react'
import { getConfig, putConfig } from '../api'

interface SettingsModalProps {
  onClose: () => void
}

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const [wakeUpGoal, setWakeUpGoal] = useState('07:00')
  const [focusHoursGoal, setFocusHoursGoal] = useState('4')
  const [weeklyKmGoal, setWeeklyKmGoal] = useState('20')
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    getConfig().then((cfg) => {
      setWakeUpGoal(cfg.meta_hora_madrugar || '07:00')
      setFocusHoursGoal(cfg.meta_horas_intelectual || '4')
      setWeeklyKmGoal(cfg.meta_km_semanal || '20')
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

  const handleSave = async () => {
    setSaving(true)
    try {
      await putConfig([
        { key: 'meta_hora_madrugar', value: wakeUpGoal },
        { key: 'meta_horas_intelectual', value: focusHoursGoal },
        { key: 'meta_km_semanal', value: weeklyKmGoal },
      ])
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="emoji">&#9881;&#65039;</span>
          <h2>Settings</h2>
        </div>

        {!loaded ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Loading...</p>
        ) : (
          <div className="settings-grid">
            <div className="modal-field">
              <label>Wake Up Goal Time</label>
              <input
                className="modal-input"
                type="time"
                value={wakeUpGoal}
                onChange={(e) => setWakeUpGoal(e.target.value)}
              />
            </div>

            <div className="modal-field">
              <label>Daily Focus Hours Goal</label>
              <input
                className="modal-input"
                type="number"
                min="0"
                step="0.5"
                value={focusHoursGoal}
                onChange={(e) => setFocusHoursGoal(e.target.value)}
              />
            </div>

            <div className="modal-field">
              <label>Weekly Running KM Goal</label>
              <input
                className="modal-input"
                type="number"
                min="0"
                step="1"
                value={weeklyKmGoal}
                onChange={(e) => setWeeklyKmGoal(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn-ghost" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className="btn-fire"
            onClick={handleSave}
            type="button"
            disabled={saving}
            style={{ opacity: saving ? 0.6 : 1 }}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

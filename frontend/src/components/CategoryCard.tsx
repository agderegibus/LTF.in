import { useState } from 'react'
import type { EntryOut } from '../types'

interface CategoryCardProps {
  catId: string
  nombre: string
  emoji: string
  datoLabel: string
  score: number
  peso: number
  racha: number
  maxRacha: number
  entries: EntryOut[]
  config?: Record<string, any>
  onClick?: () => void
  animationIndex?: number
}

function getBarClass(pct: number): string {
  if (pct >= 70) return 'bar-hot'
  if (pct >= 35) return 'bar-warm'
  return 'bar-cold'
}

function formatEntryDetail(catId: string, entry: EntryOut): string {
  const d = entry.datos || {}
  switch (catId) {
    case 'gym_running':
      if (d.km) return `${d.km} km${d.tiempo_min ? ` en ${d.tiempo_min}'` : ''}${d.pace ? ` (${d.pace})` : ''}`
      if (d.tipo || d.tipo_actividad) return `${d.tipo || d.tipo_actividad}${d.minutos ? ` · ${d.minutos}'` : ''}`
      return entry.tipo || 'actividad'
    case 'comer_bien':
      return `${d.descripcion || entry.tipo || 'comida'} ${d.sana === false ? '🍔' : '🥗'}`
    case 'intelectual': {
      const hrs = d.horas || 0
      const mins = d.minutos || 0
      const totalMin = hrs * 60 + mins
      const subtype = d.subtipo || entry.tipo || ''
      const detail = d.tema || d.proyecto || ''
      const timeStr = totalMin >= 60 ? `${(totalMin / 60).toFixed(1)}h` : totalMin > 0 ? `${totalMin}min` : ''
      return `${subtype}${timeStr ? ` · ${timeStr}` : ''}${detail ? ` · ${detail}` : ''}`
    }
    case 'rutina': {
      const labels: Record<string, string> = {
        no_bedrotting: 'No bedrotting',
        hacer_cama: 'Made bed',
        orden: 'Tidy up',
        higiene: 'Hygiene',
        no_doomscroll: 'No doomscrolling',
      }
      const label = labels[entry.tipo] || entry.tipo
      return d.cumplido ? `✓ ${label}` : `✗ ${label}`
    }
    case 'madrugar':
      return `${d.hora || d.hora_despertar || '?'}`
    default:
      return entry.texto_original || entry.tipo || ''
  }
}

export default function CategoryCard({
  catId,
  nombre,
  emoji,
  datoLabel,
  score,
  peso,
  racha,
  maxRacha,
  entries,
  config,
  onClick,
  animationIndex = 0,
}: CategoryCardProps) {
  const [hovered, setHovered] = useState(false)

  const pct = peso > 0 ? Math.min(100, Math.round((score / peso) * 100)) : 0
  const barClass = getBarClass(pct)
  const activo = score > 0
  const isCompleted = score >= peso && peso > 0

  return (
    <div
      className={`card-enter ${isCompleted ? 'card-completed' : ''}`}
      style={{
        ...styles.card,
        animationDelay: `${animationIndex * 80}ms`,
        borderColor: hovered
          ? activo ? 'rgba(255, 107, 43, 0.3)' : '#2a2a2a'
          : activo ? 'rgba(255, 107, 43, 0.12)' : '#222222',
        background: hovered ? '#1f1f1f' : '#1a1a1a',
        boxShadow: hovered && activo ? '0 0 20px rgba(255, 107, 43, 0.15)' : 'none',
        transform: hovered ? 'translateY(-2px)' : 'translateY(0)',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
    >
      {/* Completed badge */}
      {isCompleted && (
        <span style={{
          position: 'absolute', top: 8, right: 8,
          fontSize: 12, color: '#ff8c42',
          background: 'rgba(255, 107, 43, 0.15)',
          borderRadius: '50%',
          width: 22, height: 22,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{'\u2713'}</span>
      )}
      {/* + icon on hover (only when not completed) */}
      {onClick && !isCompleted && (
        <span style={{
          position: 'absolute', top: 10, right: 10,
          fontSize: 14, color: 'var(--fire-mid)',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.2s ease',
          pointerEvents: 'none',
        }}>+</span>
      )}

      {/* Header */}
      <div style={styles.header}>
        <span className="label" style={{ color: activo ? '#888' : '#444' }}>{nombre}</span>
        <span style={styles.emoji}>{emoji}</span>
      </div>

      {/* Main value */}
      <div style={{ ...styles.valor, color: activo ? '#fff' : '#444' }}>
        {datoLabel}
      </div>
      {catId === 'madrugar' && config?.meta_hora_madrugar && (
        <div style={{ fontSize: 11, color: '#555', marginTop: -4 }}>
          Goal: {config.meta_hora_madrugar}
        </div>
      )}

      {/* Progress bar */}
      <div style={styles.barWrapper}>
        <div className="bar-track">
          <div className={`bar-fill ${barClass}`} style={{ width: `${pct}%` }} />
        </div>
        <span style={{ ...styles.pct, color: activo ? '#ff8c42' : '#333' }}>
          {score}/{peso}
        </span>
      </div>

      {/* Logged entries */}
      {entries.length > 0 && (
        <div style={styles.entriesLog}>
          {entries.slice(0, 4).map((e, i) => (
            <div key={e.id || i} style={styles.entryLine}>
              {formatEntryDetail(catId, e)}
            </div>
          ))}
          {entries.length > 4 && (
            <div style={{ ...styles.entryLine, color: '#444' }}>+{entries.length - 4} more</div>
          )}
        </div>
      )}

      {/* Streak */}
      <div style={styles.footer}>
        {racha > 0 ? (
          <span style={styles.racha}>
            🔥 {racha}d
            {maxRacha > racha && <span style={styles.maxRacha}> / {maxRacha}</span>}
          </span>
        ) : (
          <span style={styles.sinRacha}>no streak</span>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#1a1a1a',
    border: '1px solid #222',
    borderRadius: 12,
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    userSelect: 'none' as const,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emoji: { fontSize: 18, lineHeight: 1 },
  valor: {
    fontSize: 24, fontWeight: 300, letterSpacing: '-0.01em',
    lineHeight: 1.1, minHeight: 28,
    transition: 'color 0.3s ease',
  },
  barWrapper: { display: 'flex', alignItems: 'center', gap: 8 },
  pct: {
    fontSize: 10, fontWeight: 600, letterSpacing: '0.05em',
    flexShrink: 0, textAlign: 'right' as const,
    whiteSpace: 'nowrap' as const,
    transition: 'color 0.3s ease',
  },
  entriesLog: {
    display: 'flex', flexDirection: 'column', gap: 2,
    paddingTop: 4, borderTop: '1px solid #1f1f1f',
  },
  entryLine: {
    fontSize: 11, color: '#666', lineHeight: 1.4,
    overflow: 'hidden', textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  footer: { marginTop: 2 },
  racha: { fontSize: 11, color: '#ff8c42', fontWeight: 500 },
  maxRacha: { color: '#555', fontSize: 10 },
  sinRacha: { fontSize: 10, color: '#333', letterSpacing: '0.05em' },
}

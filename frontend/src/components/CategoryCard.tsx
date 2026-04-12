import { useState } from 'react'

interface CategoryCardProps {
  nombre: string
  emoji: string
  datoLabel: string
  score: number        // 0–100
  racha: number
  maxRacha: number
  onClick?: () => void
}

function getBarClass(score: number): string {
  if (score >= 70) return 'bar-hot'
  if (score >= 35) return 'bar-warm'
  return 'bar-cold'
}

function getScoreGlow(score: number): string {
  if (score >= 80) return '0 0 20px rgba(255, 107, 43, 0.2)'
  if (score >= 60) return '0 0 12px rgba(255, 107, 43, 0.1)'
  return 'none'
}

export default function CategoryCard({
  nombre,
  emoji,
  datoLabel,
  score,
  racha,
  maxRacha,
  onClick,
}: CategoryCardProps) {
  const [hovered, setHovered] = useState(false)

  const pct = Math.min(100, Math.max(0, score))
  const barClass = getBarClass(score)
  const activo = score > 0

  return (
    <div
      style={{
        ...styles.card,
        borderColor: hovered
          ? activo ? 'rgba(255, 107, 43, 0.3)' : '#2a2a2a'
          : activo ? 'rgba(255, 107, 43, 0.12)' : '#222222',
        background: hovered ? '#1f1f1f' : '#1a1a1a',
        boxShadow: hovered ? getScoreGlow(score) : 'none',
        transform: hovered ? 'translateY(-2px)' : 'translateY(0)',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
    >
      {/* Ícono "+" en hover */}
      {onClick && (
        <span
          style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            fontSize: '14px',
            color: 'var(--fire-mid)',
            opacity: hovered ? 1 : 0,
            transition: 'opacity 0.2s ease',
            lineHeight: 1,
            pointerEvents: 'none',
          }}
        >
          +
        </span>
      )}

      {/* Header */}
      <div style={styles.header}>
        <span className="label" style={{ color: activo ? '#888888' : '#444444' }}>
          {nombre}
        </span>
        <span style={styles.emoji}>{emoji}</span>
      </div>

      {/* Valor principal */}
      <div style={{
        ...styles.valor,
        color: activo ? '#ffffff' : '#444444',
      }}>
        {datoLabel}
      </div>

      {/* Barra de progreso */}
      <div style={styles.barWrapper}>
        <div className="bar-track">
          <div
            className={`bar-fill ${barClass}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span style={{
          ...styles.pct,
          color: activo ? '#ff8c42' : '#333333',
        }}>
          {activo ? `${Math.round(score)}` : '0'}
        </span>
      </div>

      {/* Racha */}
      <div style={styles.footer}>
        {racha > 0 ? (
          <span style={styles.racha}>
            🔥 {racha}d
            {maxRacha > racha && (
              <span style={styles.maxRacha}> / {maxRacha}</span>
            )}
          </span>
        ) : (
          <span style={styles.sinRacha}>sin racha</span>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#1a1a1a',
    border: '1px solid #222222',
    borderRadius: '12px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    userSelect: 'none' as const,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emoji: {
    fontSize: '18px',
    lineHeight: 1,
  },
  valor: {
    fontSize: '24px',
    fontWeight: 300,
    letterSpacing: '-0.01em',
    lineHeight: 1.1,
    minHeight: '28px',
    color: '#ffffff',
    transition: 'color 0.3s ease',
  },
  barWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  pct: {
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.05em',
    flexShrink: 0,
    width: '20px',
    textAlign: 'right' as const,
    transition: 'color 0.3s ease',
  },
  footer: {
    marginTop: '2px',
  },
  racha: {
    fontSize: '11px',
    color: '#ff8c42',
    fontWeight: 500,
  },
  maxRacha: {
    color: '#555555',
    fontSize: '10px',
  },
  sinRacha: {
    fontSize: '10px',
    color: '#333333',
    letterSpacing: '0.05em',
  },
}

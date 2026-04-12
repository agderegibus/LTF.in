import type { StatsToday, StatsWeek } from '../types'

interface ScoreBannerProps {
  stats: StatsToday
  week: StatsWeek
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#ffb347'
  if (score >= 60) return '#ff8c42'
  if (score >= 40) return '#ff6b2b'
  return '#555555'
}

function getLevelEmoji(nivel: string): string {
  const mapa: Record<string, string> = {
    'Leyenda': '👑',
    'Elite': '⚡',
    'Avanzado': '🔥',
    'Medio': '📈',
    'Básico': '🌱',
    'Inactivo': '😴',
  }
  return mapa[nivel] ?? '📊'
}

export default function ScoreBanner({ stats, week }: ScoreBannerProps) {
  const score = Math.round(stats.score_total)
  const scoreColor = getScoreColor(score)

  // Racha global = max streak de cualquier categoría
  const rachaGlobal = Object.values(stats.streaks).reduce(
    (max, s) => Math.max(max, s.actual),
    0
  )

  // Hábitos completados hoy (categorías con score > 0)
  const habitosCompletados = Object.values(stats.scores_por_categoria).filter(
    (s) => s > 0
  ).length
  const totalHabitos = Object.keys(stats.scores_por_categoria).length

  const nivel = week.nivel
  const nivelEmoji = getLevelEmoji(nivel)

  return (
    <div style={styles.banner}>
      {/* Fondo decorativo */}
      <div style={styles.bgGlow} />

      <div style={styles.inner}>
        {/* Score principal */}
        <div style={styles.scoreBlock}>
          <span style={{ ...styles.scoreNum, color: scoreColor }}>
            {score}
          </span>
          <span style={styles.scoreDenom}>/100</span>
          <div style={styles.scoreLabel} className="label">
            score hoy
          </div>
        </div>

        {/* Divisor */}
        <div style={styles.divider} />

        {/* Stats laterales */}
        <div style={styles.statsRow}>
          <StatBox
            label="racha"
            value={rachaGlobal > 0 ? `${rachaGlobal}d` : '—'}
            icon="🔥"
            highlight={rachaGlobal >= 3}
          />
          <StatBox
            label="hábitos"
            value={`${habitosCompletados}/${totalHabitos}`}
            icon="✓"
            highlight={habitosCompletados >= totalHabitos * 0.75}
          />
          <StatBox
            label="nivel"
            value={nivel}
            icon={nivelEmoji}
            highlight={score >= 60}
          />
        </div>
      </div>

      {/* Barra de progreso del score */}
      <div style={styles.progressTrack}>
        <div
          style={{
            ...styles.progressFill,
            width: `${score}%`,
            background: score >= 60
              ? 'linear-gradient(90deg, #ff6b2b 0%, #ff8c42 50%, #ffb347 100%)'
              : score >= 30
              ? 'linear-gradient(90deg, #ff6b2b, #ff8c42)'
              : '#333333',
            boxShadow: score >= 60 ? '0 0 10px rgba(255, 107, 43, 0.4)' : 'none',
          }}
        />
      </div>
    </div>
  )
}

function StatBox({
  label,
  value,
  icon,
  highlight,
}: {
  label: string
  value: string
  icon: string
  highlight: boolean
}) {
  return (
    <div style={statStyles.box}>
      <div style={statStyles.icon}>{icon}</div>
      <div
        style={{
          ...statStyles.value,
          color: highlight ? '#ff8c42' : '#cccccc',
        }}
      >
        {value}
      </div>
      <div className="label" style={statStyles.label}>
        {label}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  banner: {
    position: 'relative',
    background: '#1a1a1a',
    border: '1px solid #222222',
    borderRadius: '16px',
    padding: '28px 32px 0',
    marginBottom: '24px',
    overflow: 'hidden',
  },
  bgGlow: {
    position: 'absolute',
    top: '-40px',
    right: '-40px',
    width: '200px',
    height: '200px',
    background: 'radial-gradient(circle, rgba(255,107,43,0.06) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  inner: {
    display: 'flex',
    alignItems: 'center',
    gap: '32px',
    paddingBottom: '24px',
  },
  scoreBlock: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '4px',
    flexWrap: 'wrap' as const,
    position: 'relative',
  },
  scoreNum: {
    fontSize: '72px',
    fontWeight: 200,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    transition: 'color 0.5s ease',
  },
  scoreDenom: {
    fontSize: '28px',
    fontWeight: 300,
    color: '#ff8c42',
    alignSelf: 'flex-start',
    paddingTop: '12px',
  },
  scoreLabel: {
    position: 'absolute',
    bottom: '-18px',
    left: '2px',
    width: '100%',
  },
  divider: {
    width: '1px',
    height: '60px',
    background: '#222222',
    flexShrink: 0,
  },
  statsRow: {
    display: 'flex',
    gap: '32px',
    flex: 1,
  },
  progressTrack: {
    height: '3px',
    background: '#222222',
    marginLeft: '-32px',
    marginRight: '-32px',
    marginTop: '0',
  },
  progressFill: {
    height: '100%',
    borderRadius: '0 99px 99px 0',
    transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
  },
}

const statStyles: Record<string, React.CSSProperties> = {
  box: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  icon: {
    fontSize: '16px',
    marginBottom: '2px',
  },
  value: {
    fontSize: '20px',
    fontWeight: 300,
    lineHeight: 1.2,
  },
  label: {
    marginTop: '2px',
  },
}

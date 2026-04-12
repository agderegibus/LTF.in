import { useState, useEffect } from 'react'
import type { StatsToday, StatsWeek } from '../types'

interface ScoreBannerProps {
  stats: StatsToday
  week: StatsWeek
  yesterdayScore?: number
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#ffb347'
  if (score >= 60) return '#ff8c42'
  if (score >= 40) return '#ff6b2b'
  return '#555555'
}

function getLevelEmoji(nivel: string): string {
  const mapa: Record<string, string> = {
    'S': '\u{1f451}',
    'A': '\u26a1',
    'B': '\u{1f525}',
    'C': '\u{1f4c8}',
    'D': '\u{1f331}',
  }
  return mapa[nivel] ?? '\u{1f4ca}'
}

export default function ScoreBanner({ stats, week, yesterdayScore }: ScoreBannerProps) {
  const score = Math.round(stats.score_total)
  const scoreColor = getScoreColor(score)

  // Count-up animation
  const [displayScore, setDisplayScore] = useState(0)
  useEffect(() => {
    const target = score
    const duration = 1500
    const startTime = Date.now()
    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic
      setDisplayScore(Math.round(eased * target))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [score])

  // Streak global
  const rachaGlobal = Object.values(stats.streaks).reduce(
    (max, s) => Math.max(max, s.actual), 0
  )

  // Habits done
  const habitosCompletados = Object.values(stats.scores_por_categoria).filter(s => s > 0).length
  const totalHabitos = Object.keys(stats.scores_por_categoria).length

  const nivel = week.nivel
  const nivelEmoji = getLevelEmoji(nivel)

  // SVG ring params
  const size = 140
  const stroke = 6
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const pct = Math.min(score, 100) / 100
  const offset = circumference * (1 - pct)
  const isPerfect = score >= 100

  // Delta vs yesterday
  const delta = yesterdayScore !== undefined ? score - yesterdayScore : null

  return (
    <div style={styles.banner}>
      <div style={styles.bgGlow} />

      <div className="score-ring-container">
        {/* SVG Ring */}
        <div className={`score-ring ${isPerfect ? 'perfect' : ''}`}>
          <svg width={size} height={size}>
            <defs>
              <linearGradient id="fireGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ff6b2b" />
                <stop offset="100%" stopColor="#ffb347" />
              </linearGradient>
            </defs>
            {/* Background ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#222"
              strokeWidth={stroke}
            />
            {/* Progress ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#fireGrad)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)' }}
            />
          </svg>
          <div className="score-ring-value">
            <span className="number" style={{ color: scoreColor }}>
              {displayScore}
            </span>
            <span className="of-100">/100</span>
          </div>
        </div>

        {/* Stats to the right */}
        <div style={styles.statsColumn}>
          {delta !== null && (
            <div style={{
              fontSize: 13,
              color: delta >= 0 ? '#ff8c42' : '#555',
              marginBottom: 8,
              fontWeight: 500,
            }}>
              {delta > 0 ? `\u2191${delta}` : delta < 0 ? `\u2193${Math.abs(delta)}` : '='} vs yesterday
            </div>
          )}

          <div style={styles.statsRow}>
            <StatBox
              label="streak"
              value={rachaGlobal > 0 ? `${rachaGlobal}d` : '\u2014'}
              icon="\u{1f525}"
              highlight={rachaGlobal >= 3}
            />
            <StatBox
              label="habits"
              value={`${habitosCompletados}/${totalHabitos}`}
              icon="\u2713"
              highlight={habitosCompletados >= totalHabitos * 0.75}
            />
            <StatBox
              label="level"
              value={nivel}
              icon={nivelEmoji}
              highlight={score >= 60}
            />
          </div>
        </div>
      </div>

      {/* Progress bar */}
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
      <div style={{ ...statStyles.value, color: highlight ? '#ff8c42' : '#cccccc' }}>
        {value}
      </div>
      <div className="label" style={statStyles.label}>{label}</div>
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
  statsColumn: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
  },
  statsRow: {
    display: 'flex',
    gap: '32px',
  },
  progressTrack: {
    height: '3px',
    background: '#222222',
    marginLeft: '-32px',
    marginRight: '-32px',
    marginTop: '24px',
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

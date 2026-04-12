import { useEffect, useState, useRef } from 'react'
import { getStatsDashboard } from '../api'

interface DashboardData {
  current_streak: number
  best_day_score: number
  perfect_days_30d: number
  days_above_70_30d: number
  total_logged_days_30d: number
  week: { scores: number[]; avg: number; days_logged: number }
  month: { scores: number[]; avg: number; days_logged: number; days_in_month: number }
  last_7_days: number[]
  trend_7d: number
  last_30_scores: Record<string, number>
  consistency_30d: number
}

// ── Color helpers ────────────────────────────────────────────────────────────

function barColor(score: number): string {
  if (score <= 0) return '#2a2a2a'
  if (score < 50) return '#444444'
  if (score < 80) return '#ff6b2b'
  return 'url(#fireGrad)'
}

function barColorSolid(score: number): string {
  if (score <= 0) return '#2a2a2a'
  if (score < 50) return '#444444'
  if (score < 80) return '#ff6b2b'
  return '#ffb347'
}

// ── Section A: Key Metrics ────────────────────────────────────────────────────

function MetricCard({
  icon, value, label, fire
}: { icon: string; value: string; label: string; fire?: boolean }) {
  return (
    <div className="stat-metric-card">
      <div className="metric-icon">{icon}</div>
      <div className={`big-number${fire ? ' fire' : ''}`}>{value}</div>
      <div className="metric-label">{label}</div>
    </div>
  )
}

// ── Section B: Weekly Spark Chart ────────────────────────────────────────────

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function WeeklyChart({ scores, avg }: { scores: number[]; avg: number }) {
  const [animated, setAnimated] = useState(false)
  const [hovered, setHovered] = useState<number | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 80)
    return () => clearTimeout(t)
  }, [])

  // Today's day of week (0=Mon ... 6=Sun)
  const todayDow = (new Date().getDay() + 6) % 7

  // Pad scores to 7
  const bars = Array.from({ length: 7 }, (_, i) => scores[i] ?? 0)

  return (
    <div className="week-chart">
      <div className="week-chart-header">
        <span style={{ fontSize: '14px', fontWeight: 300, color: 'var(--text-primary)' }}>
          This Week
        </span>
        <span style={{
          fontSize: '11px',
          background: 'rgba(255,107,43,0.12)',
          border: '1px solid rgba(255,107,43,0.25)',
          borderRadius: '20px',
          padding: '2px 10px',
          color: 'var(--fire-mid)',
        }}>
          avg {avg}
        </span>
      </div>

      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="fireGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ff6b2b" />
            <stop offset="100%" stopColor="#ffb347" />
          </linearGradient>
        </defs>
      </svg>

      <div className="week-bars">
        {bars.map((score, i) => {
          const height = animated ? Math.max(score, 4) : 4
          const isToday = i === todayDow
          const isHovered = hovered === i
          return (
            <div
              key={i}
              className="week-bar-col"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              {isHovered && score > 0 && (
                <span style={{
                  fontSize: '11px',
                  color: 'var(--text-primary)',
                  fontWeight: 500,
                  marginBottom: '2px',
                }}>
                  {score}
                </span>
              )}
              <div
                className="week-bar"
                style={{
                  height: `${height}%`,
                  background: score >= 80
                    ? 'linear-gradient(180deg, #ffb347 0%, #ff6b2b 100%)'
                    : barColorSolid(score),
                  boxShadow: isToday
                    ? '0 0 10px rgba(255,107,43,0.4)'
                    : score >= 80
                    ? '0 0 6px rgba(255,107,43,0.25)'
                    : 'none',
                  border: isToday ? '1px solid rgba(255,140,66,0.5)' : 'none',
                  transition: 'height 0.8s cubic-bezier(0.4,0,0.2,1)',
                }}
              />
              <span className="week-bar-label">{DAY_LABELS[i]}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Section C: Monthly Progress ───────────────────────────────────────────────

function MonthlyProgress({
  scores, avg, daysLogged, daysInMonth, trend
}: {
  scores: number[]
  avg: number
  daysLogged: number
  daysInMonth: number
  trend: number
}) {
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 150)
    return () => clearTimeout(t)
  }, [])

  const daysLeft = daysInMonth - daysLogged
  const progressPct = daysInMonth > 0 ? (daysLogged / daysInMonth) * 100 : 0

  // Month name
  const now = new Date()
  const monthName = now.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  // Pad to daysInMonth
  const bars = Array.from({ length: daysInMonth }, (_, i) => scores[i] ?? 0)

  return (
    <div className="month-progress">
      <div className="week-chart-header" style={{ marginBottom: '16px' }}>
        <span style={{ fontSize: '14px', fontWeight: 300, color: 'var(--text-primary)' }}>
          {monthName}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            fontSize: '11px',
            background: 'rgba(255,107,43,0.12)',
            border: '1px solid rgba(255,107,43,0.25)',
            borderRadius: '20px',
            padding: '2px 10px',
            color: 'var(--fire-mid)',
          }}>
            avg {avg}
          </span>
          {trend !== 0 && (
            <span style={{
              fontSize: '11px',
              color: trend > 0 ? '#4ade80' : '#f87171',
              fontWeight: 500,
            }}>
              {trend > 0 ? '↑' : '↓'}{Math.abs(trend)}
            </span>
          )}
        </div>
      </div>

      {/* Mini bars for each day */}
      <div className="month-bars" style={{ marginBottom: '16px' }}>
        {bars.map((score, i) => {
          const height = animated ? Math.max(score, 4) : 4
          return (
            <div
              key={i}
              className="month-bar"
              title={`Day ${i + 1}: ${score > 0 ? score : 'no data'}`}
              style={{
                height: `${height}%`,
                background: score >= 80
                  ? 'linear-gradient(180deg, #ffb347 0%, #ff6b2b 100%)'
                  : barColorSolid(score),
                transition: `height ${0.4 + i * 0.01}s ease`,
              }}
            />
          )
        })}
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: '8px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '6px',
        }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Days logged
          </span>
          <span style={{ fontSize: '11px', color: 'var(--fire-mid)', fontWeight: 500 }}>
            {daysLogged}/{daysInMonth}
          </span>
        </div>
        <div className="bar-track" style={{ height: '6px' }}>
          <div
            className="bar-fill"
            style={{
              width: `${animated ? progressPct : 0}%`,
              background: 'linear-gradient(90deg, #ff6b2b 0%, #ffb347 100%)',
              boxShadow: '0 0 8px rgba(255,107,43,0.4)',
              transition: 'width 1s cubic-bezier(0.4,0,0.2,1)',
            }}
          />
        </div>
      </div>

      {daysLeft > 0 ? (
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
          Keep going! <span style={{ color: 'var(--fire-mid)' }}>{daysLeft} days left</span> to dominate this month.
        </p>
      ) : (
        <p style={{ fontSize: '11px', color: '#4ade80', marginTop: '8px' }}>
          Month complete — full domination achieved.
        </p>
      )}
    </div>
  )
}

// ── Section D: Achievements ───────────────────────────────────────────────────

interface Achievement {
  id: string
  icon: string
  name: string
  desc: string
  unlocked: boolean
  progress?: string
}

function buildAchievements(data: DashboardData): Achievement[] {
  const streak = data.current_streak
  const consistency = data.consistency_30d
  const perfectDays = data.perfect_days_30d
  const bestDay = data.best_day_score

  return [
    {
      id: 'first_week',
      icon: '🔥',
      name: 'First Week',
      desc: '7 day streak',
      unlocked: streak >= 7,
      progress: streak < 7 ? `${streak}/7 days` : undefined,
    },
    {
      id: 'two_weeks',
      icon: '💪',
      name: 'Two Weeks',
      desc: '14 day streak',
      unlocked: streak >= 14,
      progress: streak < 14 ? `${streak}/14 days` : undefined,
    },
    {
      id: 'monthly_beast',
      icon: '🏆',
      name: 'Monthly Beast',
      desc: '30 day streak',
      unlocked: streak >= 30,
      progress: streak < 30 ? `${streak}/30 days` : undefined,
    },
    {
      id: 'perfect_day',
      icon: '⭐',
      name: 'Perfect Day',
      desc: 'Score 100 in a day',
      unlocked: bestDay >= 100,
      progress: bestDay < 100 ? `Best: ${bestDay}/100` : undefined,
    },
    {
      id: 'consistency_king',
      icon: '📈',
      name: 'Consistency King',
      desc: '80%+ consistency / 30d',
      unlocked: consistency >= 80,
      progress: consistency < 80 ? `${consistency}%/80%` : undefined,
    },
    {
      id: 'perfect_week',
      icon: '💎',
      name: 'Perfect Week',
      desc: '7 × 100-score days',
      unlocked: perfectDays >= 7,
      progress: perfectDays < 7 ? `${perfectDays}/7 days` : undefined,
    },
    {
      id: 'early_bird',
      icon: '🌅',
      name: 'Early Bird',
      desc: '14 days waking on time',
      unlocked: false,
      progress: 'Track wake-ups',
    },
    {
      id: 'deep_worker',
      icon: '🧠',
      name: 'Deep Worker',
      desc: '20h focused in a month',
      unlocked: false,
      progress: 'Track focus',
    },
    {
      id: 'clean_eater',
      icon: '🥗',
      name: 'Clean Eater',
      desc: '14 days all meals healthy',
      unlocked: false,
      progress: 'Track meals',
    },
  ]
}

function AchievementCard({ ach }: { ach: Achievement }) {
  return (
    <div className={`achievement-card ${ach.unlocked ? 'unlocked' : 'locked'}`}>
      <div className="ach-icon" style={{ filter: ach.unlocked ? 'none' : 'grayscale(1)' }}>
        {ach.unlocked ? ach.icon : '🔒'}
      </div>
      <div className="ach-name">{ach.name}</div>
      <div className="ach-desc">{ach.desc}</div>
      {!ach.unlocked && ach.progress && (
        <div className="ach-progress">{ach.progress}</div>
      )}
      {ach.unlocked && (
        <div className="ach-progress" style={{ color: '#4ade80' }}>Unlocked ✓</div>
      )}
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function StatsDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fetchedRef = useRef(false)

  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true

    getStatsDashboard()
      .then(setData)
      .catch((e) => setError(e.message ?? 'Failed to load stats'))
  }, [])

  if (error) {
    return (
      <div className="stats-dashboard">
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>
          Stats unavailable — {error}
        </p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="stats-dashboard">
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '24px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Loading stats...
        </p>
      </div>
    )
  }

  const achievements = buildAchievements(data)

  // Determine fire for streak card (> 7 = fire color)
  const streakFire = data.current_streak > 7

  return (
    <div className="stats-dashboard">
      <h2>
        <span>🔥</span>
        Stats
      </h2>

      {/* Section A: Key Metrics */}
      <div className="stats-metrics">
        <MetricCard
          icon="🔥"
          value={`${data.current_streak} ${data.current_streak === 1 ? 'day' : 'days'}`}
          label="Current Streak"
          fire={streakFire}
        />
        <MetricCard
          icon="⭐"
          value={`${data.best_day_score}/100`}
          label="Best Day"
          fire={data.best_day_score >= 90}
        />
        <MetricCard
          icon="💎"
          value={`${data.perfect_days_30d}`}
          label="Perfect Days (30d)"
          fire={data.perfect_days_30d >= 5}
        />
        <MetricCard
          icon="📈"
          value={`${data.consistency_30d}%`}
          label="Consistency"
          fire={data.consistency_30d >= 80}
        />
      </div>

      {/* Section B: Weekly Spark Chart */}
      <WeeklyChart
        scores={data.week.scores}
        avg={data.week.avg}
      />

      {/* Section C: Monthly Progress */}
      <MonthlyProgress
        scores={data.month.scores}
        avg={data.month.avg}
        daysLogged={data.month.days_logged}
        daysInMonth={data.month.days_in_month}
        trend={data.trend_7d}
      />

      {/* Section D: Achievements */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: '20px',
        marginBottom: 'var(--gap-md)',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}>
          <span style={{ fontSize: '14px', fontWeight: 300, color: 'var(--text-primary)' }}>
            Achievements
          </span>
          <span style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
          }}>
            {achievements.filter(a => a.unlocked).length}/{achievements.length} unlocked
          </span>
        </div>
        <div className="achievements-grid">
          {achievements.map((ach) => (
            <AchievementCard key={ach.id} ach={ach} />
          ))}
        </div>
      </div>
    </div>
  )
}

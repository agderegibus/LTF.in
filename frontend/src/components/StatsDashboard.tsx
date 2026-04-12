import { useEffect, useState, useRef } from 'react'
import { getStatsDashboard, getStatsToday } from '../api'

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

function barColorSolid(score: number): string {
  if (score <= 0) return '#2a2a2a'
  if (score < 50) return '#444444'
  if (score < 80) return '#ff6b2b'
  return '#ffb347'
}

// ── Section A: Key Metrics ──────────────────────────────────────────────────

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
  const today = new Date().getDay()
  const todayIdx = today === 0 ? 6 : today - 1

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 100)
    return () => clearTimeout(t)
  }, [])

  const padded = [...scores]
  while (padded.length < 7) padded.push(0)

  return (
    <div className="week-chart">
      <div className="week-chart-header">
        <span style={{ fontSize: '14px', fontWeight: 300 }}>This Week</span>
        <span style={{
          fontSize: '11px', background: 'rgba(255,107,43,0.12)',
          border: '1px solid rgba(255,107,43,0.25)', borderRadius: '20px',
          padding: '2px 10px', color: 'var(--fire-mid)',
        }}>avg {avg}</span>
      </div>
      <div className="week-bars">
        {padded.map((score, i) => {
          const height = animated ? Math.max(score, 4) : 4
          const isToday = i === todayIdx
          const isHovered = hovered === i
          return (
            <div key={i} className="week-bar-col"
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
              {isHovered && score > 0 && (
                <span style={{ fontSize: '11px', color: '#fff', fontWeight: 500, marginBottom: '2px' }}>{score}</span>
              )}
              <div className="week-bar" style={{
                height: `${height}%`,
                background: score >= 80 ? 'linear-gradient(180deg, #ffb347 0%, #ff6b2b 100%)' : barColorSolid(score),
                boxShadow: isToday ? '0 0 10px rgba(255,107,43,0.4)' : score >= 80 ? '0 0 6px rgba(255,107,43,0.25)' : 'none',
                border: isToday ? '1px solid rgba(255,140,66,0.5)' : 'none',
              }} />
              <span className="week-bar-label">{DAY_LABELS[i]}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Section C: Monthly Progress ─────────────────────────────────────────────

function MonthlyProgress({ scores, avg, daysLogged, daysInMonth, trend }: {
  scores: number[]; avg: number; daysLogged: number; daysInMonth: number; trend: number
}) {
  const [animated, setAnimated] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 150); return () => clearTimeout(t) }, [])

  const daysLeft = daysInMonth - daysLogged
  const progressPct = daysInMonth > 0 ? (daysLogged / daysInMonth) * 100 : 0
  const monthName = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })
  const bars = Array.from({ length: daysInMonth }, (_, i) => scores[i] ?? 0)

  return (
    <div className="month-progress">
      <div className="week-chart-header" style={{ marginBottom: '16px' }}>
        <span style={{ fontSize: '14px', fontWeight: 300 }}>{monthName}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', background: 'rgba(255,107,43,0.12)', border: '1px solid rgba(255,107,43,0.25)', borderRadius: '20px', padding: '2px 10px', color: 'var(--fire-mid)' }}>avg {avg}</span>
          {trend !== 0 && (
            <span style={{ fontSize: '11px', color: trend > 0 ? '#4ade80' : '#f87171', fontWeight: 500 }}>
              {trend > 0 ? '↑' : '↓'}{Math.abs(trend)}
            </span>
          )}
        </div>
      </div>
      <div className="month-bars" style={{ marginBottom: '16px' }}>
        {bars.map((score, i) => (
          <div key={i} className="month-bar" title={`Day ${i + 1}: ${score > 0 ? score : '—'}`} style={{
            height: `${animated ? Math.max(score, 4) : 4}%`,
            background: score >= 80 ? 'linear-gradient(180deg, #ffb347 0%, #ff6b2b 100%)' : barColorSolid(score),
            transition: `height ${0.4 + i * 0.01}s ease`,
          }} />
        ))}
      </div>
      <div style={{ marginBottom: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Days logged</span>
          <span style={{ fontSize: '11px', color: 'var(--fire-mid)', fontWeight: 500 }}>{daysLogged}/{daysInMonth}</span>
        </div>
        <div className="bar-track" style={{ height: '6px' }}>
          <div className="bar-fill" style={{
            width: `${animated ? progressPct : 0}%`,
            background: 'linear-gradient(90deg, #ff6b2b 0%, #ffb347 100%)',
            boxShadow: '0 0 8px rgba(255,107,43,0.4)',
            transition: 'width 1s cubic-bezier(0.4,0,0.2,1)',
          }} />
        </div>
      </div>
      {daysLeft > 0 ? (
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
          <span style={{ color: 'var(--fire-mid)' }}>{daysLeft} days left.</span> Don't let up. Finish what you started.
        </p>
      ) : (
        <p style={{ fontSize: '11px', color: '#4ade80', marginTop: '8px' }}>Month complete. Full domination.</p>
      )}
    </div>
  )
}

// ── Section D: Streaks per category ─────────────────────────────────────────

const CAT_INFO: Record<string, { name: string; emoji: string }> = {
  gym_running: { name: 'Gym & Running', emoji: '🏋️' },
  comer_bien: { name: 'Eat Well', emoji: '🥗' },
  madrugar: { name: 'Wake Up Early', emoji: '⏰' },
  rutina: { name: 'Routine', emoji: '🛏️' },
  intelectual: { name: 'Focus / Deep Work', emoji: '🧠' },
}

function StreaksSection({ streaks }: { streaks: Record<string, { actual: number; max: number }> }) {
  const cats = Object.entries(CAT_INFO)

  return (
    <div className="month-progress">
      <div style={{ fontSize: '14px', fontWeight: 300, marginBottom: '16px' }}>Streaks</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {cats.map(([key, info]) => {
          const s = streaks[key] || { actual: 0, max: 0 }
          const pct = s.max > 0 ? Math.min((s.actual / Math.max(s.max, 7)) * 100, 100) : 0
          return (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '16px', width: '24px', textAlign: 'center' }}>{info.emoji}</span>
              <span style={{ fontSize: '12px', color: '#888', width: '120px', flexShrink: 0 }}>{info.name}</span>
              <div className="bar-track" style={{ flex: 1, height: '4px' }}>
                <div className="bar-fill" style={{
                  width: `${pct}%`,
                  background: s.actual >= 7 ? 'linear-gradient(90deg, #ff6b2b, #ffb347)' : s.actual > 0 ? '#ff6b2b' : '#333',
                  boxShadow: s.actual >= 7 ? '0 0 6px rgba(255,107,43,0.4)' : 'none',
                }} />
              </div>
              <span style={{
                fontSize: '13px', fontWeight: 600, width: '40px', textAlign: 'right',
                color: s.actual >= 7 ? '#ff8c42' : s.actual > 0 ? '#fff' : '#444',
              }}>
                {s.actual > 0 ? `${s.actual}d` : '—'}
              </span>
              {s.max > 0 && s.max > s.actual && (
                <span style={{ fontSize: '10px', color: '#444', width: '40px' }}>best {s.max}d</span>
              )}
              {s.actual > 0 && s.actual === s.max && s.max > 0 && (
                <span style={{ fontSize: '10px', color: '#ff8c42', width: '40px' }}>🔥 PR!</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Section E: Achievements (SAVAGE names) ──────────────────────────────────

interface Achievement {
  id: string; icon: string; name: string; desc: string; unlocked: boolean; progress?: string
}

function buildAchievements(data: DashboardData): Achievement[] {
  const streak = data.current_streak
  const consistency = data.consistency_30d
  const perfectDays = data.perfect_days_30d
  const bestDay = data.best_day_score

  return [
    {
      id: 'no_excuses', icon: '🔥', name: 'NO EXCUSES',
      desc: '7 day streak — a week of war', unlocked: streak >= 7,
      progress: streak < 7 ? `${streak}/7 days` : undefined,
    },
    {
      id: 'unbreakable', icon: '⛓️', name: 'UNBREAKABLE',
      desc: '14 days — they can\'t stop you', unlocked: streak >= 14,
      progress: streak < 14 ? `${streak}/14 days` : undefined,
    },
    {
      id: 'war_machine', icon: '🏴', name: 'WAR MACHINE',
      desc: '30 day streak — month of domination', unlocked: streak >= 30,
      progress: streak < 30 ? `${streak}/30 days` : undefined,
    },
    {
      id: 'flawless', icon: '💀', name: 'FLAWLESS',
      desc: 'Perfect 100/100 day — zero weakness', unlocked: bestDay >= 100,
      progress: bestDay < 100 ? `Best: ${bestDay}` : undefined,
    },
    {
      id: 'relentless', icon: '🐺', name: 'RELENTLESS',
      desc: '80%+ consistency for 30 days', unlocked: consistency >= 80,
      progress: consistency < 80 ? `${consistency}%` : undefined,
    },
    {
      id: 'god_week', icon: '👑', name: 'GOD WEEK',
      desc: '7 perfect days in a row', unlocked: perfectDays >= 7,
      progress: perfectDays < 7 ? `${perfectDays}/7` : undefined,
    },
    {
      id: 'stay_hard', icon: '🦍', name: 'STAY HARD',
      desc: '60 day streak — Goggins would be proud', unlocked: streak >= 60,
      progress: streak < 60 ? `${streak}/60 days` : undefined,
    },
    {
      id: 'one_percent', icon: '🔱', name: 'ONE PERCENT',
      desc: '90 days — you are the 1%', unlocked: streak >= 90,
      progress: streak < 90 ? `${streak}/90 days` : undefined,
    },
    {
      id: 'locked_in', icon: '🔒', name: 'LOCKED IN',
      desc: '365 days — a full year of discipline', unlocked: streak >= 365,
      progress: streak < 365 ? `${streak}/365 days` : undefined,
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
    </div>
  )
}

// ── Main Dashboard ──────────────────────────────────────────────────────────

interface Props {
  xModeEnabled?: boolean
  streaks?: Record<string, { actual: number; max: number }>
}

export default function StatsDashboard({ xModeEnabled, streaks }: Props) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [xStreak, setXStreak] = useState(0)

  useEffect(() => {
    getStatsDashboard().then(setData).catch(console.error)
    // Calculate X mode streak from entries
    if (xModeEnabled) {
      getStatsToday().then(stats => {
        const xEntries = stats.entries_hoy.filter((e: any) => e.categoria === 'x_mode')
        if (xEntries.length > 0) {
          setXStreak(xEntries[0]?.datos?.streak || 0)
        }
      }).catch(() => {})
    }
  }, [xModeEnabled])

  if (!data) return null

  const achievements = buildAchievements(data)

  return (
    <div className="stats-dashboard">
      <h2>📊 Stats & Achievements</h2>

      {/* Key metrics */}
      <div className="stats-metrics">
        <MetricCard icon="🔥" value={`${data.current_streak}d`} label="Current Streak" fire={data.current_streak >= 7} />
        <MetricCard icon="💀" value={`${data.best_day_score}`} label="Best Day" fire={data.best_day_score >= 100} />
        <MetricCard icon="⚡" value={`${data.perfect_days_30d}`} label="Perfect Days" fire={data.perfect_days_30d >= 3} />
        <MetricCard icon="🎯" value={`${data.consistency_30d}%`} label="Consistency" fire={data.consistency_30d >= 80} />
      </div>

      {/* Streaks per category */}
      {streaks && <StreaksSection streaks={streaks} />}

      {/* X Mode streak (discreet) */}
      {xModeEnabled && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: '10px', padding: '14px 20px', marginBottom: '16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '16px' }}>✖</span>
            <span style={{ fontSize: '12px', color: '#888' }}>X Mode</span>
          </div>
          <span style={{
            fontSize: '18px', fontWeight: 300,
            color: xStreak >= 7 ? '#ff8c42' : xStreak > 0 ? '#fff' : '#444',
          }}>
            {xStreak > 0 ? `${xStreak}d` : '—'}
          </span>
        </div>
      )}

      {/* Weekly chart */}
      <WeeklyChart scores={data.week.scores} avg={data.week.avg} />

      {/* Monthly progress */}
      <MonthlyProgress
        scores={data.month.scores}
        avg={data.month.avg}
        daysLogged={data.month.days_logged}
        daysInMonth={data.month.days_in_month}
        trend={data.trend_7d}
      />

      {/* Achievements */}
      <div style={{ marginTop: '16px' }}>
        <div style={{ fontSize: '14px', fontWeight: 300, marginBottom: '12px' }}>Achievements</div>
        <div className="achievements-grid">
          {achievements.map(ach => <AchievementCard key={ach.id} ach={ach} />)}
        </div>
      </div>
    </div>
  )
}

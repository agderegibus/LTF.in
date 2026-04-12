import { useEffect, useState } from 'react'
import { getStatsRange } from '../api'
import type { DiaWeek } from '../types'

interface WeekHeatmapProps {
  dias: DiaWeek[]
  promedio: number
  nivel: string
}

function scoreToHeatColor(score: number): string {
  if (score <= 0) return '#161616'
  if (score < 15) return '#2a1a12'
  if (score < 30) return '#3d2010'
  if (score < 45) return '#5a2a14'
  if (score < 60) return '#7a3818'
  if (score < 75) return '#a04820'
  if (score < 85) return '#cc5c24'
  if (score < 95) return '#e86a2a'
  return '#ff7a36'
}

function getDateRange(months: number): { from: string; to: string; startDate: Date } {
  const today = new Date()
  const to = today.toISOString().split('T')[0]
  const startDate = new Date(today)
  startDate.setMonth(startDate.getMonth() - months)
  // Align to Monday
  const dow = startDate.getDay()
  const diff = dow === 0 ? 6 : dow - 1
  startDate.setDate(startDate.getDate() - diff)
  const from = startDate.toISOString().split('T')[0]
  return { from, to, startDate }
}

function buildGrid(startDate: Date, endDate: Date) {
  // Build array of dates grouped into columns (weeks) with 7 rows (Mon=0..Sun=6)
  const weeks: (Date | null)[][] = []
  let current = new Date(startDate)

  while (current <= endDate) {
    const week: (Date | null)[] = []
    for (let d = 0; d < 7; d++) {
      if (current <= endDate) {
        const dow = current.getDay()
        const expectedDow = d === 6 ? 0 : d + 1 // Mon=1..Sun=0
        if (dow === expectedDow) {
          week.push(new Date(current))
          current.setDate(current.getDate() + 1)
        } else {
          week.push(null)
        }
      } else {
        week.push(null)
      }
    }
    weeks.push(week)
  }

  return weeks
}

function getMonthLabels(startDate: Date, endDate: Date): { label: string; col: number }[] {
  const labels: { label: string; col: number }[] = []
  let current = new Date(startDate)
  let col = 0
  let lastMonth = -1

  while (current <= endDate) {
    const month = current.getMonth()
    if (month !== lastMonth) {
      const name = current.toLocaleDateString('en-US', { month: 'short' })
      labels.push({ label: name, col })
      lastMonth = month
    }
    // advance to next Monday
    current.setDate(current.getDate() + 7)
    col++
  }

  return labels
}

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']

const CATEGORY_NAMES: Record<string, { label: string; emoji: string }> = {
  gym_running: { label: 'Gym', emoji: '🏋️' },
  comer_bien: { label: 'Eat Well', emoji: '🥗' },
  madrugar: { label: 'Wake Up', emoji: '⏰' },
  rutina: { label: 'Routine', emoji: '🛏️' },
  intelectual: { label: 'Focus', emoji: '🧠' },
}

export default function WeekHeatmap({ dias, promedio, nivel }: WeekHeatmapProps) {
  const [scores, setScores] = useState<Record<string, number>>({})
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  const { from, to, startDate } = getDateRange(3)
  const endDate = new Date()

  useEffect(() => {
    getStatsRange(from, to)
      .then((data) => {
        setScores(data)
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [from, to])

  // Also fold in current week data
  useEffect(() => {
    if (dias.length > 0) {
      setScores((prev) => {
        const updated = { ...prev }
        for (const d of dias) {
          if (d.completado) {
            updated[d.fecha] = d.score
          }
        }
        return updated
      })
    }
  }, [dias])

  const weeks = buildGrid(startDate, endDate)
  const monthLabels = getMonthLabels(startDate, endDate)
  const todayStr = new Date().toISOString().split('T')[0]

  return (
    <div className="heatmap-container">
      <div className="heatmap-card">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <span className="label">Last 3 months</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '10px', color: '#444', letterSpacing: '0.1em', textTransform: 'uppercase' }}>avg</span>
            <span style={{ fontSize: '16px', fontWeight: 300, color: '#ff8c42' }}>{Math.round(promedio)}</span>
            <span style={{
              fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
              color: '#ff6b2b', background: 'rgba(255,107,43,0.08)', border: '1px solid rgba(255,107,43,0.15)',
              borderRadius: '4px', padding: '2px 7px',
            }}>{nivel}</span>
          </div>
        </div>

        {!loaded ? (
          <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '12px' }}>
            Loading heatmap...
          </div>
        ) : (
          <>
            {/* Month labels */}
            <div style={{ position: 'relative', height: '16px', marginBottom: '4px' }}>
              {monthLabels.map((m, i) => (
                <span
                  key={i}
                  style={{
                    position: 'absolute',
                    left: `${32 + m.col * 17}px`,
                    fontSize: '10px',
                    color: '#555',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', marginTop: '18px' }}>
              {/* Day labels column */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginRight: '6px', paddingTop: '0px' }}>
                {DAY_LABELS.map((label, i) => (
                  <div key={i} style={{ height: '14px', display: 'flex', alignItems: 'center' }}>
                    <span style={{ fontSize: '9px', color: '#444', width: '24px', textAlign: 'right' }}>
                      {label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Heatmap grid */}
              <div className="heatmap-grid">
                {weeks.map((week, wi) =>
                  week.map((day, di) => {
                    if (!day) {
                      return (
                        <div
                          key={`${wi}-${di}`}
                          className="heatmap-cell"
                          style={{ background: 'transparent' }}
                        />
                      )
                    }
                    const dateStr = day.toISOString().split('T')[0]
                    const score = scores[dateStr] ?? 0
                    const isToday = dateStr === todayStr
                    const isHovered = hoveredCell === dateStr

                    return (
                      <div
                        key={`${wi}-${di}`}
                        className="heatmap-cell"
                        style={{
                          background: scoreToHeatColor(score),
                          outline: isToday ? '1px solid rgba(255,140,66,0.6)' : 'none',
                          outlineOffset: '-1px',
                        }}
                        onMouseEnter={() => setHoveredCell(dateStr)}
                        onMouseLeave={() => setHoveredCell(null)}
                      >
                        {isHovered && (
                          <div className="heatmap-tooltip">
                            {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — {Math.round(score)} pts
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', marginTop: '10px' }}>
              <span style={{ fontSize: '9px', color: '#444', marginRight: '4px' }}>Less</span>
              {[0, 20, 40, 60, 80, 95].map((s) => (
                <div
                  key={s}
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    background: scoreToHeatColor(s),
                  }}
                />
              ))}
              <span style={{ fontSize: '9px', color: '#444', marginLeft: '4px' }}>More</span>
            </div>

            {/* Mini category heatmaps */}
            <div className="mini-heatmaps">
              {Object.entries(CATEGORY_NAMES).map(([catId, { label, emoji }]) => (
                <div key={catId} className="mini-heatmap">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px' }}>{emoji}</span>
                    <span style={{ fontSize: '9px', color: '#666', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{label}</span>
                  </div>
                  <div className="mini-heatmap-grid">
                    {/* Simplified: just show last 4 weeks from dias data */}
                    {Array.from({ length: 28 }).map((_, i) => {
                      const dayOffset = 27 - i
                      const d = new Date()
                      d.setDate(d.getDate() - dayOffset)
                      const dateStr = d.toISOString().split('T')[0]
                      const dayScore = scores[dateStr] ?? 0
                      // Approximate: if total score > 0, category probably contributed
                      // For mini heatmaps we use the total score as a proxy
                      const intensity = dayScore > 0 ? Math.min(dayScore / 100, 1) : 0
                      const color = intensity <= 0 ? '#1a1a1a' :
                        intensity < 0.3 ? '#3d2010' :
                        intensity < 0.6 ? '#7a3818' :
                        intensity < 0.8 ? '#cc5c24' : '#ff7a36'
                      return (
                        <div
                          key={i}
                          className="mini-heatmap-cell"
                          style={{ background: color }}
                        />
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

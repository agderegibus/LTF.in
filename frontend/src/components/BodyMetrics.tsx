import { useState, useEffect, useCallback } from 'react'
import { logMetric, getMetricHistory } from '../api'

interface PuntoMetrica {
  id: number
  fecha: string
  valor: number
}

interface HistorialMetrica {
  tipo: string
  unidad: string
  data: PuntoMetrica[]
}

function formatFecha(fechaStr: string): string {
  const d = new Date(fechaStr + 'T00:00:00')
  return `${d.getDate()}/${d.getMonth() + 1}`
}

export default function BodyMetrics() {
  const [historial, setHistorial] = useState<HistorialMetrica | null>(null)
  const [cargando, setCargando] = useState(true)
  const [pesoInput, setPesoInput] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const resp = await getMetricHistory('peso', 90)
      setHistorial(resp)
    } catch {
      setHistorial(null)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const handleLog = async () => {
    if (!pesoInput) return
    setGuardando(true)
    try {
      await logMetric('peso', parseFloat(pesoInput))
      setPesoInput('')
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  const puntos = historial?.data ?? []

  // Stats
  const pesoActual = puntos.length > 0 ? puntos[puntos.length - 1].valor : null
  const pesoMin = puntos.length > 0 ? Math.min(...puntos.map(p => p.valor)) : null
  const pesoMax = puntos.length > 0 ? Math.max(...puntos.map(p => p.valor)) : null

  // Tendencia vs 7 días atrás
  let tendencia: string | null = null
  if (puntos.length >= 2) {
    const hace7 = puntos.filter(p => {
      const d = new Date(p.fecha + 'T00:00:00')
      const ahora = new Date()
      const diff = (ahora.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
      return diff >= 6 && diff <= 9
    })
    if (hace7.length > 0 && pesoActual !== null) {
      const ref = hace7[hace7.length - 1].valor
      tendencia = pesoActual > ref ? `↑ +${(pesoActual - ref).toFixed(1)}` : `↓ ${(pesoActual - ref).toFixed(1)}`
    }
  }

  // SVG Chart
  const renderGrafico = () => {
    if (puntos.length === 0) {
      return (
        <div style={{
          height: '200px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          fontSize: '13px',
          background: 'var(--bg-base)',
          borderRadius: 'var(--radius-sm)',
        }}>
          No data yet. Log your weight to see the trend.
        </div>
      )
    }

    const W = 600
    const H = 180
    const padL = 48
    const padR = 16
    const padT = 16
    const padB = 28

    const valores = puntos.map(p => p.valor)
    const minVal = Math.min(...valores) - 1
    const maxVal = Math.max(...valores) + 1

    const scaleX = (i: number) =>
      padL + (i / Math.max(puntos.length - 1, 1)) * (W - padL - padR)
    const scaleY = (v: number) =>
      padT + ((maxVal - v) / (maxVal - minVal)) * (H - padT - padB)

    // Construir path
    const pathD = puntos
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(i).toFixed(1)} ${scaleY(p.valor).toFixed(1)}`)
      .join(' ')

    // Etiquetas del eje Y
    const yLabels = 4
    const yStep = (maxVal - minVal) / yLabels
    const yLabelsList = Array.from({ length: yLabels + 1 }, (_, i) => minVal + i * yStep)

    // Etiquetas del eje X (mostrar ~5 fechas)
    const xStep = Math.max(1, Math.floor(puntos.length / 5))
    const xLabelIdxs = Array.from({ length: puntos.length }, (_, i) => i).filter(
      i => i % xStep === 0 || i === puntos.length - 1
    )

    return (
      <div className="chart-container">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: '100%', height: '100%', display: 'block' }}
          preserveAspectRatio="none"
        >
          {/* Grid horizontal */}
          {yLabelsList.map((val, i) => {
            const y = scaleY(val)
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#222"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#555"
                >
                  {val.toFixed(1)}
                </text>
              </g>
            )
          })}

          {/* Etiquetas X */}
          {xLabelIdxs.map(i => (
            <text
              key={i}
              x={scaleX(i)}
              y={H - 4}
              textAnchor="middle"
              fontSize="9"
              fill="#555"
            >
              {formatFecha(puntos[i].fecha)}
            </text>
          ))}

          {/* Definición del gradiente */}
          <defs>
            <linearGradient id="fireGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ff6b2b" />
              <stop offset="50%" stopColor="#ff8c42" />
              <stop offset="100%" stopColor="#ffb347" />
            </linearGradient>
          </defs>

          {/* Línea */}
          <path
            d={pathD}
            fill="none"
            stroke="url(#fireGradient)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Puntos */}
          {puntos.map((p, i) => (
            <circle
              key={p.id}
              cx={scaleX(i)}
              cy={scaleY(p.valor)}
              r="3"
              fill="#ff8c42"
              stroke="#111"
              strokeWidth="1.5"
            />
          ))}

          {/* Min / Max / Current labels */}
          {pesoActual !== null && (() => {
            const lastIdx = puntos.length - 1
            return (
              <text
                x={scaleX(lastIdx)}
                y={scaleY(pesoActual) - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#ffb347"
              >
                {pesoActual.toFixed(1)}
              </text>
            )
          })()}
        </svg>
      </div>
    )
  }

  return (
    <div className="metrics-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>&#128202;</span>
          <span style={{ fontSize: '16px', fontWeight: 300, letterSpacing: '-0.01em' }}>Body Metrics</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: 'none',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            color: 'var(--text-muted)',
            fontSize: '12px',
            padding: '4px 10px',
            cursor: 'pointer',
          }}
        >
          {collapsed ? 'Show' : 'Hide'}
        </button>
      </div>

      {!collapsed && (
        <div className="metrics-card">
          {/* Input de peso */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: 'var(--gap-md)', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', flexShrink: 0 }}>
              Weight (kg)
            </span>
            <input
              className="modal-input"
              type="number"
              min="30"
              max="250"
              step="0.1"
              placeholder="e.g. 75.5"
              value={pesoInput}
              onChange={e => setPesoInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleLog() }}
              style={{ flex: 1, fontSize: '14px', padding: '8px 12px' }}
            />
            <button
              className="btn-fire"
              type="button"
              disabled={guardando || !pesoInput}
              onClick={handleLog}
              style={{ padding: '8px 18px', fontSize: '13px', flexShrink: 0 }}
            >
              {guardando ? '...' : 'Log'}
            </button>
          </div>

          {cargando ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', padding: '24px' }}>
              Loading...
            </div>
          ) : (
            <>
              {/* Stats */}
              {puntos.length > 0 && (
                <div className="metrics-stats">
                  <div className="metric-stat">
                    <div className="label">Current</div>
                    <div className="value">{pesoActual?.toFixed(1) ?? '—'}</div>
                  </div>
                  <div className="metric-stat">
                    <div className="label">Min</div>
                    <div className="value" style={{ color: '#4ade80' }}>{pesoMin?.toFixed(1) ?? '—'}</div>
                  </div>
                  <div className="metric-stat">
                    <div className="label">Max</div>
                    <div className="value" style={{ color: '#ff6b2b' }}>{pesoMax?.toFixed(1) ?? '—'}</div>
                  </div>
                  <div className="metric-stat">
                    <div className="label">Trend (7d)</div>
                    <div
                      className="value"
                      style={{
                        color: tendencia
                          ? tendencia.startsWith('↑')
                            ? '#ff6b2b'
                            : '#4ade80'
                          : 'var(--text-muted)',
                      }}
                    >
                      {tendencia ?? '—'}
                    </div>
                  </div>
                </div>
              )}

              {/* Gráfico */}
              {renderGrafico()}
            </>
          )}
        </div>
      )}
    </div>
  )
}

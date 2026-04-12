import type { DiaWeek } from '../types'

interface WeekHeatmapProps {
  dias: DiaWeek[]
  promedio: number
  nivel: string
}

function scoreToColor(score: number): string {
  if (score <= 0) return '#1a1a1a'
  if (score < 20) return '#2a1a12'
  if (score < 40) return '#3d2010'
  if (score < 60) return '#6b3518'
  if (score < 75) return '#a04820'
  if (score < 90) return '#d05c28'
  return '#ff7a36'
}

function scoreToTextColor(score: number): string {
  if (score <= 0) return '#333333'
  if (score < 40) return '#664422'
  if (score < 60) return '#cc7744'
  return '#ffb347'
}

function formatDia(dia: string): string {
  // Backend puede enviar "lunes", "martes", etc.
  const mapa: Record<string, string> = {
    lunes: 'LUN', martes: 'MAR', miércoles: 'MIÉ', jueves: 'JUE',
    viernes: 'VIE', sábado: 'SÁB', domingo: 'DOM',
    monday: 'MON', tuesday: 'TUE', wednesday: 'WED', thursday: 'THU',
    friday: 'FRI', saturday: 'SAT', sunday: 'SUN',
  }
  const lower = dia.toLowerCase()
  return mapa[lower] ?? dia.slice(0, 3).toUpperCase()
}

export default function WeekHeatmap({ dias, promedio, nivel }: WeekHeatmapProps) {
  const today = new Date().toISOString().split('T')[0]

  return (
    <div style={styles.wrapper}>
      <div style={styles.headerRow}>
        <span className="label">semana</span>
        <div style={styles.headerRight}>
          <span style={styles.promedioLabel}>promedio</span>
          <span style={styles.promedioVal}>{Math.round(promedio)}</span>
          <span style={styles.nivelTag}>{nivel}</span>
        </div>
      </div>

      <div style={styles.grid}>
        {dias.map((dia, i) => {
          const esHoy = dia.fecha === today
          const tieneData = dia.score > 0

          return (
            <div
              key={dia.fecha}
              style={{
                ...styles.celda,
                background: scoreToColor(dia.score),
                border: esHoy
                  ? '1px solid rgba(255, 140, 66, 0.5)'
                  : '1px solid #222222',
                boxShadow: esHoy
                  ? '0 0 0 1px rgba(255, 140, 66, 0.15)'
                  : 'none',
              }}
              title={`${dia.fecha}: ${dia.score}`}
            >
              {/* Día abreviado */}
              <span style={{
                ...styles.dayLabel,
                color: esHoy ? '#ff8c42' : '#444444',
              }}>
                {formatDia(dia.dia_semana)}
              </span>

              {/* Score */}
              <span style={{
                ...styles.dayScore,
                color: scoreToTextColor(dia.score),
              }}>
                {tieneData ? Math.round(dia.score) : '—'}
              </span>

              {/* Indicador de hoy */}
              {esHoy && <div style={styles.todayDot} />}
            </div>
          )
        })}

        {/* Relleno si hay menos de 7 días */}
        {Array.from({ length: Math.max(0, 7 - dias.length) }).map((_, i) => (
          <div key={`empty-${i}`} style={{ ...styles.celda, ...styles.celdaVacia }} />
        ))}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    background: '#1a1a1a',
    border: '1px solid #222222',
    borderRadius: '12px',
    padding: '20px',
    marginTop: '24px',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '16px',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  promedioLabel: {
    fontSize: '10px',
    color: '#444444',
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
  },
  promedioVal: {
    fontSize: '16px',
    fontWeight: 300,
    color: '#ff8c42',
  },
  nivelTag: {
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    color: '#ff6b2b',
    background: 'rgba(255, 107, 43, 0.08)',
    border: '1px solid rgba(255, 107, 43, 0.15)',
    borderRadius: '4px',
    padding: '2px 7px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '6px',
  },
  celda: {
    borderRadius: '8px',
    padding: '10px 6px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    position: 'relative',
    transition: 'all 0.2s ease',
    minHeight: '64px',
    justifyContent: 'center',
  },
  celdaVacia: {
    background: '#161616',
    border: '1px solid #1a1a1a',
  },
  dayLabel: {
    fontSize: '9px',
    fontWeight: 700,
    letterSpacing: '0.08em',
  },
  dayScore: {
    fontSize: '16px',
    fontWeight: 300,
    letterSpacing: '-0.01em',
    lineHeight: 1,
  },
  todayDot: {
    position: 'absolute',
    bottom: '5px',
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    background: '#ff8c42',
  },
}

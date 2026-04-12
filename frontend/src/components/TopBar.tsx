import { useState } from 'react'
import { getQuoteOfTheDay, getRandomQuote } from '../quotes'

interface TopBarProps {
  racha: number
  score: number
  onSettingsClick: () => void
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  if (hour >= 17 && hour < 21) return 'Good evening'
  return 'Night owl mode'
}

function getStatusText(score: number): string {
  if (score === 100) return 'perfect day'
  if (score >= 80) return 'beast mode'
  if (score >= 60) return 'solid progress'
  if (score >= 30) return 'building momentum'
  if (score > 0) return 'getting started'
  return 'time to start'
}

export default function TopBar({ racha, score, onSettingsClick }: TopBarProps) {
  const [quote, setQuote] = useState(getQuoteOfTheDay())

  const ahora = new Date()
  const fecha = ahora.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const greeting = getGreeting()
  const status = getStatusText(score)

  return (
    <header style={styles.header}>
      <div style={styles.left}>
        <div style={styles.titleLine}>
          <span style={styles.greeting}>{greeting.toLowerCase()}</span>
          <span style={styles.dot}>·</span>
          <span style={styles.status}>{status.toLowerCase()}</span>
          <span style={styles.dot}>·</span>
          <span style={styles.title}>lock in</span>
        </div>
        <div style={styles.quoteRow}>
          <span style={styles.quoteText}>"{quote.text}" — {quote.author}</span>
          <button
            onClick={() => setQuote(getRandomQuote())}
            type="button"
            style={styles.refreshBtn}
            title="New quote"
          >↻</button>
        </div>
      </div>
      <div style={styles.right}>
        {racha > 0 && (
          <span style={styles.badge}>
            🔥 {racha} {racha === 1 ? 'day' : 'days'}
          </span>
        )}
        <span style={styles.fecha}>{fecha}</span>
        <button
          onClick={onSettingsClick}
          type="button"
          style={styles.gearBtn}
          title="Settings"
        >⚙️</button>
      </div>
    </header>
  )
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: '28px 0 24px',
    borderBottom: '1px solid #1e1e1e',
    marginBottom: '28px',
    gap: '16px',
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  titleLine: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    flexWrap: 'wrap' as const,
  },
  greeting: {
    fontSize: '28px',
    fontWeight: 300,
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: '-0.5px',
  },
  status: {
    fontSize: '28px',
    fontWeight: 300,
    color: 'rgba(255,255,255,0.25)',
    letterSpacing: '-0.5px',
  },
  dot: {
    fontSize: '28px',
    fontWeight: 300,
    color: 'rgba(255,255,255,0.15)',
  },
  title: {
    fontSize: '28px',
    fontWeight: 600,
    letterSpacing: '-0.5px',
    color: '#fff',
  },
  quoteRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    marginTop: '10px',
  },
  quoteText: {
    fontSize: '14px',
    color: '#666',
    fontStyle: 'italic',
    lineHeight: 1.5,
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical' as const,
  },
  refreshBtn: {
    background: 'none',
    border: 'none',
    color: '#555',
    cursor: 'pointer',
    fontSize: '16px',
    padding: '2px 4px',
    flexShrink: 0,
    transition: 'color 0.2s',
    lineHeight: 1,
    marginTop: '2px',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexShrink: 0,
  },
  badge: {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color: '#ff8c42',
    background: 'rgba(255, 140, 66, 0.1)',
    border: '1px solid rgba(255, 140, 66, 0.2)',
    borderRadius: '20px',
    padding: '3px 10px',
    whiteSpace: 'nowrap' as const,
  },
  fecha: {
    fontSize: '11px',
    color: '#555',
    whiteSpace: 'nowrap' as const,
  },
  gearBtn: {
    background: 'none',
    border: '1px solid #2a2a2a',
    borderRadius: '8px',
    padding: '4px 8px',
    cursor: 'pointer',
    fontSize: '16px',
    lineHeight: 1,
    transition: 'border-color 0.2s ease',
  },
}

interface TopBarProps {
  racha: number
}

export default function TopBar({ racha }: TopBarProps) {
  const ahora = new Date()
  const fecha = ahora.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <header style={styles.header}>
      <div style={styles.left}>
        <span style={styles.logo}>lock in</span>
        {racha > 0 && (
          <span style={styles.badge}>
            🔥 {racha} {racha === 1 ? 'día' : 'días'}
          </span>
        )}
      </div>
      <span style={styles.fecha}>{fecha}</span>
    </header>
  )
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 0 24px',
    borderBottom: '1px solid #1e1e1e',
    marginBottom: '28px',
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  logo: {
    fontSize: '22px',
    fontWeight: 300,
    letterSpacing: '0.04em',
    color: '#ffffff',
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
  },
  fecha: {
    fontSize: '12px',
    color: '#555555',
    letterSpacing: '0.02em',
    textTransform: 'capitalize' as const,
  },
}

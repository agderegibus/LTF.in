import { useState, useRef } from 'react'

interface QuickInputProps {
  onSubmit: (texto: string) => Promise<void>
}

export default function QuickInput({ onSubmit }: QuickInputProps) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [feedback, setFeedback] = useState<'ok' | 'error' | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!texto.trim() || enviando) return

    setEnviando(true)
    try {
      await onSubmit(texto.trim())
      setTexto('')
      setFeedback('ok')
      setTimeout(() => setFeedback(null), 2000)
    } catch {
      setFeedback('error')
      setTimeout(() => setFeedback(null), 2500)
    } finally {
      setEnviando(false)
      inputRef.current?.focus()
    }
  }

  const tieneTexto = texto.trim().length > 0

  return (
    <div style={styles.wrapper} className="section">
      <form onSubmit={handleSubmit} style={styles.form}>
        {/* Icono + */}
        <div style={styles.iconWrapper}>
          <span style={{
            ...styles.icon,
            color: tieneTexto ? '#ff8c42' : '#444444',
          }}>
            +
          </span>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="gym 45min · dormi 7h · estudié 2h posgrado..."
          style={styles.input}
          disabled={enviando}
          autoComplete="off"
          spellCheck={false}
        />

        {/* Botón OK */}
        {tieneTexto && (
          <button
            type="submit"
            disabled={enviando}
            style={{
              ...styles.btn,
              opacity: enviando ? 0.6 : 1,
            }}
          >
            {enviando ? '...' : 'OK'}
          </button>
        )}

        {/* Feedback */}
        {feedback && (
          <span style={{
            ...styles.feedback,
            color: feedback === 'ok' ? '#ff8c42' : '#ff4444',
          }}>
            {feedback === 'ok' ? '✓' : '✕'}
          </span>
        )}
      </form>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    marginBottom: '24px',
  },
  form: {
    display: 'flex',
    alignItems: 'center',
    gap: '0',
    background: '#141414',
    border: '1px solid #222222',
    borderRadius: '12px',
    padding: '0 4px 0 0',
    transition: 'border-color 0.2s ease',
  },
  iconWrapper: {
    width: '44px',
    height: '44px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  icon: {
    fontSize: '22px',
    fontWeight: 300,
    lineHeight: 1,
    transition: 'color 0.2s ease',
    userSelect: 'none' as const,
  },
  input: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 300,
    padding: '12px 8px 12px 0',
    letterSpacing: '0.01em',
    caretColor: '#ff8c42',
  },
  btn: {
    background: 'linear-gradient(90deg, #ff6b2b, #ff8c42)',
    border: 'none',
    borderRadius: '8px',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.12em',
    padding: '6px 14px',
    cursor: 'pointer',
    transition: 'opacity 0.2s ease, transform 0.1s ease',
    textTransform: 'uppercase' as const,
    flexShrink: 0,
  },
  feedback: {
    fontSize: '16px',
    fontWeight: 700,
    padding: '0 10px',
    flexShrink: 0,
    transition: 'color 0.2s ease',
  },
}

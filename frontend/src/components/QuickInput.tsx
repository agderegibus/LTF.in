import { useState, useRef } from 'react'
import { smartParse } from '../smartParser'
import type { ParsedEntry } from '../smartParser'

interface QuickInputProps {
  onParsedEntries: (entries: ParsedEntry[]) => Promise<void>
  onOpenModal: (catId: string) => void
  onUnparsed: (text: string) => void
}

// Show what was parsed as inline preview
function PreviewBadge({ entry }: { entry: ParsedEntry }) {
  const icons: Record<string, string> = {
    gym_running: '🏋️', comer_bien: '🥗', madrugar: '⏰',
    rutina: '🛏️', intelectual: '🧠', finanzas: '💰', x_mode: '✖',
  }
  return (
    <span style={{
      fontSize: '11px', background: 'rgba(255,107,43,0.12)',
      border: '1px solid rgba(255,107,43,0.25)', borderRadius: '12px',
      padding: '2px 8px', color: '#ff8c42', whiteSpace: 'nowrap',
    }}>
      {icons[entry.categoria] || '📝'} {entry.tipo}
    </span>
  )
}

export default function QuickInput({ onParsedEntries, onOpenModal, onUnparsed }: QuickInputProps) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [preview, setPreview] = useState<ParsedEntry[]>([])
  const [feedback, setFeedback] = useState<'ok' | 'error' | 'unknown' | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  // Live preview as you type
  const handleChange = (value: string) => {
    setTexto(value)
    setFeedback(null)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      if (value.trim().length > 2) {
        const result = smartParse(value)
        setPreview(result.entries)
      } else {
        setPreview([])
      }
    }, 300)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!texto.trim() || enviando) return

    const result = smartParse(texto.trim())

    // Case 1: Parsed entries → submit them
    if (result.entries.length > 0) {
      setEnviando(true)
      try {
        await onParsedEntries(result.entries)
        setTexto('')
        setPreview([])
        setFeedback('ok')
        setTimeout(() => setFeedback(null), 2000)
      } catch {
        setFeedback('error')
        setTimeout(() => setFeedback(null), 2500)
      } finally {
        setEnviando(false)
        inputRef.current?.focus()
      }
      // If there were also unparsed fragments, notify
      if (result.unparsed.length > 0) {
        onUnparsed(result.unparsed.join(', '))
      }
      return
    }

    // Case 2: Couldn't parse but detected a category → open modal
    if (result.suggestedModal) {
      onOpenModal(result.suggestedModal)
      setTexto('')
      setPreview([])
      return
    }

    // Case 3: No idea → show feedback
    setFeedback('unknown')
    setTimeout(() => setFeedback(null), 3000)
  }

  const tieneTexto = texto.trim().length > 0

  return (
    <div style={styles.wrapper} className="section">
      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.iconWrapper}>
          <span style={{ ...styles.icon, color: tieneTexto ? '#ff8c42' : '#444' }}>+</span>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={texto}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="ran 5km 28min, lunch salad, studied 2h, made bed..."
          style={styles.input}
          disabled={enviando}
          autoComplete="off"
          spellCheck={false}
        />

        {tieneTexto && (
          <button type="submit" disabled={enviando} style={{ ...styles.btn, opacity: enviando ? 0.6 : 1 }}>
            {enviando ? '...' : 'LOG'}
          </button>
        )}

        {feedback === 'ok' && <span style={{ ...styles.feedback, color: '#ff8c42' }}>✓</span>}
        {feedback === 'error' && <span style={{ ...styles.feedback, color: '#ff4444' }}>✕</span>}
        {feedback === 'unknown' && (
          <span style={{ ...styles.feedback, color: '#888', fontSize: '11px' }}>?</span>
        )}
      </form>

      {/* Live preview badges */}
      {preview.length > 0 && (
        <div style={styles.previewRow}>
          <span style={{ fontSize: '10px', color: '#555', marginRight: '4px' }}>Detected:</span>
          {preview.map((e, i) => <PreviewBadge key={i} entry={e} />)}
        </div>
      )}

      {feedback === 'unknown' && (
        <div style={{ fontSize: '11px', color: '#666', marginTop: '6px', padding: '0 12px' }}>
          Couldn't parse that. Try: "gym 45min", "ran 5km", "lunch salad", "studied 2h", "woke 7:30"
        </div>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: { marginBottom: '24px' },
  form: {
    display: 'flex', alignItems: 'center', gap: 0,
    background: '#141414', border: '1px solid #222',
    borderRadius: '12px', padding: '0 4px 0 0',
    transition: 'border-color 0.2s ease',
  },
  iconWrapper: {
    width: 44, height: 44, display: 'flex',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  icon: {
    fontSize: 22, fontWeight: 300, lineHeight: 1,
    transition: 'color 0.2s ease', userSelect: 'none' as const,
  },
  input: {
    flex: 1, background: 'transparent', border: 'none', outline: 'none',
    color: '#fff', fontSize: 14, fontWeight: 300,
    padding: '12px 8px 12px 0', letterSpacing: '0.01em', caretColor: '#ff8c42',
  },
  btn: {
    background: 'linear-gradient(90deg, #ff6b2b, #ff8c42)',
    border: 'none', borderRadius: 8, color: '#fff',
    fontSize: 11, fontWeight: 700, letterSpacing: '0.12em',
    padding: '6px 14px', cursor: 'pointer',
    transition: 'opacity 0.2s ease', textTransform: 'uppercase' as const, flexShrink: 0,
  },
  feedback: {
    fontSize: 16, fontWeight: 700, padding: '0 10px',
    flexShrink: 0, transition: 'color 0.2s ease',
  },
  previewRow: {
    display: 'flex', flexWrap: 'wrap' as const, gap: '4px',
    alignItems: 'center', marginTop: '6px', padding: '0 12px',
  },
}

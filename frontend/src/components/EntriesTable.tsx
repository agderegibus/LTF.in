import { useState } from 'react'
import type { EntryOut } from '../types'

// ── Mapeo de categorías ──────────────────────────────────────────────────────

const CAT_DISPLAY: Record<string, { name: string; emoji: string }> = {
  gym_running:  { name: 'Gym & Running', emoji: '🏋️' },
  comer_bien:   { name: 'Eat Well',      emoji: '🥗' },
  madrugar:     { name: 'Wake Up',       emoji: '⏰' },
  rutina:       { name: 'Routine',       emoji: '🛏️' },
  intelectual:  { name: 'Focus Time',    emoji: '🧠' },
  finanzas:     { name: 'Finances',      emoji: '💰' },
}

// ── Formateadores de detalle por categoría ────────────────────────────────────

function formatDetalle(categoria: string, tipo: string, datos: Record<string, any>): string {
  switch (categoria) {
    case 'gym_running': {
      if (tipo === 'running' || datos.km) {
        const km  = datos.km     ? `${Number(datos.km).toFixed(1)} km` : ''
        const min = datos.minutos ? `${datos.minutos} min` : ''
        return [km, min].filter(Boolean).join(' en ') || 'Running'
      }
      // gym
      const min     = datos.minutos  ? `${datos.minutos} min` : ''
      const musculo = datos.musculo  || datos.grupo || ''
      return ['Gym', min, musculo].filter(Boolean).join(' · ')
    }
    case 'comer_bien': {
      const tipo_meal = tipo.charAt(0).toUpperCase() + tipo.slice(1)
      const desc      = datos.descripcion || datos.comida || ''
      const icono     = datos.sana === false ? '🍔' : '🥗'
      return [tipo_meal, desc ? `${desc} ${icono}` : icono].filter(Boolean).join(' · ')
    }
    case 'madrugar': {
      const hora = datos.hora_despertar ?? datos.hora ?? ''
      return hora ? `Woke up at ${String(hora).slice(0, 5)}` : 'Madrugar ✓'
    }
    case 'rutina': {
      const rutinaLabels: Record<string, string> = {
        no_bedrotting: 'No bedrotting', hacer_cama: 'Made bed',
        orden: 'Tidy up', higiene: 'Hygiene', no_doomscroll: 'No doomscrolling',
      }
      return `${rutinaLabels[tipo] || tipo} ✓`
    }
    case 'intelectual': {
      const tipo_label = tipo.charAt(0).toUpperCase() + tipo.slice(1)
      const horas      = datos.horas   ? `${datos.horas}h` : ''
      const minutos    = datos.minutos ? `${datos.minutos} min` : ''
      const tiempo     = horas || minutos
      const tema       = datos.tema    || datos.descripcion || ''
      return [tipo_label, tiempo, tema].filter(Boolean).join(' · ')
    }
    case 'finanzas': {
      const monto = datos.monto ? `$${Number(datos.monto).toLocaleString('es-AR')}` : ''
      const concepto = datos.concepto || datos.descripcion || ''
      const tipoLabels: Record<string, string> = {
        ingreso: 'Income', income: 'Income',
        gasto_fijo: 'Fixed', fixed: 'Fixed',
        gasto_variable: 'Variable', variable: 'Variable',
      }
      const tipoLabel = tipoLabels[datos.tipo_finanza || tipo] || tipo
      return [tipoLabel, monto, concepto].filter(Boolean).join(' · ')
    }
    default:
      return datos.descripcion || datos.texto || tipo
  }
}

// ── Props ────────────────────────────────────────────────────────────────────

interface Props {
  entries: EntryOut[]
  onDelete: (id: number) => Promise<void>
}

// ── Componente ───────────────────────────────────────────────────────────────

export default function EntriesTable({ entries, onDelete }: Props) {
  const [abierto, setAbierto]         = useState(false)
  const [eliminando, setEliminando]   = useState<number | null>(null)
  const [destacado, setDestacado]     = useState<number | null>(null)

  // Ordenadas por timestamp desc (más recientes primero)
  const ordenadas = [...entries].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  )

  const handleEliminar = async (id: number) => {
    if (!window.confirm('¿Eliminar este registro?')) return
    setDestacado(id)
    // Pequeña pausa para mostrar el highlight rojo
    await new Promise((r) => setTimeout(r, 300))
    setEliminando(id)
    try {
      await onDelete(id)
    } finally {
      setEliminando(null)
      setDestacado(null)
    }
  }

  return (
    <div className="entries-section">
      <div className="entries-card">
        {/* Header colapsable */}
        <div
          className="entries-header"
          onClick={() => setAbierto((v) => !v)}
          role="button"
          aria-expanded={abierto}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '15px' }}>📋</span>
            <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
              Today's Log
            </span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '99px',
                background: 'rgba(255, 107, 43, 0.12)',
                color: 'var(--fire-mid)',
                letterSpacing: '0.04em',
              }}
            >
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <span
            style={{
              fontSize: '12px',
              color: 'var(--text-muted)',
              transition: 'transform 0.2s ease',
              transform: abierto ? 'rotate(0deg)' : 'rotate(-90deg)',
              display: 'inline-block',
            }}
          >
            ▼
          </span>
        </div>

        {/* Contenido */}
        {abierto && (
          <>
            {ordenadas.length === 0 ? (
              <div className="entries-empty">
                No entries logged yet. Click a card above to start tracking!
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="entries-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Category</th>
                      <th>Type</th>
                      <th>Details</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenadas.map((entry) => {
                      const cat     = CAT_DISPLAY[entry.categoria] ?? { name: entry.categoria, emoji: '📌' }
                      const hora    = entry.timestamp
                        ? new Date(entry.timestamp).toLocaleTimeString('es-AR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'
                      const detalle = formatDetalle(entry.categoria, entry.tipo, entry.datos ?? {})
                      const enElim  = eliminando === entry.id
                      const enDest  = destacado  === entry.id

                      return (
                        <tr
                          key={entry.id}
                          style={{
                            opacity:          enElim ? 0.4 : 1,
                            transition:       'opacity 0.3s ease, background 0.3s ease',
                            background:       enDest ? 'rgba(255, 68, 68, 0.08)' : undefined,
                          }}
                        >
                          {/* Hora */}
                          <td style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                            {hora}
                          </td>

                          {/* Categoría */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span style={{ marginRight: '6px' }}>{cat.emoji}</span>
                            <span style={{ color: 'var(--text-primary)', fontSize: '12px' }}>{cat.name}</span>
                          </td>

                          {/* Tipo */}
                          <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                            {entry.tipo}
                          </td>

                          {/* Detalle */}
                          <td style={{ maxWidth: '280px' }}>
                            {detalle}
                          </td>

                          {/* Acciones */}
                          <td style={{ textAlign: 'right' }}>
                            <button
                              className="delete-btn"
                              onClick={() => handleEliminar(entry.id)}
                              disabled={enElim}
                              title="Eliminar registro"
                              aria-label="Eliminar"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

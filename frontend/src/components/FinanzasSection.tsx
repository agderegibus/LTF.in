import { useState } from 'react'
import type { EntryOut } from '../types'
import { postEntries } from '../api'

interface FinanzasSectionProps {
  entries: EntryOut[]
  onRefresh: () => Promise<void>
}

type FinanzasTipo = 'ingreso' | 'gasto_fijo' | 'gasto_variable'

export default function FinanzasSection({ entries, onRefresh }: FinanzasSectionProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [adding, setAdding] = useState<FinanzasTipo | null>(null)
  const [monto, setMonto] = useState('')
  const [concepto, setConcepto] = useState('')
  const [saving, setSaving] = useState(false)

  const finEntries = entries.filter((e) => e.categoria === 'finanzas')
  const ingresos = finEntries.filter((e) => e.tipo === 'ingreso')
  const gastosFijos = finEntries.filter((e) => e.tipo === 'gasto_fijo')
  const gastosVar = finEntries.filter((e) => e.tipo === 'gasto_variable')

  const sumOf = (arr: EntryOut[]) =>
    arr.reduce((s, e) => s + (Number(e.datos?.monto) || 0), 0)

  const totalIngresos = sumOf(ingresos)
  const totalFijos = sumOf(gastosFijos)
  const totalVariable = sumOf(gastosVar)
  const balance = totalIngresos - totalFijos - totalVariable

  const handleAdd = async () => {
    if (!monto || !adding) return
    setSaving(true)
    try {
      await postEntries([
        {
          categoria: 'finanzas',
          tipo: adding,
          datos: { monto: parseFloat(monto), concepto: concepto.trim() || undefined },
          fuente: 'web',
        },
      ])
      setMonto('')
      setConcepto('')
      setAdding(null)
      await onRefresh()
    } finally {
      setSaving(false)
    }
  }

  const formatMoney = (n: number) =>
    `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

  const renderList = (label: string, items: EntryOut[], tipo: FinanzasTipo, color: string) => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span className="label" style={{ color: '#888' }}>{label}</span>
        <span style={{ fontSize: '14px', fontWeight: 300, color }}>{formatMoney(sumOf(items))}</span>
      </div>
      {items.map((e, i) => (
        <div key={e.id || i} className="entry-list-item">
          <span>{e.datos?.concepto || e.tipo}</span>
          <span style={{ color, fontWeight: 600, fontSize: '13px' }}>{formatMoney(Number(e.datos?.monto) || 0)}</span>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setAdding(adding === tipo ? null : tipo)}
        style={{
          width: '100%',
          marginTop: '6px',
          padding: '6px',
          background: adding === tipo ? 'rgba(255,107,43,0.1)' : 'var(--bg-base)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          color: 'var(--text-muted)',
          fontSize: '12px',
          cursor: 'pointer',
          textAlign: 'center',
        }}
      >
        {adding === tipo ? 'Cancel' : '+ Add'}
      </button>

      {adding === tipo && (
        <div style={{ marginTop: '8px', display: 'flex', gap: '6px' }}>
          <input
            className="modal-input"
            type="number"
            min="0"
            step="1"
            placeholder="Amount"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            style={{ flex: 1, fontSize: '13px', padding: '8px' }}
          />
          <input
            className="modal-input"
            type="text"
            placeholder="Description"
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            style={{ flex: 2, fontSize: '13px', padding: '8px' }}
          />
          <button
            className="btn-fire"
            onClick={handleAdd}
            type="button"
            disabled={saving}
            style={{ padding: '8px 14px', fontSize: '12px', flexShrink: 0 }}
          >
            {saving ? '...' : 'OK'}
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div className="finanzas-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>&#128176;</span>
          <span style={{ fontSize: '16px', fontWeight: 300, letterSpacing: '-0.01em' }}>Finances</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{
            fontSize: '14px',
            fontWeight: 300,
            color: balance >= 0 ? '#4ade80' : '#ff4444',
          }}>
            Balance: {formatMoney(balance)}
          </span>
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
      </div>

      {!collapsed && (
        <div className="finanzas-card">
          <div className="finanzas-grid">
            {renderList('Income', ingresos, 'ingreso', '#4ade80')}
            {renderList('Fixed Expenses', gastosFijos, 'gasto_fijo', '#ff8c42')}
            {renderList('Variable Expenses', gastosVar, 'gasto_variable', '#ff6b2b')}
          </div>
        </div>
      )}
    </div>
  )
}

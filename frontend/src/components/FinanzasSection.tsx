import { useState, useEffect, useCallback } from 'react'
import { getFinanzasBalance, postEntries, deleteEntry } from '../api'

interface FinanzasEntry {
  id: number
  fecha?: string
  tipo?: string
  monto?: number
  concepto?: string
  datos?: {
    monto?: number
    concepto?: string
    tipo_finanza?: string
  }
}

interface BalanceData {
  month: string
  ingresos: FinanzasEntry[]
  gastos_fijos: FinanzasEntry[]
  gastos_variables: FinanzasEntry[]
  totales: {
    ingresos: number
    gastos_fijos: number
    gastos_variables: number
    balance: number
  }
}

function formatMes(yyyymm: string): string {
  const [anio, mes] = yyyymm.split('-')
  const nombres = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]
  return `${nombres[parseInt(mes, 10) - 1]} ${anio}`
}

function mesAnterior(yyyymm: string): string {
  const [anio, mes] = yyyymm.split('-').map(Number)
  const d = new Date(anio, mes - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function mesSiguiente(yyyymm: string): string {
  const [anio, mes] = yyyymm.split('-').map(Number)
  const d = new Date(anio, mes, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function mesActual(): string {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`
}

function formatDinero(n: number, hide?: boolean): string {
  if (hide) return '$•••••'
  return `$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

type SeccionAbierta = 'ingresos' | 'fijos' | 'variables' | null

export default function FinanzasSection() {
  const [mes, setMes] = useState(mesActual)
  const [datos, setDatos] = useState<BalanceData | null>(null)
  const [cargando, setCargando] = useState(true)
  const [collapsed, setCollapsed] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [seccionAbierta, setSeccionAbierta] = useState<SeccionAbierta>(null)

  // Formulario de agregar
  const [monto, setMonto] = useState('')
  const [concepto, setConcepto] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const resp = await getFinanzasBalance(mes)
      setDatos(resp)
    } catch {
      setDatos(null)
    } finally {
      setCargando(false)
    }
  }, [mes])

  useEffect(() => {
    cargar()
  }, [cargar])

  const handleAgregar = async (tipo: 'ingreso' | 'gasto_fijo' | 'gasto_variable', tipoFinanza: 'income' | 'fixed' | 'variable') => {
    if (!monto) return
    setGuardando(true)
    try {
      await postEntries([
        {
          categoria: 'finanzas',
          tipo,
          datos: {
            monto: parseFloat(monto),
            concepto: concepto.trim() || undefined,
            tipo_finanza: tipoFinanza,
          },
          fuente: 'manual',
        },
      ])
      setMonto('')
      setConcepto('')
      setSeccionAbierta(null)
      await cargar()
    } finally {
      setGuardando(false)
    }
  }

  const handleEliminar = async (id: number) => {
    await deleteEntry(id)
    await cargar()
  }

  const toggleSeccion = (s: SeccionAbierta) => {
    setSeccionAbierta(prev => (prev === s ? null : s))
    setMonto('')
    setConcepto('')
  }

  const renderFormulario = (
    tipo: 'ingreso' | 'gasto_fijo' | 'gasto_variable',
    tipoFinanza: 'income' | 'fixed' | 'variable',
    placeholder: string
  ) => (
    <div className="finance-add">
      <input
        className="modal-input"
        type="number"
        min="0"
        step="1"
        placeholder="Amount"
        value={monto}
        onChange={e => setMonto(e.target.value)}
        style={{ flex: 1, fontSize: '13px', padding: '8px' }}
      />
      <input
        className="modal-input"
        type="text"
        placeholder={placeholder}
        value={concepto}
        onChange={e => setConcepto(e.target.value)}
        style={{ flex: 2, fontSize: '13px', padding: '8px' }}
        onKeyDown={e => { if (e.key === 'Enter') handleAgregar(tipo, tipoFinanza) }}
      />
      <button
        className="btn-fire"
        type="button"
        disabled={guardando || !monto}
        onClick={() => handleAgregar(tipo, tipoFinanza)}
        style={{ padding: '8px 14px', fontSize: '12px', flexShrink: 0 }}
      >
        {guardando ? '...' : 'Add'}
      </button>
    </div>
  )

  const renderLista = (
    titulo: string,
    items: FinanzasEntry[],
    colorMonto: string,
    seccion: SeccionAbierta,
    tipo: 'ingreso' | 'gasto_fijo' | 'gasto_variable',
    tipoFinanza: 'income' | 'fixed' | 'variable',
    placeholder: string
  ) => {
    const abierta = seccionAbierta === seccion
    return (
      <div className="finance-list">
        <button
          type="button"
          onClick={() => toggleSeccion(seccion)}
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px 0',
            color: 'var(--text-secondary)',
            fontSize: '12px',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            fontWeight: 600,
          }}
        >
          <span>{titulo}</span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {abierta ? '▲ collapse' : '▼ expand'}
          </span>
        </button>

        {abierta && (
          <div>
            {items.length === 0 && (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '8px 12px' }}>
                No entries yet.
              </div>
            )}
            {items.map((entry, i) => (
              <div key={entry.id || i} className="finance-item">
                <span style={{ color: 'var(--text-secondary)' }}>
                  {entry.concepto || entry.datos?.concepto || tipo}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ color: colorMonto, fontWeight: 600, fontSize: '13px' }}>
                    {formatDinero(Number(entry.monto || entry.datos?.monto) || 0, hidden)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleEliminar(entry.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '13px',
                      padding: '2px 4px',
                      lineHeight: 1,
                    }}
                    title="Delete"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
            <div style={{ marginTop: '8px' }}>
              {renderFormulario(tipo, tipoFinanza, placeholder)}
            </div>
          </div>
        )}
      </div>
    )
  }

  const totales = datos?.totales ?? { ingresos: 0, gastos_fijos: 0, gastos_variables: 0, balance: 0 }
  const balancePositivo = totales.balance >= 0

  return (
    <div className="finanzas-section">
      {/* Header con navegación de mes */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>&#128176;</span>
          <span style={{ fontSize: '16px', fontWeight: 300, letterSpacing: '-0.01em' }}>
            Finances &mdash; {formatMes(mes)}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setMes(mesAnterior(mes))}
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              color: 'var(--text-muted)',
              fontSize: '13px',
              padding: '3px 10px',
              cursor: 'pointer',
            }}
          >
            &#8249;
          </button>
          <button
            type="button"
            onClick={() => setMes(mesSiguiente(mes))}
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              color: 'var(--text-muted)',
              fontSize: '13px',
              padding: '3px 10px',
              cursor: 'pointer',
            }}
          >
            &#8250;
          </button>
          <button
            type="button"
            onClick={() => setHidden(!hidden)}
            title={hidden ? 'Show amounts' : 'Hide amounts'}
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              color: hidden ? 'var(--fire-mid)' : 'var(--text-muted)',
              fontSize: '14px',
              padding: '3px 8px',
              cursor: 'pointer',
              marginLeft: '4px',
            }}
          >
            {hidden ? '🙈' : '👁'}
          </button>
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
          {cargando ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', padding: '24px' }}>
              Loading...
            </div>
          ) : (
            <>
              {/* Tarjetas de resumen */}
              <div className="balance-cards">
                <div className="balance-card">
                  <div className="label">Income</div>
                  <div className="amount" style={{ color: '#4ade80' }}>{formatDinero(totales.ingresos, hidden)}</div>
                </div>
                <div className="balance-card">
                  <div className="label">Fixed Expenses</div>
                  <div className="amount" style={{ color: '#ff8c42' }}>{formatDinero(totales.gastos_fijos, hidden)}</div>
                </div>
                <div className="balance-card">
                  <div className="label">Variable Expenses</div>
                  <div className="amount" style={{ color: '#ff6b2b' }}>{formatDinero(totales.gastos_variables, hidden)}</div>
                </div>
              </div>

              {/* Balance total */}
              <div className="balance-total">
                <div className="label">Net Balance</div>
                <div className="amount" style={{ color: balancePositivo ? '#4ade80' : '#ff4444' }}>
                  {balancePositivo ? '' : '-'}{formatDinero(totales.balance, hidden)}
                </div>
              </div>

              {/* Listas colapsables */}
              {renderLista(
                'Income',
                datos?.ingresos ?? [],
                '#4ade80',
                'ingresos',
                'ingreso',
                'income',
                'Salary, freelance...'
              )}
              {renderLista(
                'Fixed Expenses',
                datos?.gastos_fijos ?? [],
                '#ff8c42',
                'fijos',
                'gasto_fijo',
                'fixed',
                'Rent, services, subscriptions...'
              )}
              {renderLista(
                'Variable Expenses',
                datos?.gastos_variables ?? [],
                '#ff6b2b',
                'variables',
                'gasto_variable',
                'variable',
                'Food, transport, daily...'
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

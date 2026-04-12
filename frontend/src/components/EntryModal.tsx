import { useEffect, useState, useCallback } from 'react'
import type { EntryOut } from '../types'

interface EntryModalProps {
  catId: string
  catNombre: string
  catEmoji: string
  entriesHoy: EntryOut[]
  onGuardar: (entries: any[]) => Promise<void>
  onCerrar: () => void
}

// ── Subform: gym_running ─────────────────────────────────────────────────────

function FormGymRunning({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [tipo, setTipo] = useState<'corri' | 'gym' | 'otro'>('corri')
  const [km, setKm] = useState('')
  const [tiempo, setTiempo] = useState('')
  const [duracion, setDuracion] = useState('')
  const [tipoGym, setTipoGym] = useState('')
  const [descripcion, setDescripcion] = useState('')

  const handleGuardar = () => {
    let datos: Record<string, any> = { tipo_actividad: tipo }
    if (tipo === 'corri') {
      if (km) datos.km = parseFloat(km)
      if (tiempo) datos.minutos = parseInt(tiempo)
    } else if (tipo === 'gym') {
      if (duracion) datos.minutos = parseInt(duracion)
      if (tipoGym) datos.tipo = tipoGym
    } else {
      if (descripcion) datos.descripcion = descripcion
      if (duracion) datos.minutos = parseInt(duracion)
    }
    onSubmit([{ categoria: 'gym_running', tipo, datos }])
  }

  return (
    <>
      <div className="toggle-group">
        {(['corri', 'gym', 'otro'] as const).map((t) => (
          <button
            key={t}
            className={`toggle-btn${tipo === t ? ' active' : ''}`}
            onClick={() => setTipo(t)}
            type="button"
          >
            {t === 'corri' ? 'Corrí' : t === 'gym' ? 'Gym' : 'Otro'}
          </button>
        ))}
      </div>

      {tipo === 'corri' && (
        <div className="modal-row">
          <div className="modal-field">
            <label>Kilómetros</label>
            <input
              className="modal-input"
              type="number"
              step="0.1"
              min="0"
              placeholder="0.0"
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </div>
          <div className="modal-field">
            <label>Tiempo (min)</label>
            <input
              className="modal-input"
              type="number"
              min="0"
              placeholder="0"
              value={tiempo}
              onChange={(e) => setTiempo(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === 'gym' && (
        <div className="modal-row">
          <div className="modal-field">
            <label>Duración (min)</label>
            <input
              className="modal-input"
              type="number"
              min="0"
              placeholder="60"
              value={duracion}
              onChange={(e) => setDuracion(e.target.value)}
            />
          </div>
          <div className="modal-field">
            <label>Tipo de entrenamiento</label>
            <input
              className="modal-input"
              type="text"
              placeholder="pecho y biceps"
              value={tipoGym}
              onChange={(e) => setTipoGym(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === 'otro' && (
        <div className="modal-row">
          <div className="modal-field">
            <label>Descripción</label>
            <input
              className="modal-input"
              type="text"
              placeholder="qué hiciste"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>
          <div className="modal-field">
            <label>Duración (min)</label>
            <input
              className="modal-input"
              type="number"
              min="0"
              placeholder="30"
              value={duracion}
              onChange={(e) => setDuracion(e.target.value)}
            />
          </div>
        </div>
      )}

      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── Subform: comer_bien ──────────────────────────────────────────────────────

function FormComerBien({
  entriesHoy,
  onSubmit,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
}) {
  const [descripcion, setDescripcion] = useState('')
  const [sana, setSana] = useState(true)
  const [comidas, setComidas] = useState<{ descripcion: string; sana: boolean }[]>([])

  const agregar = () => {
    if (!descripcion.trim()) return
    setComidas((prev) => [...prev, { descripcion: descripcion.trim(), sana }])
    setDescripcion('')
    setSana(true)
  }

  const handleGuardar = () => {
    if (comidas.length === 0 && descripcion.trim()) agregar()
    const nuevas = comidas.map((c) => ({
      categoria: 'comer_bien',
      tipo: c.sana ? 'sana' : 'no_sana',
      datos: { descripcion: c.descripcion, sana: c.sana },
    }))
    if (nuevas.length > 0) onSubmit(nuevas)
  }

  const comidasHoy = entriesHoy.filter((e) => e.categoria === 'comer_bien')

  return (
    <>
      {comidasHoy.length > 0 && (
        <div className="entry-list">
          <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Ya registrado hoy
          </p>
          {comidasHoy.map((e, i) => (
            <div key={i} className="entry-list-item">
              <span>{e.datos?.descripcion ?? e.tipo ?? 'comida'}</span>
              <span style={{ color: e.datos?.sana !== false ? 'var(--fire-mid)' : 'var(--text-muted)' }}>
                {e.datos?.sana !== false ? '✓ sana' : '✗'}
              </span>
            </div>
          ))}
        </div>
      )}

      {comidas.length > 0 && (
        <div className="entry-list">
          {comidas.map((c, i) => (
            <div key={i} className="entry-list-item">
              <span>{c.descripcion}</span>
              <span style={{ color: c.sana ? 'var(--fire-mid)' : 'var(--text-muted)' }}>
                {c.sana ? '✓ sana' : '✗'}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="modal-field">
        <label>Descripción</label>
        <input
          className="modal-input"
          type="text"
          placeholder="qué comiste"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && agregar()}
        />
      </div>

      <div style={{ display: 'flex', gap: 'var(--gap-sm)', marginBottom: 'var(--gap-md)', alignItems: 'center' }}>
        <button
          className={`toggle-btn${sana ? ' active' : ''}`}
          onClick={() => setSana(true)}
          type="button"
          style={{ flex: 'none', padding: '6px 16px' }}
        >
          Sana
        </button>
        <button
          className={`toggle-btn${!sana ? ' active' : ''}`}
          onClick={() => setSana(false)}
          type="button"
          style={{ flex: 'none', padding: '6px 16px' }}
        >
          No sana
        </button>
        <button
          className="btn-ghost"
          onClick={agregar}
          type="button"
          style={{ flex: 1 }}
        >
          + Agregar comida
        </button>
      </div>

      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── Subform: finanzas ────────────────────────────────────────────────────────

function FormFinanzas({
  entriesHoy,
  onSubmit,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
}) {
  const [monto, setMonto] = useState('')
  const [concepto, setConcepto] = useState('')

  const gastosHoy = entriesHoy.filter((e) => e.categoria === 'finanzas')
  const totalHoy = gastosHoy.reduce((s, e) => s + (Number(e.datos?.monto) || 0), 0)

  const handleGuardar = () => {
    if (!monto) return
    onSubmit([{
      categoria: 'finanzas',
      tipo: 'gasto',
      datos: { monto: parseFloat(monto), concepto: concepto.trim() },
    }])
  }

  return (
    <>
      {gastosHoy.length > 0 && (
        <div className="entry-list">
          <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Gastos de hoy — total: <span style={{ color: 'var(--fire-mid)' }}>${totalHoy.toLocaleString('es-AR')}</span>
          </p>
          {gastosHoy.map((e, i) => (
            <div key={i} className="entry-list-item">
              <span>{e.datos?.concepto ?? e.tipo ?? 'gasto'}</span>
              <span className="monto">${Number(e.datos?.monto || 0).toLocaleString('es-AR')}</span>
            </div>
          ))}
        </div>
      )}

      <div className="modal-row">
        <div className="modal-field">
          <label>Monto ($)</label>
          <input
            className="modal-input"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
          />
        </div>
        <div className="modal-field">
          <label>Concepto</label>
          <input
            className="modal-input"
            type="text"
            placeholder="café, transporte..."
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
          />
        </div>
      </div>

      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── Subform: maestria ────────────────────────────────────────────────────────

function FormMaestria({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [horas, setHoras] = useState('')
  const [tema, setTema] = useState('')

  const handleGuardar = () => {
    if (!horas) return
    onSubmit([{
      categoria: 'maestria',
      tipo: 'estudio',
      datos: { horas: parseFloat(horas), ...(tema && { tema }) },
    }])
  }

  return (
    <>
      <div className="modal-row">
        <div className="modal-field">
          <label>Horas</label>
          <input
            className="modal-input"
            type="number"
            min="0"
            step="0.5"
            placeholder="1.0"
            value={horas}
            onChange={(e) => setHoras(e.target.value)}
          />
        </div>
        <div className="modal-field">
          <label>Tema (opcional)</label>
          <input
            className="modal-input"
            type="text"
            placeholder="estadística, finanzas..."
            value={tema}
            onChange={(e) => setTema(e.target.value)}
          />
        </div>
      </div>
      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── Subform: programar ───────────────────────────────────────────────────────

function FormProgramar({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [horas, setHoras] = useState('')
  const [proyecto, setProyecto] = useState('')

  const handleGuardar = () => {
    if (!horas) return
    onSubmit([{
      categoria: 'programar',
      tipo: 'sesion',
      datos: { horas: parseFloat(horas), ...(proyecto && { proyecto }) },
    }])
  }

  return (
    <>
      <div className="modal-row">
        <div className="modal-field">
          <label>Horas</label>
          <input
            className="modal-input"
            type="number"
            min="0"
            step="0.5"
            placeholder="1.0"
            value={horas}
            onChange={(e) => setHoras(e.target.value)}
          />
        </div>
        <div className="modal-field">
          <label>Proyecto (opcional)</label>
          <input
            className="modal-input"
            type="text"
            placeholder="tracker, conciliador..."
            value={proyecto}
            onChange={(e) => setProyecto(e.target.value)}
          />
        </div>
      </div>
      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── Subform: aprender ────────────────────────────────────────────────────────

function FormAprender({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [duracion, setDuracion] = useState('')
  const [tema, setTema] = useState('')

  const handleGuardar = () => {
    if (!duracion && !tema) return
    onSubmit([{
      categoria: 'aprender',
      tipo: 'sesion',
      datos: {
        ...(duracion && { minutos: parseInt(duracion) }),
        ...(tema && { tema }),
      },
    }])
  }

  return (
    <>
      <div className="modal-row">
        <div className="modal-field">
          <label>Duración (min)</label>
          <input
            className="modal-input"
            type="number"
            min="0"
            placeholder="30"
            value={duracion}
            onChange={(e) => setDuracion(e.target.value)}
          />
        </div>
        <div className="modal-field">
          <label>Tema</label>
          <input
            className="modal-input"
            type="text"
            placeholder="lo que aprendiste"
            value={tema}
            onChange={(e) => setTema(e.target.value)}
          />
        </div>
      </div>
      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── Subform: rutina ──────────────────────────────────────────────────────────

function FormRutina({
  entriesHoy,
  onSubmit,
}: {
  entriesHoy: EntryOut[]
  onSubmit: (datos: any[]) => void
}) {
  const yaNoBedroteado = entriesHoy.some(
    (e) => e.categoria === 'rutina' && e.tipo === 'no_bedrotting'
  )
  const yaHizoCama = entriesHoy.some(
    (e) => e.categoria === 'rutina' && e.tipo === 'hacer_cama'
  )

  const [noBedrot, setNoBedrot] = useState(!yaNoBedroteado)
  const [hizoCama, setHizoCama] = useState(!yaHizoCama)

  const handleGuardar = () => {
    const entries: any[] = []
    if (noBedrot && !yaNoBedroteado) {
      entries.push({ categoria: 'rutina', tipo: 'no_bedrotting', datos: { productivo: true } })
    }
    if (hizoCama && !yaHizoCama) {
      entries.push({ categoria: 'rutina', tipo: 'hacer_cama', datos: { hecho: true } })
    }
    if (entries.length > 0) onSubmit(entries)
  }

  return (
    <>
      <div
        className={`check-item${noBedrot ? ' checked' : ''}`}
        onClick={() => setNoBedrot((v) => !v)}
      >
        <div className="check-box">
          {noBedrot && <span style={{ fontSize: '12px', color: '#fff' }}>✓</span>}
        </div>
        <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          No bedrotteé (me levanté productivo)
          {yaNoBedroteado && (
            <span style={{ color: 'var(--fire-mid)', marginLeft: '8px', fontSize: '11px' }}>
              ✓ ya registrado
            </span>
          )}
        </span>
      </div>

      <div
        className={`check-item${hizoCama ? ' checked' : ''}`}
        onClick={() => setHizoCama((v) => !v)}
      >
        <div className="check-box">
          {hizoCama && <span style={{ fontSize: '12px', color: '#fff' }}>✓</span>}
        </div>
        <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          Hice la cama
          {yaHizoCama && (
            <span style={{ color: 'var(--fire-mid)', marginLeft: '8px', fontSize: '11px' }}>
              ✓ ya registrado
            </span>
          )}
        </span>
      </div>

      <div style={{ marginTop: 'var(--gap-md)' }}>
        <button className="btn-fire" onClick={handleGuardar} type="button">
          Guardar
        </button>
      </div>
    </>
  )
}

// ── Subform: madrugar ────────────────────────────────────────────────────────

function FormMadrugar({ onSubmit }: { onSubmit: (datos: any[]) => void }) {
  const [hora, setHora] = useState('')

  const handleGuardar = () => {
    if (!hora) return
    onSubmit([{
      categoria: 'madrugar',
      tipo: 'despertar',
      datos: { hora_despertar: hora },
    }])
  }

  return (
    <>
      <div className="modal-field">
        <label>Hora de despertar</label>
        <input
          className="modal-input"
          type="time"
          value={hora}
          onChange={(e) => setHora(e.target.value)}
        />
      </div>
      <button className="btn-fire" onClick={handleGuardar} type="button">
        Guardar
      </button>
    </>
  )
}

// ── EntryModal principal ─────────────────────────────────────────────────────

export default function EntryModal({
  catId,
  catNombre,
  catEmoji,
  entriesHoy,
  onGuardar,
  onCerrar,
}: EntryModalProps) {
  const entriesCat = entriesHoy.filter((e) => e.categoria === catId)

  // Cerrar con Escape
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    },
    [onCerrar]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [handleKey])

  const handleSubmit = async (entries: any[]) => {
    await onGuardar(entries)
  }

  const renderForm = () => {
    switch (catId) {
      case 'gym_running':
        return <FormGymRunning onSubmit={handleSubmit} />
      case 'comer_bien':
        return <FormComerBien entriesHoy={entriesCat} onSubmit={handleSubmit} />
      case 'finanzas':
        return <FormFinanzas entriesHoy={entriesCat} onSubmit={handleSubmit} />
      case 'maestria':
        return <FormMaestria onSubmit={handleSubmit} />
      case 'programar':
        return <FormProgramar onSubmit={handleSubmit} />
      case 'aprender':
        return <FormAprender onSubmit={handleSubmit} />
      case 'rutina':
        return <FormRutina entriesHoy={entriesCat} onSubmit={handleSubmit} />
      case 'madrugar':
        return <FormMadrugar onSubmit={handleSubmit} />
      default:
        return <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Sin formulario para esta categoría.</p>
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <span className="emoji">{catEmoji}</span>
          <h2>{catNombre}</h2>
        </div>

        {/* Formulario específico */}
        {renderForm()}

        {/* Cancelar */}
        <div style={{ textAlign: 'center', marginTop: 'var(--gap-md)' }}>
          <button
            onClick={onCerrar}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: '13px',
              cursor: 'pointer',
              padding: '4px 8px',
              letterSpacing: '0.05em',
            }}
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}

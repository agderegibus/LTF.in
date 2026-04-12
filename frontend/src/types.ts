export interface EntryIn {
  categoria: string
  tipo: string
  datos: Record<string, any>
  texto_original?: string
  fuente: string
}

export interface EntryOut {
  id: number
  timestamp: string
  fecha: string
  categoria: string
  tipo: string
  datos: Record<string, any>
  texto_original: string | null
  fuente: string
}

export interface StatsToday {
  fecha: string
  score_total: number
  scores_por_categoria: Record<string, number>
  streaks: Record<string, { actual: number; max: number }>
  entries_hoy: EntryOut[]
  config: Record<string, any>
  pesos: Record<string, number>
}

export interface DiaWeek {
  fecha: string
  dia_semana: string
  score: number
  completado: boolean
}

export interface StatsWeek {
  dias: DiaWeek[]
  promedio: number
  nivel: string
}

export interface Achievement {
  nombre: string
  descripcion: string
  desbloqueado: boolean
  progreso?: string
}

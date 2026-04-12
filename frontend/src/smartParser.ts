// Smart natural language parser for quick input (EN + ES)
// Returns structured entries or null if can't parse

export interface ParsedEntry {
  categoria: string
  tipo: string
  datos: Record<string, any>
  texto_original: string
}

export interface ParseResult {
  entries: ParsedEntry[]
  unparsed: string[]  // fragments we couldn't understand
  suggestedModal?: string  // if we detected a category but can't extract data
}

// Normalize: lowercase, trim, remove extra spaces
function norm(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, ' ')
}

// Extract number from text (handles "5", "5.2", "1.5h", "45min", "3k")
function extractNum(text: string): number | null {
  const m = text.match(/(\d+[.,]?\d*)/)
  if (!m) return null
  return parseFloat(m[1].replace(',', '.'))
}

// Split input into fragments by commas, "and", "y", "+"
function splitFragments(text: string): string[] {
  return text.split(/[,\+]|\band\b|\by\b/).map(s => s.trim()).filter(Boolean)
}

// ── Category parsers ────────────────────────────────────────────────────────

function parseGym(text: string): ParsedEntry | null {
  const t = norm(text)

  // Running: "ran 5km", "corrí 5km in 28min", "run 5k 28min", "5km run"
  const runMatch = t.match(/(?:ran|run|corrí?|corri)\s*(\d+[.,]?\d*)\s*(?:km|k)/)
    || t.match(/(\d+[.,]?\d*)\s*(?:km|k)\s*(?:run|ran|corrí?)/)
  if (runMatch) {
    const km = parseFloat(runMatch[1].replace(',', '.'))
    const timeMatch = t.match(/(\d+)\s*(?:min|m|minutes|minutos)/)
    const datos: Record<string, any> = { km }
    if (timeMatch) datos.tiempo_min = parseInt(timeMatch[1])
    return { categoria: 'gym_running', tipo: 'running', datos, texto_original: text }
  }

  // Gym session: "gym 45min", "gym chest", "fui al gym", "entrené", "trained"
  if (/\bgym\b|entren[eé]|trained|workout|weights|pesas/.test(t)) {
    const timeMatch = t.match(/(\d+)\s*(?:min|m|minutes|minutos|h|hs|hours?)/)
    const datos: Record<string, any> = {}
    if (timeMatch) {
      const val = parseInt(timeMatch[1])
      datos.minutos = /h/.test(timeMatch[0]) ? val * 60 : val
    }
    // Try to get muscle group
    const rest = t.replace(/\bgym\b|entren[eé]|trained|workout|\d+\s*(?:min|m|h|hs)/g, '').trim()
    if (rest.length > 1) datos.tipo = rest
    return { categoria: 'gym_running', tipo: 'gym', datos, texto_original: text }
  }

  return null
}

function parseEatWell(text: string): ParsedEntry | null {
  const t = norm(text)

  // Detect meal type
  let comida: string | null = null
  if (/\b(?:lunch|almor[cz]|almuerzo)\b/.test(t)) comida = 'almuerzo'
  else if (/\b(?:snack|meriend|merienda)\b/.test(t)) comida = 'merienda'
  else if (/\b(?:dinner|cen[eé]|cena)\b/.test(t)) comida = 'cena'
  else if (/\b(?:ate|comí?|eat|breakfast|desayun)\b/.test(t)) comida = 'almuerzo' // default

  if (!comida) return null

  // Determine healthy or cheat
  const cheatWords = /pizza|burger|hamburguesa|helado|ice cream|fries|papas fritas|facturas|donut|candy|chocolate|mcdonalds|fast food|junk|cheat/
  const sana = !cheatWords.test(t)

  // Extract description (everything after the meal keyword)
  const desc = text.replace(/^.*?\b(?:lunch|dinner|snack|almor\w+|cen\w+|meriend\w+|comí?|ate|eat)\s*/i, '').trim()

  return {
    categoria: 'comer_bien',
    tipo: comida,
    datos: { comida, descripcion: desc || comida, sana },
    texto_original: text,
  }
}

function parseWakeUp(text: string): ParsedEntry | null {
  const t = norm(text)

  // "woke up 7:15", "me levanté 7:15", "woke 7am", "up at 07:30"
  if (!/woke|wake|levant[eé]|desperté?|got up|up at/.test(t)) return null

  const timeMatch = t.match(/(\d{1,2})[:\.](\d{2})/)
    || t.match(/(\d{1,2})\s*(?:am|pm|hs|h)/)
  if (!timeMatch) return null

  let hour = parseInt(timeMatch[1])
  const min = timeMatch[2] ? parseInt(timeMatch[2]) : 0
  if (/pm/.test(t) && hour < 12) hour += 12
  const hora = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`

  return {
    categoria: 'madrugar',
    tipo: 'hora',
    datos: { hora },
    texto_original: text,
  }
}

function parseRoutine(text: string): ParsedEntry[] {
  const t = norm(text)
  const entries: ParsedEntry[] = []

  if (/no\s*bedrot|got up productive|no me qued[eé] en cama|productive morning/.test(t)) {
    entries.push({ categoria: 'rutina', tipo: 'no_bedrotting', datos: { cumplido: true }, texto_original: text })
  }
  if (/made\s*(the\s*)?bed|hice la cama|cama hecha/.test(t)) {
    entries.push({ categoria: 'rutina', tipo: 'hacer_cama', datos: { cumplido: true }, texto_original: text })
  }
  if (/tidy|tidied|clean|orden[eé]|limpi[eé]|organized/.test(t)) {
    entries.push({ categoria: 'rutina', tipo: 'orden', datos: { cumplido: true }, texto_original: text })
  }
  if (/shower|skincare|hygiene|ducha|bañ[eé]|aseo/.test(t)) {
    entries.push({ categoria: 'rutina', tipo: 'higiene', datos: { cumplido: true }, texto_original: text })
  }
  if (/no\s*(?:doom)?scroll|no\s*socials|no\s*phone|no\s*redes|no\s*instagram|no\s*tiktok/.test(t)) {
    entries.push({ categoria: 'rutina', tipo: 'no_doomscroll', datos: { cumplido: true }, texto_original: text })
  }

  return entries
}

function parseFocus(text: string): ParsedEntry | null {
  const t = norm(text)

  // Detect subtype
  let subtipo: string | null = null
  if (/\b(?:stud|estudi|master|maestr|uni|college|exam)\b/.test(t)) subtipo = 'maestria'
  else if (/\b(?:code|coded|programm?|programé?|dev|coding|codeé?)\b/.test(t)) subtipo = 'programar'
  else if (/\b(?:read|reading|lei?|ley[eó]|libro|book)\b/.test(t)) subtipo = 'leer'
  else if (/\b(?:learn|aprend|curso|course|tutorial|video|research)\b/.test(t)) subtipo = 'aprender'
  else if (/\b(?:focus|deep work|pomodoro|concentr)\b/.test(t)) subtipo = 'maestria'

  if (!subtipo) return null

  // Extract time
  const hourMatch = t.match(/(\d+[.,]?\d*)\s*(?:h|hs|hours?|horas?)/)
  const minMatch = t.match(/(\d+)\s*(?:min|m|minutes?|minutos?)/)

  const datos: Record<string, any> = { subtipo }
  if (hourMatch) datos.horas = parseFloat(hourMatch[1].replace(',', '.'))
  else if (minMatch) datos.minutos = parseInt(minMatch[1])

  // Extract topic
  const topicClean = text
    .replace(/\d+[.,]?\d*\s*(?:h|hs|hours?|horas?|min|m|minutes?|minutos?)/gi, '')
    .replace(/\b(?:studied|study|code|coded|read|reading|learned|programm?ed|focus|deep work)\b/gi, '')
    .replace(/\b(?:estudié?|programé?|leí|aprendí|codeé)\b/gi, '')
    .trim()
  if (topicClean.length > 2) datos.tema = topicClean

  return {
    categoria: 'intelectual',
    tipo: subtipo,
    datos,
    texto_original: text,
  }
}

function parseFinanzas(text: string): ParsedEntry | null {
  const t = norm(text)

  if (!/\b(?:spent|gast[eé]|paid|pagu[eé]|\$|cost|compré?|bought)\b/.test(t)) return null

  // Extract amount: "$5000", "5k", "5000", "$5.000"
  const amountMatch = t.match(/\$?\s*(\d+[.,]?\d*)\s*k\b/)
    || t.match(/\$\s*(\d+[.,]?\d*)/)
    || t.match(/(\d{3,})[.,]?\d*/)
  if (!amountMatch) return null

  let monto = parseFloat(amountMatch[1].replace(',', '.'))
  if (/k\b/.test(amountMatch[0])) monto *= 1000

  // Extract concept
  const concepto = text
    .replace(/\$?\s*\d+[.,]?\d*\s*k?\b/gi, '')
    .replace(/\b(?:spent|gasté?|paid|pagué?|bought|compré?|on|en|in)\b/gi, '')
    .trim() || 'misc'

  return {
    categoria: 'finanzas',
    tipo: 'gasto_variable',
    datos: { monto, concepto, tipo_finanza: 'variable' },
    texto_original: text,
  }
}

function parseXMode(text: string): ParsedEntry | null {
  const t = norm(text)
  if (/\bx\s*mode\b|✖|nofap|discipline\s*check/.test(t)) {
    return { categoria: 'x_mode', tipo: 'check', datos: { cumplido: true }, texto_original: text }
  }
  return null
}

// ── Main parser ─────────────────────────────────────────────────────────────

export function smartParse(text: string): ParseResult {
  const fragments = splitFragments(text)
  const entries: ParsedEntry[] = []
  const unparsed: string[] = []

  for (const frag of fragments) {
    // Try each parser in priority order
    const gym = parseGym(frag)
    if (gym) { entries.push(gym); continue }

    const eat = parseEatWell(frag)
    if (eat) { entries.push(eat); continue }

    const wake = parseWakeUp(frag)
    if (wake) { entries.push(wake); continue }

    const routineEntries = parseRoutine(frag)
    if (routineEntries.length > 0) { entries.push(...routineEntries); continue }

    const focus = parseFocus(frag)
    if (focus) { entries.push(focus); continue }

    const fin = parseFinanzas(frag)
    if (fin) { entries.push(fin); continue }

    const xm = parseXMode(frag)
    if (xm) { entries.push(xm); continue }

    unparsed.push(frag)
  }

  // If we have unparsed fragments, try to suggest a modal
  let suggestedModal: string | undefined
  if (unparsed.length > 0 && entries.length === 0) {
    const all = norm(unparsed.join(' '))
    if (/gym|run|exercise|sport|train|cardio/.test(all)) suggestedModal = 'gym_running'
    else if (/eat|food|meal|comida|comí/.test(all)) suggestedModal = 'comer_bien'
    else if (/wake|sleep|morning|levant|despertar/.test(all)) suggestedModal = 'madrugar'
    else if (/routine|bed|clean|shower/.test(all)) suggestedModal = 'rutina'
    else if (/study|code|read|learn|focus|work/.test(all)) suggestedModal = 'intelectual'
    else if (/money|spent|pay|\$|gast/.test(all)) suggestedModal = 'finanzas'
  }

  return { entries, unparsed, suggestedModal }
}

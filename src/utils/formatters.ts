export const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
export const WEEKDAYS_LONG = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const
const MONTHS_SHORT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const

const MONTHS_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Data de hoje no fuso local, no formato YYYY-MM-DD. */
export function getTodayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * Converte YYYY-MM-DD em Date local (meio-dia) sem sofrer com o fuso horário.
 * Retorna null para datas impossíveis, como 2026-02-30.
 */
export function parseISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day, 12, 0, 0, 0)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

/** 2026-11-24 -> 24/11/2026 */
export function formatDateBR(iso: string): string {
  const date = parseISODate(iso)
  if (!date) return iso
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

/** Date local -> "24 de novembro de 2026" (sem zero à esquerda). */
export function formatDateFullBR(date: Date): string {
  return `${date.getDate()} de ${MONTHS_LONG[date.getMonth()]} de ${date.getFullYear()}`
}

/** 2026-11-24 -> ter, 24 de nov */
export function formatDateShort(iso: string): string {
  const date = parseISODate(iso)
  if (!date) return iso
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${date.getDate()} de ${MONTHS_SHORT[date.getMonth()]}`
}

/** 2026-11-24 -> terça-feira, 24 de novembro de 2026 */
export function formatDateLong(iso: string): string {
  const date = parseISODate(iso)
  if (!date) return iso
  return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} de ${MONTHS_LONG[date.getMonth()]} de ${date.getFullYear()}`
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export function normalizePhone(value: string): string {
  return digitsOnly(value).slice(0, 11)
}

/** Máscara progressiva brasileira: (XX) XXXXX-XXXX */
export function formatPhoneMask(value: string): string {
  const digits = normalizePhone(value)
  if (!digits) return ''

  const ddd = digits.slice(0, 2)
  if (digits.length <= 2) return `(${ddd}`

  const rest = digits.slice(2)
  if (rest.length <= 4) return `(${ddd}) ${rest}`

  // Fixo (10 dígitos) usa 4-4; celular (11 dígitos) usa 5-4.
  if (digits.length <= 10) {
    return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`
  }

  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`
}

/** Máscara progressiva de data no padrão brasileiro: DD/MM/AAAA. */
export function maskDateInput(value: string): string {
  const trimmed = value.trim()

  // Colar uma data ISO (ex.: vinda de um seletor nativo) também funciona.
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`

  const digits = digitsOnly(trimmed).slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

/** "29/11/2026" -> "2026-11-29" (ou null se a data não existir). */
export function parseDateInputBR(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim())
  if (!match) return null

  const iso = `${match[3]}-${match[2]}-${match[1]}`
  return parseISODate(iso) ? iso : null
}

/** Horário brasileiro em 24h, sem AM/PM. */
export function maskTimeInput(value: string): string {
  const digits = digitsOnly(value).slice(0, 4)
  if (digits.length <= 2) return digits

  // Com 3 dígitos, "930" vira 09:30; "193" continua 19:3 para completar 19:30.
  if (digits.length === 3) {
    const firstTwo = Number(digits.slice(0, 2))
    const lastTwo = Number(digits.slice(1))

    if (firstTwo > 23 && lastTwo <= 59) {
      return `0${digits[0]}:${digits.slice(1)}`
    }

    return `${digits.slice(0, 2)}:${digits.slice(2)}`
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`
}

export function isValidTimeBR(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

/** "Novembro de 2026" */
export function formatMonthYearBR(date: Date): string {
  const month = MONTHS_LONG[date.getMonth()]
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} de ${date.getFullYear()}`
}


/** Aceita DDD + 8 ou 9 dígitos. */
export function isValidPhone(value: string): boolean {
  const digits = digitsOnly(value)
  return digits.length === 10 || digits.length === 11
}

/** Garante o prefixo 55 (Brasil) para links wa.me. */
export function toWhatsAppNumber(value: string): string {
  const digits = digitsOnly(value)
  if (digits.length === 10 || digits.length === 11) return `55${digits}`
  return digits
}

export function buildAcceptMessage(invite: {
  date: string
  time: string
  place?: string
}): string {
  const date = formatDateBR(invite.date)
  const place = invite.place?.trim()

  if (place) {
    return `Oi! Eu aceito sair com você no dia ${date} às ${invite.time} (${place})! 😍`
  }

  return `Oi! Eu aceito sair com você no dia ${date} às ${invite.time}! 😍`
}

export function buildWhatsAppAcceptUrl(invite: {
  date: string
  time: string
  phone: string
  place?: string
}): string {
  const phone = toWhatsAppNumber(invite.phone)
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildAcceptMessage(invite))}`
}

/** "19:30" -> "19h30" (apenas para textos auxiliares). */
export function formatTimeFriendly(time: string): string {
  return time.replace(':', 'h')
}

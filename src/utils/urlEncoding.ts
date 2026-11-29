import type { InviteData } from '../types'
import { isValidPhone, normalizePhone, parseISODate } from './formatters'

const INVITE_VERSION = 1
const MAX_ENCODED_LENGTH = 4096

interface StoredInvite {
  v: number
  guestName: string
  date: string
  time: string
  phone: string
  place?: string
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize))
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)

  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function parseStoredInvite(value: unknown): InviteData | null {
  if (typeof value !== 'object' || value === null) return null

  const candidate = value as Record<string, unknown>
  const guestName =
    typeof candidate.guestName === 'string' ? candidate.guestName.trim() : ''
  const date = typeof candidate.date === 'string' ? candidate.date : ''
  const time = typeof candidate.time === 'string' ? candidate.time : ''
  const rawPhone = typeof candidate.phone === 'string' ? candidate.phone : ''
  const place = typeof candidate.place === 'string' ? candidate.place.trim() : ''

  if (!guestName || guestName.length > 60) return null
  if (!parseISODate(date)) return null
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null
  if (!isValidPhone(rawPhone)) return null
  if (place.length > 80) return null

  return {
    guestName,
    date,
    time,
    phone: normalizePhone(rawPhone),
    ...(place ? { place } : {}),
  }
}

/**
 * Serializa os dados do convite em Base64 URL-safe (UTF-8 preservado).
 * O resultado pode ir direto na query string, sem precisar de encodeURIComponent.
 */
export function encodeInviteData(data: InviteData): string {
  const place = data.place?.trim()

  const payload: StoredInvite = {
    v: INVITE_VERSION,
    guestName: data.guestName.trim(),
    date: data.date,
    time: data.time,
    phone: normalizePhone(data.phone),
    ...(place ? { place } : {}),
  }

  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  return toBase64Url(bytes)
}

/**
 * Decodifica o hash da URL. Nunca lança: retorna null para links inválidos.
 */
export function decodeInviteData(encodedString: string): InviteData | null {
  try {
    if (!encodedString || encodedString.length > MAX_ENCODED_LENGTH) return null

    const bytes = fromBase64Url(encodedString)
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return parseStoredInvite(JSON.parse(json) as unknown)
  } catch {
    return null
  }
}

/** URL completa do convite, respeitando o caminho onde o app está hospedado. */
export function buildInviteUrl(data: InviteData): string {
  const baseUrl = `${window.location.origin}${window.location.pathname}`
  return `${baseUrl}?d=${encodeInviteData(data)}`
}

/** Lê o parâmetro ?d= da URL atual. */
export function readInviteHash(search: string = window.location.search): string | null {
  return new URLSearchParams(search).get('d')
}

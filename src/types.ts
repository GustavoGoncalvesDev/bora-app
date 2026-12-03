export interface InviteData {
  /** Nome de quem vai receber o convite. */
  guestName: string
  /** Data do encontro no formato ISO (YYYY-MM-DD). */
  date: string
  /** Horário do encontro no formato HH:MM. */
  time: string
  /** WhatsApp de quem criou o convite, apenas dígitos (DDD + número). */
  phone: string
  /** Ideia do rolê (opcional). */
  place?: string
}

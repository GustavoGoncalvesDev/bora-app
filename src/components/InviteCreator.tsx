import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Sparkles,
  User,
  Wand2,
  PartyPopper,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import type { InviteData } from '../types'
import {
  formatPhoneMask,
  getTodayISO,
  isValidPhone,
  isValidTimeBR,
  maskTimeInput,
  normalizePhone,
  parseDateInputBR,
} from '../utils/formatters'
import { buildInviteUrl } from '../utils/urlEncoding'
import AmbientBackground from './AmbientBackground'
import Brand from './Brand'
import DateFieldBR from './DateFieldBR'
import { inputClasses } from './inputStyles'

interface FormState {
  guestName: string
  date: string
  time: string
  phone: string
  place: string
}

type FormErrors = Partial<Record<keyof FormState, string>>
type CopyState = 'idle' | 'copied' | 'error'

const EMPTY_FORM: FormState = {
  guestName: '',
  date: '',
  time: '',
  phone: '',
  place: '',
}

const PLACE_SUGGESTIONS = [
  'Jantar japonês',
  'Cinema',
  'Açaí na praia',
  'Café',
  'Piquenique',
] as const

function validate(form: FormState, today: string): FormErrors {
  const errors: FormErrors = {}

  const guestName = form.guestName.trim()
  if (!guestName) {
    errors.guestName = 'Diga quem vai receber o convite.'
  } else if (guestName.length < 2) {
    errors.guestName = 'Use pelo menos 2 caracteres.'
  }

  if (!form.date) {
    errors.date = 'Escolha a data.'
  } else {
    const isoDate = parseDateInputBR(form.date)
    if (!isoDate) {
      errors.date = 'Data inválida. Use DD/MM/AAAA.'
    } else if (isoDate < today) {
      errors.date = 'A data precisa ser hoje ou depois.'
    }
  }

  if (!form.time) {
    errors.time = 'Escolha o horário.'
  } else if (!isValidTimeBR(form.time)) {
    errors.time = 'Horário inválido. Use 24h (HH:MM).'
  }

  if (!form.phone) {
    errors.phone = 'Informe seu WhatsApp com DDD.'
  } else if (!isValidPhone(form.phone)) {
    errors.phone = 'Use DDD + número (10 ou 11 dígitos).'
  }

  return errors
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Alguns navegadores bloqueiam a Clipboard API; tentamos o fallback abaixo.
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)
    textarea.select()
    const succeeded = document.execCommand('copy')
    document.body.removeChild(textarea)
    return succeeded
  } catch {
    return false
  }
}

interface FieldProps {
  label: string
  htmlFor: string
  icon: LucideIcon
  error?: string
  optional?: boolean
  children: ReactNode
}

function Field({ label, htmlFor, icon: Icon, error, optional, children }: FieldProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="text-[13px] font-semibold tracking-[-0.01em] text-zinc-300"
        >
          {label}
          {optional ? (
            <span className="ml-1.5 font-medium text-zinc-400">opcional</span>
          ) : null}
        </label>
      </div>

      <div className="relative">
        <Icon
          className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-zinc-500"
          aria-hidden="true"
        />
        {children}
      </div>

      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-snug font-medium text-rose-400"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  )
}

export default function InviteCreator() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [isSharing, setIsSharing] = useState(false)

  const successRef = useRef<HTMLElement>(null)
  const copyTimer = useRef<number | null>(null)
  const today = useMemo(() => getTodayISO(), [])

  useEffect(() => {
    if (!inviteUrl) return

    const timeout = window.setTimeout(() => {
      successRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 120)

    return () => window.clearTimeout(timeout)
  }, [inviteUrl])

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    }
  }, [])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
    setInviteUrl(null)
    setCopyState('idle')
  }

  function handlePhoneChange(rawValue: string) {
    updateField('phone', normalizePhone(rawValue))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validate(form, today)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setInviteUrl(null)
      return
    }

    const place = form.place.trim()
    const isoDate = parseDateInputBR(form.date)
    if (!isoDate) {
      setErrors({ date: 'Data inválida. Use DD/MM/AAAA.' })
      setInviteUrl(null)
      return
    }

    const data: InviteData = {
      guestName: form.guestName.trim(),
      date: isoDate,
      time: form.time,
      phone: normalizePhone(form.phone),
      ...(place ? { place } : {}),
    }

    setErrors({})
    setCopyState('idle')
    setInviteUrl(buildInviteUrl(data))
  }

  function handleCopy() {
    if (!inviteUrl) return

    void copyToClipboard(inviteUrl).then((succeeded) => {
      setCopyState(succeeded ? 'copied' : 'error')

      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopyState('idle'), 2000)
    })
  }

  async function handleShare() {
    if (!inviteUrl || isSharing) return

    const isMobile =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768
    const shareMessage = `Fiz um convite pra você 💌\n${inviteUrl}`

    if (isMobile && typeof navigator.share === 'function') {
      setIsSharing(true)
      try {
        await navigator.share({
          title: 'Um convite pra você',
          text: 'Fiz um convite pra você 💌',
          url: inviteUrl,
        })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        // Se o compartilhamento nativo falhar, caímos no WhatsApp Web.
      } finally {
        setIsSharing(false)
      }
    }

    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  function handleReset() {
    setForm(EMPTY_FORM)
    setErrors({})
    setInviteUrl(null)
    setCopyState('idle')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hasInvite = Boolean(inviteUrl)
  const place = form.place.trim()

  return (
    <div className="relative flex min-h-dvh flex-col items-center px-5 pt-8 pb-10 sm:pt-12 sm:pb-16">
      <AmbientBackground />

      <main className="w-full max-w-md">
        <div className="mb-9 flex items-center justify-between">
          <Brand />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1 text-[11px] font-medium text-zinc-400 backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-rose-300" aria-hidden="true" />
            grátis &amp; sem cadastro
          </span>
        </div>

        <header className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/20 bg-rose-500/[0.08] px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-rose-200 uppercase">
            <Mail className="h-3 w-3" aria-hidden="true" /> convite interativo
          </span>

          <h1 className="mt-5 text-[2rem] leading-[1.06] font-extrabold tracking-[-0.04em] text-balance text-zinc-50 sm:text-[2.45rem]">
            Um convite que
            <br />
            <span className="text-gradient font-serif text-[2.7rem] leading-[1.02] font-normal italic sm:text-[3.25rem]">
              ninguém recusa.
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-[21rem] text-[14.5px] leading-relaxed text-pretty text-zinc-400">
            Escolha a data, mande o link no WhatsApp e deixe o{' '}
            <span className="font-semibold text-zinc-200">“não”</span> fugir.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="relative z-20 rounded-[28px] border border-white/10 bg-zinc-900/70 p-5 shadow-[0_32px_90px_-36px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]"
          >
            <div className="absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-rose-300/50 to-transparent" />
            <div className="absolute -top-24 -right-20 h-48 w-48 rounded-full bg-rose-500/[0.07] blur-3xl" />
          </div>

          <div className="relative">
            <div className="mb-5 flex items-center justify-between border-b border-white/[0.07] pb-4">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-zinc-100">
                <Wand2 className="h-4 w-4 text-rose-300" aria-hidden="true" />
                Monte seu convite
              </h2>
              <span className="text-[11px] font-medium text-zinc-400">30 segundos</span>
            </div>

            <div className="space-y-4">
              <Field
                label="Nome do convidado(a)"
                htmlFor="guestName"
                icon={User}
                error={errors.guestName}
              >
                <input
                  id="guestName"
                  name="guestName"
                  type="text"
                  value={form.guestName}
                  onChange={(event) => updateField('guestName', event.target.value)}
                  placeholder="Como essa pessoa se chama?"
                  autoComplete="off"
                  maxLength={60}
                  aria-invalid={Boolean(errors.guestName)}
                  aria-describedby={errors.guestName ? 'guestName-error' : undefined}
                  className={inputClasses(Boolean(errors.guestName))}
                />
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field
                  label="Data"
                  htmlFor="date"
                  icon={CalendarDays}
                  error={errors.date}
                >
                  <DateFieldBR
                    id="date"
                    value={form.date}
                    onChange={(value) => updateField('date', value)}
                    minISO={today}
                    hasError={Boolean(errors.date)}
                    describedBy={errors.date ? 'date-error' : undefined}
                  />
                </Field>

                <Field
                  label="Horário"
                  htmlFor="time"
                  icon={Clock3}
                  error={errors.time}
                >
                  <input
                    id="time"
                    name="time"
                    type="text"
                    inputMode="numeric"
                    value={form.time}
                    onChange={(event) =>
                      updateField('time', maskTimeInput(event.target.value))
                    }
                    placeholder="19:30"
                    autoComplete="off"
                    maxLength={5}
                    aria-invalid={Boolean(errors.time)}
                    aria-describedby={errors.time ? 'time-error' : undefined}
                    className={inputClasses(Boolean(errors.time), 'text-[15px]')}
                  />
                </Field>
              </div>

              <Field
                label="Seu WhatsApp (com DDD)"
                htmlFor="phone"
                icon={Phone}
                error={errors.phone}
              >
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  value={formatPhoneMask(form.phone)}
                  onChange={(event) => handlePhoneChange(event.target.value)}
                  placeholder="(11) 98765-4321"
                  autoComplete="tel-national"
                  maxLength={15}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'}
                  className={inputClasses(Boolean(errors.phone))}
                />
              </Field>

              <Field
                label="Local ou ideia do rolê"
                htmlFor="place"
                icon={MapPin}
                optional
              >
                <input
                  id="place"
                  name="place"
                  type="text"
                  value={form.place}
                  onChange={(event) => updateField('place', event.target.value)}
                  placeholder="Jantar japonês, cinema…"
                  autoComplete="off"
                  maxLength={80}
                  className={inputClasses(false)}
                />
              </Field>

              <div className="-mt-1 flex flex-wrap gap-1.5" aria-label="Sugestões de rolê">
                {PLACE_SUGGESTIONS.map((suggestion) => {
                  const selected = form.place === suggestion
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() =>
                        updateField('place', selected ? '' : suggestion)
                      }
                      aria-pressed={selected}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition duration-200 ${
                        selected
                          ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                          : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-white/15 hover:bg-white/[0.06] hover:text-zinc-200'
                      }`}
                    >
                      {suggestion}
                    </button>
                  )
                })}
              </div>

              <p id="phone-hint" className="text-[11px] leading-relaxed text-zinc-400">
                <MessageCircle
                  className="mr-1 inline h-3.5 w-3.5 align-[-2px] text-emerald-400/70"
                  aria-hidden="true"
                />
                É para lá que a resposta do convidado vai voltar, com a mensagem
                pronta.
              </p>
            </div>

            <button
              type="submit"
              className="group mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-rose-600 via-fuchsia-700 to-violet-600 px-5 text-[15px] font-bold text-white shadow-[0_18px_40px_-14px_rgba(244,63,94,0.75)] transition duration-300 hover:brightness-105 hover:shadow-[0_22px_48px_-14px_rgba(244,63,94,0.85)] focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none active:scale-[0.985]"
            >
              <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
              Gerar meu convite
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <p className="mt-3.5 text-center text-[10.5px] leading-relaxed text-zinc-400">
              <Lock
                className="mr-1 inline h-3 w-3 align-[-1.5px]"
                aria-hidden="true"
              />
              Nada é salvo em servidores. Os dados viajam codificados no link.
            </p>
          </div>
        </form>

        {hasInvite && inviteUrl ? (
          <section
            ref={successRef}
            aria-live="polite"
            className="animate-rise relative mt-4 overflow-hidden rounded-[28px] border border-emerald-400/20 bg-zinc-900/80 p-5 shadow-[0_32px_90px_-36px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-6"
          >
            <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-linear-to-r from-transparent via-emerald-300/50 to-transparent" />

            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-teal-500 text-emerald-950 shadow-[0_10px_28px_-10px_rgba(16,185,129,0.8)]">
                <PartyPopper className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-zinc-50">
                  Convite pronto!
                </h2>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-zinc-400">
                  Para <span className="font-semibold text-zinc-200">{form.guestName.trim()}</span> ·{' '}
                  {form.date} às {form.time}
                  {place ? ` · ${place}` : ''}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/10 bg-zinc-950/70 p-3">
              <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              <p className="min-w-0 text-[11px] leading-relaxed break-all text-zinc-400 select-all">
                {inviteUrl}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleShare()}
              disabled={isSharing}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-[14px] font-bold text-emerald-950 shadow-[0_14px_32px_-14px_rgba(37,211,102,0.9)] transition duration-200 hover:bg-[#2ee06f] focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none active:scale-[0.99] disabled:opacity-70"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
              {isSharing ? 'Abrindo compartilhamento…' : 'Enviar no WhatsApp'}
            </button>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className={`flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-[12.5px] font-semibold transition duration-200 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none ${
                  copyState === 'copied'
                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                    : copyState === 'error'
                      ? 'border-rose-400/30 bg-rose-500/10 text-rose-300'
                      : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
                }`}
              >
                {copyState === 'copied' ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copyState === 'copied'
                  ? 'Copiado!'
                  : copyState === 'error'
                    ? 'Copie manualmente'
                    : 'Copiar link'}
              </button>

              <a
                href={inviteUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-[12.5px] font-semibold text-zinc-200 transition duration-200 hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Testar convite
              </a>
            </div>

            <span className="sr-only" role="status" aria-live="polite">
              {copyState === 'copied'
                ? 'Link copiado para a área de transferência.'
                : copyState === 'error'
                  ? 'Não foi possível copiar automaticamente. Selecione o link e copie manualmente.'
                  : ''}
            </span>

            <button
              type="button"
              onClick={handleReset}
              className="mx-auto mt-3 flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium text-zinc-400 transition hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Criar outro convite
            </button>
          </section>
        ) : null}

        <footer className="mt-8 text-center">
          <p className="text-[11px] leading-relaxed text-zinc-400">
            Feito com carinho para encontros bons.
            <br />O “não” foge, mas o link é seu.
          </p>
        </footer>
      </main>
    </div>
  )
}

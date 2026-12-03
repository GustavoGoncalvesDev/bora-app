import {
  CalendarDays,
  Clock3,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Sparkles,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { createPortal } from 'react-dom'
import type { InviteData } from '../types'
import {
  buildWhatsAppAcceptUrl,
  formatDateBR,
  formatDateLong,
} from '../utils/formatters'
import AmbientBackground from './AmbientBackground'
import Brand from './Brand'

interface InviteViewerProps {
  invite: InviteData
}

const NO_LABELS = [
  'Não',
  'Tem certeza?',
  'Pensa bem...',
  'Errou o botão!',
  'Tenta de novo',
  'Impossível clicar',
  'Desiste 😂',
] as const

const FLEE_MARGIN = 24
const FLEE_GAP = 16

interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

function inflateRect(rect: DOMRect, gap: number): Rect {
  return {
    left: rect.left - gap,
    top: rect.top - gap,
    right: rect.right + gap,
    bottom: rect.bottom + gap,
  }
}

/**
 * Escolhe uma posição livre para o botão "Não".
 * O retângulo do "Sim" (já com a escala aplicada) fica bloqueado com uma folga,
 * então o "Não" nunca cai em cima do botão que aceita o convite.
 */
function pickFleePosition(
  width: number,
  height: number,
  yesRect: DOMRect | null,
): { left: number; top: number } {
  const maxLeft = Math.max(FLEE_MARGIN, window.innerWidth - width - FLEE_MARGIN)
  const maxTop = Math.max(FLEE_MARGIN, window.innerHeight - height - FLEE_MARGIN)

  const blocked: Rect | null = yesRect ? inflateRect(yesRect, FLEE_GAP) : null

  function isFree(left: number, top: number): boolean {
    if (!blocked) return true
    return !overlaps(
      { left, top, right: left + width, bottom: top + height },
      blocked,
    )
  }

  for (let attempt = 0; attempt < 60; attempt += 1) {
    const left = Math.random() * Math.max(0, maxLeft - FLEE_MARGIN) + FLEE_MARGIN
    const top = Math.random() * Math.max(0, maxTop - FLEE_MARGIN) + FLEE_MARGIN

    if (isFree(left, top)) return { left, top }
  }

  // Rede de segurança: varre a tela e pega o ponto livre mais longe do "Sim".
  const yesCenterX = yesRect
    ? yesRect.left + yesRect.width / 2
    : window.innerWidth / 2
  const yesCenterY = yesRect ? yesRect.top + yesRect.height / 2 : -1

  let best = { left: FLEE_MARGIN, top: FLEE_MARGIN }
  let bestDistance = -1

  for (let left = FLEE_MARGIN; left <= maxLeft; left += 12) {
    for (let top = FLEE_MARGIN; top <= maxTop; top += 12) {
      if (!isFree(left, top)) continue

      const distance =
        (left + width / 2 - yesCenterX) ** 2 +
        (top + height / 2 - yesCenterY) ** 2

      if (distance > bestDistance) {
        bestDistance = distance
        best = { left, top }
      }
    }
  }

  return best
}

function getPlayfulHint(rejectCount: number): string {
  if (rejectCount === 0) return 'Escolha com sabedoria 😉'
  if (rejectCount < 3) return `O “não” fugiu ${rejectCount}x. Tenta de novo?`
  if (rejectCount < 6) return 'Ele é rápido. Você é persistente.'
  return 'O universo está dizendo sim. Aceita logo 😄'
}

export default function InviteViewer({ invite }: InviteViewerProps) {
  const [rejectCount, setRejectCount] = useState(0)
  const [noPosition, setNoPosition] = useState<{ top: number; left: number } | null>(
    null,
  )
  const [accepted, setAccepted] = useState(false)

  const noButtonRef = useRef<HTMLButtonElement>(null)
  const yesButtonRef = useRef<HTMLButtonElement>(null)
  const lastFleeAt = useRef(0)

  const dateBR = formatDateBR(invite.date)
  const dateLong = formatDateLong(invite.date)
  const acceptUrl = useMemo(() => buildWhatsAppAcceptUrl(invite), [invite])

  const hasFled = noPosition !== null
  const noLabel = NO_LABELS[rejectCount % NO_LABELS.length]
  const yesScale = Math.min(1 + rejectCount * 0.04, 1.2)
  const hint = getPlayfulHint(rejectCount)

  useEffect(() => {
    if (!hasFled) return

    function keepButtonSafe() {
      const button = noButtonRef.current
      if (!button) return

      setNoPosition((current) => {
        if (!current) return current

        const width = button.offsetWidth
        const height = button.offsetHeight
        const maxLeft = Math.max(
          FLEE_MARGIN,
          window.innerWidth - width - FLEE_MARGIN,
        )
        const maxTop = Math.max(
          FLEE_MARGIN,
          window.innerHeight - height - FLEE_MARGIN,
        )

        const next = {
          left: Math.min(Math.max(current.left, FLEE_MARGIN), maxLeft),
          top: Math.min(Math.max(current.top, FLEE_MARGIN), maxTop),
        }

        const yesRect = yesButtonRef.current?.getBoundingClientRect() ?? null
        if (!yesRect) return next

        const blocked = inflateRect(yesRect, FLEE_GAP)
        const candidate = {
          ...next,
          right: next.left + width,
          bottom: next.top + height,
        }

        return overlaps(candidate, blocked)
          ? pickFleePosition(width, height, yesRect)
          : next
      })
    }

    window.addEventListener('resize', keepButtonSafe)
    return () => window.removeEventListener('resize', keepButtonSafe)
  }, [hasFled])

  function handleNo(event: ReactMouseEvent<HTMLButtonElement>) {
    event.preventDefault()

    const now = Date.now()
    if (now - lastFleeAt.current < 150) return
    lastFleeAt.current = now

    const button = noButtonRef.current
    if (!button) return

    const yesRect = yesButtonRef.current?.getBoundingClientRect() ?? null
    setNoPosition(pickFleePosition(button.offsetWidth, button.offsetHeight, yesRect))
    setRejectCount((count) => count + 1)
  }

  function handleAccept() {
    if (accepted) return

    setAccepted(true)
    window.scrollTo({ top: 0 })
  }

  function renderNoButton(inPortal: boolean) {
    return (
      <button
        ref={noButtonRef}
        type="button"
        onClick={handleNo}
        style={
          inPortal && noPosition
            ? {
                position: 'fixed',
                top: noPosition.top,
                left: noPosition.left,
              }
            : undefined
        }
        className={`flex h-12 w-[172px] touch-manipulation items-center justify-center rounded-xl border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none ${
          inPortal
            ? 'z-50 border-white/15 bg-zinc-900/95 text-zinc-200 shadow-[0_18px_50px_-10px_rgba(0,0,0,0.9)] backdrop-blur-md'
            : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:bg-white/[0.07]'
        }`}
        aria-describedby="no-button-hint"
      >
        {noLabel}
      </button>
    )
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center px-5 pt-8 pb-10 sm:pt-12 sm:pb-16">
      <AmbientBackground />

      <main className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Brand />
        </div>

        {accepted ? (
          <section
            aria-live="polite"
            className="animate-rise relative overflow-hidden rounded-[30px] border border-white/10 bg-zinc-900/75 p-6 text-center shadow-[0_32px_100px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-8"
          >
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-rose-300/60 to-transparent" />
            <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-rose-500/15 blur-3xl" />

            <div className="relative mx-auto mt-2 h-20 w-20">
              <span className="absolute inset-0 animate-ping rounded-[1.7rem] bg-rose-500/20 [animation-duration:2.4s]" />
              <div className="animate-pop relative flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-linear-to-br from-rose-500 via-rose-600 to-violet-600 shadow-[0_20px_50px_-14px_rgba(244,63,94,0.9)] ring-1 ring-white/25 ring-inset">
                <Heart
                  className="h-9 w-9 fill-white text-white animate-heartbeat"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
              </div>
            </div>

            <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.2em] text-rose-200 uppercase">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              convite aceito
            </span>

            <h1 className="text-gradient mt-3 font-serif text-[2.9rem] leading-none italic">
              Combinado.
            </h1>

            <p className="mx-auto mt-4 max-w-[19rem] text-[14px] leading-relaxed text-pretty text-zinc-400">
              Agora é só avisar no WhatsApp. A resposta já vai pronta para quem
              te chamou.
            </p>

            <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-3.5">
              <p className="text-[13px] font-semibold text-zinc-100">
                {dateBR} às {invite.time}
              </p>
              {invite.place ? (
                <p className="mt-1 flex items-center justify-center gap-1.5 text-[11.5px] text-zinc-400">
                  <MapPin className="h-3 w-3 text-rose-300" aria-hidden="true" />
                  {invite.place}
                </p>
              ) : null}
            </div>

            <a
              href={acceptUrl}
              className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 text-[14px] font-bold text-emerald-950 shadow-[0_16px_40px_-14px_rgba(37,211,102,0.9)] transition duration-200 hover:bg-[#2ee06f] focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
              Abrir WhatsApp agora
            </a>

            <p className="mt-3 text-[11px] leading-relaxed text-zinc-400">
              A mensagem já vai pronta — é só enviar.
            </p>
          </section>
        ) : (
          <section className="animate-rise relative overflow-hidden rounded-[30px] border border-white/10 bg-zinc-900/70 p-6 shadow-[0_32px_100px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-8">
            <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-rose-300/60 to-transparent" />
            <div className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-rose-500/[0.08] blur-3xl" />
            <Heart
              className="pointer-events-none absolute -right-6 top-24 h-32 w-32 rotate-12 fill-rose-500/[0.035] text-rose-500/[0.06]"
              aria-hidden="true"
            />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.17em] text-rose-200 uppercase">
                <Mail className="h-3 w-3" aria-hidden="true" /> você recebeu um convite
              </span>

              <h1 className="mt-5 text-[2.15rem] leading-[1.08] font-extrabold tracking-[-0.04em] break-words text-zinc-50">
                Oi, <span className="text-gradient">{invite.guestName}</span>!
              </h1>

              <p className="mt-4 text-[19px] leading-relaxed font-medium text-pretty text-zinc-400">
                Bora sair dia{' '}
                <span className="font-extrabold text-zinc-50">{dateBR}</span> às{' '}
                <span className="font-extrabold text-zinc-50">{invite.time}</span>?
              </p>

              {invite.place ? (
                <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[13px]">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-rose-300"
                    aria-hidden="true"
                  />
                  <span className="text-zinc-400">Plano:</span>
                  <span className="truncate font-semibold text-zinc-100">
                    {invite.place}
                  </span>
                </div>
              ) : null}

              <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/50">
                <div className="grid grid-cols-[1.35fr_1fr] divide-x divide-white/[0.07]">
                  <div className="p-4">
                    <span className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.18em] text-zinc-400 uppercase">
                      <CalendarDays
                        className="h-3 w-3 text-rose-300"
                        aria-hidden="true"
                      />
                      Quando
                    </span>
                    <p className="mt-2 text-[14px] leading-snug font-semibold text-zinc-100">
                      {dateLong}
                    </p>
                  </div>
                  <div className="p-4">
                    <span className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.18em] text-zinc-400 uppercase">
                      <Clock3
                        className="h-3 w-3 text-rose-300"
                        aria-hidden="true"
                      />
                      Horário
                    </span>
                    <p className="mt-1 text-2xl font-extrabold tracking-[-0.03em] text-zinc-50 tabular-nums">
                      {invite.time}
                    </p>
                    <p className="text-[9.5px] text-zinc-400">horário local</p>
                  </div>
                </div>
              </div>

              <div className="mt-7">
                <div className="px-3">
                  <button
                    ref={yesButtonRef}
                    type="button"
                    onClick={handleAccept}
                    style={{ transform: `scale(${yesScale})` }}
                    className="flex h-14 w-full origin-center items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-rose-600 via-fuchsia-700 to-violet-600 px-5 text-[16px] font-bold text-white shadow-[0_18px_44px_-12px_rgba(244,63,94,0.8)] transition-transform duration-300 ease-out hover:brightness-105 focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none"
                  >
                    <Heart
                      className="h-5 w-5 fill-current"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Sim, bora!
                  </button>
                </div>

                <div className="relative mt-3 flex h-12 w-full items-center justify-center">
                  {noPosition
                    ? createPortal(renderNoButton(true), document.body)
                    : renderNoButton(false)}
                </div>

                <p
                  id="no-button-hint"
                  aria-live="polite"
                  className="mt-3 min-h-5 text-center text-[11.5px] leading-relaxed text-zinc-400"
                >
                  {hint}
                </p>
              </div>
            </div>
          </section>
        )}

        <footer className="mt-7 text-center">
          <p className="text-[10.5px] leading-relaxed tracking-wide text-zinc-400">
            bora. · feito para encontros bons
          </p>
        </footer>
      </main>
    </div>
  )
}

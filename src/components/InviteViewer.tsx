import confetti from 'canvas-confetti'
import {
  CalendarDays,
  Clock3,
  Heart,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Sparkles,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'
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

function getPlayfulHint(rejectCount: number): string {
  if (rejectCount === 0) return 'Escolha com sabedoria 😉'
  if (rejectCount < 3) return `O “não” fugiu ${rejectCount}x. Tenta de novo?`
  if (rejectCount < 6) return 'Ele é rápido. Você é persistente.'
  return 'O universo está dizendo sim. Aceita logo 😄'
}

function celebrate(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  try {
    const heart = confetti.shapeFromText({ text: '💖', scalar: 2 })
    const baseOptions = {
      colors: ['#fb7185', '#f43f5e', '#e879f9', '#a78bfa', '#fda4af', '#fcd34d'],
      disableForReducedMotion: true,
      ticks: 220,
      gravity: 0.9,
      decay: 0.93,
      zIndex: 100,
    }

    confetti({
      ...baseOptions,
      particleCount: 55,
      spread: 75,
      angle: 62,
      startVelocity: 42,
      origin: { x: 0.12, y: 0.78 },
      shapes: [heart, 'circle'],
      scalar: 1.25,
    })

    confetti({
      ...baseOptions,
      particleCount: 55,
      spread: 75,
      angle: 118,
      startVelocity: 42,
      origin: { x: 0.88, y: 0.78 },
      shapes: [heart, 'circle'],
      scalar: 1.25,
    })

    window.setTimeout(() => {
      confetti({
        ...baseOptions,
        particleCount: 40,
        spread: 105,
        startVelocity: 32,
        origin: { x: 0.5, y: 0.32 },
        shapes: ['circle', 'square'],
        scalar: 0.9,
      })
    }, 140)
  } catch {
    // Confete é um bônus: se o canvas falhar, o fluxo de aceite continua normalmente.
  }
}

export default function InviteViewer({ invite }: InviteViewerProps) {
  const [rejectCount, setRejectCount] = useState(0)
  const [noPosition, setNoPosition] = useState<{ top: number; left: number } | null>(
    null,
  )
  const [accepted, setAccepted] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)

  const noButtonRef = useRef<HTMLButtonElement>(null)
  const lastFleeAt = useRef(0)
  const redirectTimer = useRef<number | null>(null)

  const dateBR = formatDateBR(invite.date)
  const dateLong = formatDateLong(invite.date)
  const acceptUrl = useMemo(() => buildWhatsAppAcceptUrl(invite), [invite])

  const hasFled = noPosition !== null
  const noLabel = NO_LABELS[rejectCount % NO_LABELS.length]
  const yesScale = Math.min(1 + rejectCount * 0.04, 1.2)
  const hint = getPlayfulHint(rejectCount)

  useEffect(() => {
    return () => {
      if (redirectTimer.current !== null) {
        window.clearTimeout(redirectTimer.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!hasFled) return

    function keepButtonInViewport() {
      const button = noButtonRef.current
      if (!button) return

      setNoPosition((current) => {
        if (!current) return current

        const maxLeft = Math.max(
          FLEE_MARGIN,
          window.innerWidth - button.offsetWidth - FLEE_MARGIN,
        )
        const maxTop = Math.max(
          FLEE_MARGIN,
          window.innerHeight - button.offsetHeight - FLEE_MARGIN,
        )

        return {
          left: Math.min(current.left, maxLeft),
          top: Math.min(current.top, maxTop),
        }
      })
    }

    window.addEventListener('resize', keepButtonInViewport)
    return () => window.removeEventListener('resize', keepButtonInViewport)
  }, [hasFled])

  function handleNo(event?: SyntheticEvent<HTMLButtonElement>) {
    event?.preventDefault()

    // No mobile, touchstart + click podem disparar em sequência.
    const now = Date.now()
    if (now - lastFleeAt.current < 300) return
    lastFleeAt.current = now

    const button = noButtonRef.current
    if (!button) return

    const width = button.offsetWidth
    const height = button.offsetHeight
    const maxLeft = Math.max(1, window.innerWidth - width - FLEE_MARGIN * 2)
    const maxTop = Math.max(1, window.innerHeight - height - FLEE_MARGIN * 2)

    setNoPosition({
      left: Math.random() * maxLeft + FLEE_MARGIN,
      top: Math.random() * maxTop + FLEE_MARGIN,
    })
    setRejectCount((count) => count + 1)
  }

  function handleAccept() {
    if (accepted) return

    setAccepted(true)
    celebrate()

    redirectTimer.current = window.setTimeout(() => {
      setIsRedirecting(true)
      window.location.href = acceptUrl
    }, 800)
  }

  function cancelAutoRedirect() {
    if (redirectTimer.current !== null) {
      window.clearTimeout(redirectTimer.current)
      redirectTimer.current = null
    }
    setIsRedirecting(false)
  }

  function renderNoButton(inPortal: boolean) {
    return (
      <button
        ref={noButtonRef}
        type="button"
        onClick={handleNo}
        onTouchStart={handleNo}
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
              onClick={cancelAutoRedirect}
              className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 text-[14px] font-bold text-emerald-950 shadow-[0_16px_40px_-14px_rgba(37,211,102,0.9)] transition duration-200 hover:bg-[#2ee06f] focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
              Abrir WhatsApp agora
            </a>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              {isRedirecting
                ? 'Redirecionando…'
                : 'Abrindo o WhatsApp automaticamente…'}
            </p>
            <p className="mt-1.5 text-[10px] text-zinc-400">
              Se o navegador bloquear, toque no botão acima.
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

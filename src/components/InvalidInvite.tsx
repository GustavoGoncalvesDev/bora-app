import { ArrowRight, HeartCrack, Link2 } from 'lucide-react'
import AmbientBackground from './AmbientBackground'
import Brand from './Brand'

function getCreatorUrl(): string {
  return `${window.location.origin}${window.location.pathname}`
}

export default function InvalidInvite() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <AmbientBackground />

      <main className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Brand />
        </div>

        <section className="animate-rise relative overflow-hidden rounded-[30px] border border-white/10 bg-zinc-900/70 p-7 text-center shadow-[0_32px_100px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-8">
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-rose-300/50 to-transparent" />

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/10 text-rose-300 shadow-[0_16px_40px_-18px_rgba(244,63,94,0.7)]">
            <HeartCrack className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
          </div>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-zinc-400 uppercase">
            <Link2 className="h-3 w-3" aria-hidden="true" />
            link inválido
          </span>

          <h1 className="mt-4 text-[1.75rem] leading-[1.15] font-extrabold tracking-[-0.03em] text-balance text-zinc-50">
            Esse convite se perdeu no caminho.
          </h1>

          <p className="mx-auto mt-3 max-w-[20rem] text-[13.5px] leading-relaxed text-pretty text-zinc-400">
            O link parece incompleto ou foi alterado. Peça um novo convite — ou
            crie o seu em segundos.
          </p>

          <a
            href={getCreatorUrl()}
            className="group mt-6 flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-rose-600 via-fuchsia-700 to-violet-600 px-5 text-[14px] font-bold text-white shadow-[0_18px_40px_-14px_rgba(244,63,94,0.75)] transition duration-300 hover:brightness-105 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none active:scale-[0.99]"
          >
            Criar um novo convite
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        </section>

        <footer className="mt-7 text-center">
          <p className="text-[10.5px] leading-relaxed tracking-wide text-zinc-400">
            bora. · feito para encontros bons
          </p>
        </footer>
      </main>
    </div>
  )
}

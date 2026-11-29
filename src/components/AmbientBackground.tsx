import { Heart, Sparkles } from 'lucide-react'

export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-zinc-950"
    >
      <div className="absolute -top-48 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-rose-600/20 blur-[120px] animate-glow" />
      <div className="absolute top-1/2 -left-40 h-[26rem] w-[26rem] rounded-full bg-fuchsia-600/10 blur-[110px]" />
      <div className="absolute -right-40 -bottom-56 h-[32rem] w-[32rem] rounded-full bg-violet-700/20 blur-[130px] animate-glow" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(9,9,11,0.62)_78%)]" />

      <div className="noise absolute inset-0 opacity-[0.045] mix-blend-soft-light" />

      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />

      <Heart className="absolute top-[18%] left-[7%] h-5 w-5 -rotate-12 text-rose-400/20 animate-float" />
      <Heart className="absolute top-[34%] right-[9%] h-3 w-3 rotate-12 text-violet-300/25 animate-float-slow" />
      <Heart className="absolute bottom-[22%] left-[12%] h-3.5 w-3.5 -rotate-6 text-fuchsia-300/15 animate-float-slow" />
      <Sparkles className="absolute top-[12%] right-[18%] h-4 w-4 text-rose-200/20 animate-float" />
    </div>
  )
}

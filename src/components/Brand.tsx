import { Heart } from 'lucide-react'

interface BrandProps {
  className?: string
}

export default function Brand({ className = '' }: BrandProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`} aria-label="bora.">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-rose-500 via-rose-600 to-violet-600 shadow-[0_8px_24px_-8px_rgba(244,63,94,0.8)] ring-1 ring-white/25 ring-inset">
        <Heart className="h-[17px] w-[17px] fill-white text-white" strokeWidth={1.5} />
      </span>
      <span className="text-[22px] leading-none font-extrabold tracking-[-0.045em] text-zinc-50">
        bora<span className="text-rose-400">.</span>
      </span>
    </div>
  )
}

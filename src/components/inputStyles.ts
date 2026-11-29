export const INPUT_BASE =
  'h-12 w-full min-w-0 rounded-xl border bg-zinc-950/60 pl-10 pr-3.5 text-base text-zinc-100 placeholder:text-zinc-500 outline-none transition duration-200'

export function inputClasses(hasError: boolean, extra = ''): string {
  const state = hasError
    ? 'border-rose-500/70 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10'
    : 'border-white/10 hover:border-white/20 focus:border-rose-400/70 focus:ring-4 focus:ring-rose-500/10'

  return `${INPUT_BASE} ${state} ${extra}`
}

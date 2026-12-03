import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import {
  WEEKDAYS_LONG,
  WEEKDAYS_SHORT,
  formatDateFullBR,
  formatMonthYearBR,
  getTodayISO,
  maskDateInput,
  parseDateInputBR,
  parseISODate,
} from '../utils/formatters'
import { inputClasses } from './inputStyles'

interface DateFieldBRProps {
  id: string
  /** Valor em texto no padrão brasileiro: DD/MM/AAAA. */
  value: string
  onChange: (value: string) => void
  /** Menor data permitida, em ISO (YYYY-MM-DD). */
  minISO: string
  hasError: boolean
  describedBy?: string
}

interface DayCell {
  iso: string
  day: number
  disabled: boolean
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

const DAY_OFFSETS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
}

export default function DateFieldBR({
  id,
  value,
  onChange,
  minISO,
  hasError,
  describedBy,
}: DateFieldBRProps) {
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth())
  const [focusISO, setFocusISO] = useState<string | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const calendarId = useId()
  const todayISO = getTodayISO()
  const selectedISO = parseDateInputBR(value)

  const minDate = parseISODate(minISO)

  const cells = useMemo(() => {
    const offset = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const result: Array<DayCell | null> = []

    for (let index = 0; index < offset; index += 1) result.push(null)

    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toISO(viewYear, viewMonth, day)
      result.push({ iso, day, disabled: iso < minISO })
    }

    while (result.length % 7 !== 0) result.push(null)
    return result
  }, [viewYear, viewMonth, minISO])

  const canGoPrevious = minDate
    ? new Date(viewYear, viewMonth, 1) >
      new Date(minDate.getFullYear(), minDate.getMonth(), 1)
    : true

  function openCalendar() {
    const baseISO = selectedISO ?? minISO
    const baseDate = parseISODate(baseISO) ?? new Date()
    setViewYear(baseDate.getFullYear())
    setViewMonth(baseDate.getMonth())

    const firstEnabled =
      minISO > todayISO ? minISO : todayISO
    setFocusISO(selectedISO ?? firstEnabled)
    setOpen(true)
  }

  function closeCalendar(returnFocus = false) {
    setOpen(false)
    if (returnFocus) inputRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        inputRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open || !focusISO) return

    const node = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-day="${focusISO}"]`,
    )

    if (node) {
      node.focus()
      setFocusISO(null)
    }
  }, [open, focusISO, viewYear, viewMonth])

  function goToMonth(step: number) {
    const target = new Date(viewYear, viewMonth + step, 1)
    setViewYear(target.getFullYear())
    setViewMonth(target.getMonth())
  }

  function selectDay(iso: string) {
    const date = parseISODate(iso)
    if (!date) return

    onChange(
      `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
    )
    closeCalendar(true)
  }

  function handleGridKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const offset = DAY_OFFSETS[event.key]
    if (!offset) return

    const target = (event.target as HTMLElement).closest<HTMLButtonElement>(
      '[data-day]',
    )
    const iso = target?.dataset.day
    if (!iso) return

    const current = parseISODate(iso)
    if (!current) return

    event.preventDefault()

    const next = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + offset,
      12,
    )
    const nextISO = toISO(next.getFullYear(), next.getMonth(), next.getDate())

    if (nextISO < minISO) return

    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
    setFocusISO(nextISO)
  }

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        id={id}
        name="date"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(maskDateInput(event.target.value))}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault()
            openCalendar()
          }
        }}
        placeholder="DD/MM/AAAA"
        maxLength={10}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        className={inputClasses(hasError, 'pr-11')}
      />

      <button
        type="button"
        onClick={() => (open ? closeCalendar() : openCalendar())}
        aria-label={open ? 'Fechar calendário' : 'Abrir calendário'}
        aria-expanded={open}
        aria-controls={open ? calendarId : undefined}
        aria-haspopup="dialog"
        className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.07] hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none"
      >
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={calendarId}
          role="dialog"
          aria-label="Escolher data"
          aria-modal="false"
          className="absolute top-[calc(100%+8px)] left-0 z-50 w-[19rem] max-w-[calc(100vw-3.5rem)] rounded-2xl border border-white/10 bg-zinc-950/95 p-3 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.95)] ring-1 ring-black/40 backdrop-blur-xl"
        >
          <div className="mb-2 flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => goToMonth(-1)}
              disabled={!canGoPrevious}
              aria-label="Mês anterior"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.07] hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <p
              aria-live="polite"
              className="text-[12.5px] font-semibold tracking-[-0.01em] text-zinc-100"
            >
              {formatMonthYearBR(new Date(viewYear, viewMonth, 1))}
            </p>

            <button
              type="button"
              onClick={() => goToMonth(1)}
              aria-label="Próximo mês"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.07] hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7" aria-hidden="true">
            {WEEKDAYS_SHORT.map((short, index) => (
              <div
                key={short}
                title={WEEKDAYS_LONG[index]}
                className="pb-1 text-center text-[9px] font-bold tracking-wider text-zinc-400 uppercase"
              >
                {short}
              </div>
            ))}
          </div>

          <div
            ref={gridRef}
            role="group"
            aria-label="Dias do mês"
            onKeyDown={handleGridKeyDown}
            className="grid grid-cols-7 gap-y-0.5"
          >
            {cells.map((cell, index) => {
              if (!cell) {
                return <div key={`empty-${index}`} aria-hidden="true" />
              }

              const selected = cell.iso === selectedISO
              const isToday = cell.iso === todayISO

              return (
                <div
                  key={cell.iso}
                  className="flex items-center justify-center"
                >
                  <button
                    type="button"
                    data-day={cell.iso}
                    tabIndex={-1}
                    disabled={cell.disabled}
                    onClick={() => selectDay(cell.iso)}
                    aria-pressed={selected}
                    aria-label={`${formatDateFullBR(
                      new Date(viewYear, viewMonth, cell.day, 12),
                    )}${isToday ? ' (hoje)' : ''}`}
                    aria-current={isToday ? 'date' : undefined}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-medium transition duration-150 focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-1 focus-visible:ring-offset-zinc-950 focus-visible:outline-none ${
                      selected
                        ? 'bg-linear-to-br from-rose-500 to-fuchsia-600 font-bold text-white shadow-[0_6px_16px_-6px_rgba(244,63,94,0.9)]'
                        : cell.disabled
                          ? 'cursor-not-allowed text-zinc-600'
                          : isToday
                            ? 'font-bold text-rose-200 ring-1 ring-rose-400/50 hover:bg-white/[0.08]'
                            : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {cell.day}
                  </button>
                </div>
              )
            })}
          </div>

          <p className="mt-2 border-t border-white/[0.07] pt-2 text-center text-[10px] leading-relaxed text-zinc-400">
            Datas passadas não estão disponíveis.
          </p>
        </div>
      ) : null}
    </div>
  )
}

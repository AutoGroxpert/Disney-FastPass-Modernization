import type { ReactNode } from 'react'
import { Crown, RotateCcw, Sparkles, Ticket, Timer } from 'lucide-react'
import { formatDayLabel, formatTime } from '../lib/clock'

interface HeaderProps {
  parkTime: Date
  activePasses: number
  rerideTokens: number
  onReset: () => void
}

export function Header({ parkTime, activePasses, rerideTokens, onReset }: HeaderProps) {
  return (
    <header className="panel z-30 border-x-0 border-t-0 md:sticky md:top-0">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:gap-4 md:px-6 md:py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-2xl bg-gold-500/15 text-gold-400 ring-1 ring-gold-500/30 md:h-11 md:w-11">
              <Crown size={22} />
            </div>
            <div>
              <p className="text-[11px] tracking-[0.28em] text-gold-400 uppercase">Platinum concierge</p>
              <h1 className="font-display text-3xl leading-none text-cream md:text-4xl">
                Disney FastPass VIP
              </h1>
              <p className="mt-1 text-sm text-mist">{formatDayLabel(parkTime)} · Park time {formatTime(parkTime)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-medium tracking-wide text-gold-300 uppercase">
              <Sparkles size={12} />
              Demo Mode
            </span>
            <button
              type="button"
              data-testid="reset-demo"
              onClick={onReset}
              className="btn-ghost inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm"
            >
              <RotateCcw size={14} />
              Reset Demo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 md:gap-3">
          <SummaryChip icon={<Crown size={16} />} label="Membership" value="Platinum VIP" compactValue="Platinum" />
          <SummaryChip testId="active-passes" count={activePasses} icon={<Ticket size={16} />} label="Active passes" value={`${activePasses} upcoming`} compactValue={`${activePasses} passes`} />
          <SummaryChip testId="reride-tokens" count={rerideTokens} icon={<Timer size={16} />} label="Re-ride tokens" value={`${rerideTokens} remaining`} compactValue={`${rerideTokens} tokens`} />
        </div>
      </div>
    </header>
  )
}

function SummaryChip({
  testId,
  count,
  icon,
  label,
  value,
  compactValue,
}: {
  testId?: string
  count?: number
  icon: ReactNode
  label: string
  value: string
  compactValue: string
}) {
  return (
    <div data-testid={testId} data-count={count} className="flex items-center gap-2 rounded-2xl border border-white/5 bg-navy-950/40 px-2.5 py-2 md:gap-3 md:px-4 md:py-3">
      <span className="hidden text-gold-400 sm:inline">{icon}</span>
      <div className="min-w-0">
        <p className="hidden text-[11px] tracking-[0.18em] text-mist uppercase md:block">{label}</p>
        <p className="truncate text-xs font-medium text-cream md:text-sm">
          <span className="md:hidden">{compactValue}</span>
          <span className="hidden md:inline">{value}</span>
        </p>
      </div>
    </div>
  )
}

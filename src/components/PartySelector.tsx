import { PARTY } from '../data/catalog'

interface PartySelectorProps {
  selectedMemberIds: string[]
  onToggle: (memberId: string) => void
}

export function PartySelector({ selectedMemberIds, onToggle }: PartySelectorProps) {
  return (
    <div>
      <p className="mb-2 text-[11px] tracking-[0.18em] text-mist uppercase">Reserve for</p>
      <div className="flex flex-wrap gap-2">
        {PARTY.map((member) => {
          const active = selectedMemberIds.includes(member.id)
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => onToggle(member.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-sm transition ${
                active
                  ? 'border-gold-500/50 bg-gold-500/12 text-cream'
                  : 'border-white/10 bg-navy-950/40 text-mist'
              }`}
            >
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-navy-950"
                style={{ background: member.color }}
              >
                {member.initials}
              </span>
              <span>{member.name.split(' ')[0]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

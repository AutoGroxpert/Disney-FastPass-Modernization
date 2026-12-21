import { NotebookPen } from 'lucide-react'
import { PARTY } from '../data/catalog'
import { hasGuestNote } from '../lib/guestNotes'
import type { GuestNoteMap } from '../types'

interface PartySelectorProps {
  selectedMemberIds: string[]
  guestNotes: GuestNoteMap
  onToggle: (memberId: string) => void
  onEditNotes: (memberId: string) => void
}

export function PartySelector({ selectedMemberIds, guestNotes, onToggle, onEditNotes }: PartySelectorProps) {
  return (
    <div>
      <p className="mb-2 text-[11px] tracking-[0.18em] text-mist uppercase">Reserve for</p>
      <div className="flex flex-wrap gap-2">
        {PARTY.map((member) => {
          const active = selectedMemberIds.includes(member.id)
          const noted = hasGuestNote(guestNotes[member.id])
          const firstName = member.name.split(' ')[0]
          return (
            <div
              key={member.id}
              data-testid={`party-member-${member.id}`}
              data-has-notes={noted}
              className={`inline-flex items-center rounded-full border text-sm transition ${
                active
                  ? 'border-gold-500/50 bg-gold-500/12 text-cream'
                  : 'border-white/10 bg-navy-950/40 text-mist'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggle(member.id)}
                aria-pressed={active}
                className="inline-flex items-center gap-2 py-1.5 pr-1.5 pl-2.5"
              >
                <span
                  className="relative inline-flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-navy-950"
                  style={{ background: member.color }}
                >
                  {member.initials}
                  {noted ? (
                    <span
                      data-testid={`member-notes-indicator-${member.id}`}
                      title="Has guest notes"
                      className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-sky-300 ring-2 ring-navy-900"
                    />
                  ) : null}
                </span>
                <span>{firstName}</span>
              </button>
              <button
                type="button"
                data-testid={`member-notes-open-${member.id}`}
                onClick={() => onEditNotes(member.id)}
                aria-label={`Guest notes for ${member.name}`}
                title={`Guest notes for ${firstName}`}
                className={`mr-1 rounded-full p-1.5 hover:bg-white/10 ${noted ? 'text-sky-300' : 'text-mist'}`}
              >
                <NotebookPen size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

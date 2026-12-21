import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { PARTY, attractionById, memberById } from '../data/catalog'
import { formatWindow } from '../lib/clock'
import { hasGuestNote, needLabel } from '../lib/guestNotes'
import {
  alreadyBookedMembers,
  findMemberConflicts,
  firstOpenWindow,
  generateWindows,
} from '../lib/schedule'
import type { Attraction, GuestNoteMap, Reservation, TimeWindow } from '../types'

interface ReservationModalProps {
  attraction: Attraction
  parkTime: Date
  reservations: Reservation[]
  defaultMemberIds: string[]
  guestNotes: GuestNoteMap
  existing?: Reservation
  onClose: () => void
  onConfirm: (window: TimeWindow, memberIds: string[]) => void
}

export function ReservationModal({
  attraction,
  parkTime,
  reservations,
  defaultMemberIds,
  guestNotes,
  existing,
  onClose,
  onConfirm,
}: ReservationModalProps) {
  const windows = useMemo(
    () => generateWindows(parkTime, attraction.availability),
    [parkTime, attraction.availability],
  )
  const initialMembers =
    existing?.memberIds ?? (defaultMemberIds.length ? defaultMemberIds : PARTY.map((member) => member.id))
  const [memberIds, setMemberIds] = useState<string[]>(initialMembers)
  const [selectedWindow, setSelectedWindow] = useState<TimeWindow | null>(() =>
    existing
      ? { start: existing.windowStart, end: existing.windowEnd }
      : firstOpenWindow(windows, reservations, initialMembers, attraction.id),
  )

  const bookedMembers = alreadyBookedMembers(reservations, attraction.id, memberIds, existing?.id)
  const conflicts = selectedWindow
    ? findMemberConflicts(reservations, memberIds, selectedWindow, existing?.id, attraction.id)
    : []
  const canConfirm =
    Boolean(selectedWindow) && memberIds.length > 0 && bookedMembers.length === 0 && conflicts.length === 0

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function toggleMember(id: string) {
    setMemberIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-navy-950/70 backdrop-blur-sm">
      <button type="button" className="hidden flex-1 md:block" aria-label="Close reservation" onClick={onClose} />
      <aside
        data-testid="reservation-modal"
        data-mode={existing ? 'reschedule' : 'reserve'}
        role="dialog"
        aria-modal="true"
        aria-label={`${existing ? 'Reschedule' : 'Reserve'} ${attraction.name}`}
        className="slide-over panel flex h-full w-full max-w-xl flex-col border-y-0 border-r-0">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 md:px-6 md:pt-6">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">
              {existing ? 'Reschedule VIP pass' : 'Reserve VIP pass'}
            </p>
            <h2 className="font-display mt-1 text-3xl text-cream">{attraction.name}</h2>
            <p className="mt-1 text-sm text-mist">{attraction.land}</p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost rounded-full p-2" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="gold-line mx-5 my-5 h-px md:mx-6" />

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 md:px-6">
          <section>
            <h3 className="text-sm font-medium text-cream">Return window</h3>
            <p className="mt-1 text-sm text-mist">Choose a one-hour VIP arrival window for this attraction.</p>
            <div className="mt-3 grid gap-2">
              {existing ? (
                <WindowButton
                  window={{ start: existing.windowStart, end: existing.windowEnd }}
                  selected={selectedWindow?.start === existing.windowStart}
                  note="Current window"
                  onSelect={() => setSelectedWindow({ start: existing.windowStart, end: existing.windowEnd })}
                />
              ) : null}
              {windows
                .filter((window) => window.start !== existing?.windowStart)
                .map((window) => {
                  const windowConflicts = findMemberConflicts(
                    reservations,
                    memberIds,
                    window,
                    existing?.id,
                    attraction.id,
                  )
                  const windowBooked = alreadyBookedMembers(
                    reservations,
                    attraction.id,
                    memberIds,
                    existing?.id,
                  )
                  const note = windowBooked.length
                    ? 'Already booked for this attraction'
                    : windowConflicts.length
                      ? 'Conflicts with another pass'
                      : 'Open for Platinum guests'
                  return (
                    <WindowButton
                      key={window.start}
                      window={window}
                      selected={selectedWindow?.start === window.start}
                      note={note}
                      warn={windowBooked.length > 0 || windowConflicts.length > 0}
                      onSelect={() => setSelectedWindow(window)}
                    />
                  )
                })}
            </div>
          </section>

          <section className="mt-6">
            <h3 className="text-sm font-medium text-cream">Party members</h3>
            <div className="mt-3 grid gap-2">
              {PARTY.map((member) => {
                const active = memberIds.includes(member.id)
                const note = guestNotes[member.id]
                return (
                  <button
                    key={member.id}
                    type="button"
                    data-testid={`modal-member-${member.id}`}
                    aria-pressed={active}
                    onClick={() => toggleMember(member.id)}
                    className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left ${
                      active ? 'border-gold-500/40 bg-gold-500/10' : 'border-white/10 bg-navy-950/40'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-navy-950"
                        style={{ background: member.color }}
                      >
                        {member.initials}
                      </span>
                      <span>
                        <span className="block text-sm text-cream">{member.name}</span>
                        <span className="block text-xs text-mist">{member.role}</span>
                        {active && hasGuestNote(note) ? (
                          <span data-testid={`modal-member-notes-${member.id}`} className="mt-1.5 block">
                            {note.text ? (
                              <span className="block text-xs text-sky-200">“{note.text}”</span>
                            ) : null}
                            {note.needs.length ? (
                              <span className="mt-1 flex flex-wrap gap-1">
                                {note.needs.map((need) => (
                                  <span
                                    key={need}
                                    data-testid={`modal-member-need-${member.id}-${need}`}
                                    className="rounded-full bg-sky-400/15 px-2 py-0.5 text-[10px] text-sky-200 ring-1 ring-sky-300/25"
                                  >
                                    {needLabel(need)}
                                  </span>
                                ))}
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="text-xs text-gold-300">{active ? 'Included' : 'Add'}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {bookedMembers.length > 0 ? (
            <Notice testId="notice-already-booked">
              Already booked for {bookedMembers.map((id) => memberById(id)?.name ?? id).join(', ')}. Remove those
              guests or manage the existing pass in My Passes.
            </Notice>
          ) : null}

          {conflicts.length > 0 && bookedMembers.length === 0 ? (
            <Notice testId="notice-time-conflict">
              Time conflict for{' '}
              {conflicts
                .map((conflict) => {
                  const ride = attractionById(conflict.reservation.attractionId)?.name ?? 'another attraction'
                  return `${memberById(conflict.memberId)?.name ?? conflict.memberId} (${ride})`
                })
                .join(', ')}
              . Pick another window or adjust the party.
            </Notice>
          ) : null}

          {memberIds.length === 0 ? <Notice testId="notice-no-members">Select at least one party member.</Notice> : null}
        </div>

        <div className="flex gap-3 border-t border-white/5 px-5 py-4 md:px-6">
          <button
            type="button"
            data-testid="reservation-cancel"
            onClick={onClose}
            className="btn-ghost flex-1 rounded-2xl px-4 py-3 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="reservation-confirm"
            disabled={!canConfirm || !selectedWindow}
            onClick={() => selectedWindow && onConfirm(selectedWindow, memberIds)}
            className="btn-gold flex-1 rounded-2xl px-4 py-3 text-sm font-semibold whitespace-nowrap"
          >
            {existing ? 'Save window' : 'Confirm'}
          </button>
        </div>
      </aside>
    </div>
  )
}

function WindowButton({
  window,
  selected,
  note,
  warn = false,
  onSelect,
}: {
  window: TimeWindow
  selected: boolean
  note: string
  warn?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      data-testid="window-option"
      data-window-start={window.start}
      data-warn={warn}
      aria-pressed={selected}
      onClick={onSelect}
      className={`rounded-2xl border px-4 py-3 text-left ${
        selected ? 'border-gold-500/50 bg-gold-500/10' : 'border-white/10 bg-navy-950/40'
      }`}
    >
      <span className="block text-sm font-medium text-cream">{formatWindow(window.start, window.end)}</span>
      <span className={`mt-1 block text-xs ${warn ? 'text-amber-200' : 'text-mist'}`}>{note}</span>
    </button>
  )
}

function Notice({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <div data-testid={testId} role="alert" className="mt-4 rounded-2xl bg-amber-400/10 px-4 py-3 text-sm text-amber-100 ring-1 ring-amber-300/20">
      {children}
    </div>
  )
}

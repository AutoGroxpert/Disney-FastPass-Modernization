import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { ACCESSIBILITY_NEEDS, GUEST_NOTES_MAX } from '../lib/guestNotes'
import type { AccessibilityNeed, GuestNote, PartyMember } from '../types'

interface GuestNotesDialogProps {
  member: PartyMember
  note?: GuestNote
  onClose: () => void
  onSave: (note: GuestNote) => void
}

export function GuestNotesDialog({ member, note, onClose, onSave }: GuestNotesDialogProps) {
  const [text, setText] = useState(note?.text ?? '')
  const [needs, setNeeds] = useState<AccessibilityNeed[]>(note?.needs ?? [])
  const overLimit = text.length > GUEST_NOTES_MAX

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function toggleNeed(id: AccessibilityNeed) {
    setNeeds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
      <div
        data-testid="guest-notes-dialog"
        data-member-id={member.id}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guest-notes-title"
        className="panel w-full max-w-md rounded-3xl p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">Guest notes</p>
            <h2 id="guest-notes-title" className="font-display mt-1 text-3xl text-cream">
              {member.name}
            </h2>
            <p className="mt-1 text-sm text-mist">Shared with the concierge whenever this guest is booked.</p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost rounded-full p-2" aria-label="Close guest notes">
            <X size={16} />
          </button>
        </div>

        <label htmlFor="guest-notes-input" className="mt-5 block text-sm font-medium text-cream">
          Notes
        </label>
        <textarea
          id="guest-notes-input"
          data-testid="guest-notes-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          aria-invalid={overLimit}
          aria-describedby="guest-notes-counter"
          placeholder="e.g. Confirm height before thrill rides"
          className="mt-2 w-full rounded-2xl border border-white/10 bg-navy-950/60 px-3 py-2 text-sm text-cream placeholder:text-mist/60 focus:border-gold-500/50 focus:outline-none"
        />
        <div className="mt-1 flex items-center justify-between gap-3 text-xs">
          {overLimit ? (
            <span data-testid="guest-notes-error" role="alert" className="text-amber-200">
              Notes must be {GUEST_NOTES_MAX} characters or fewer.
            </span>
          ) : (
            <span />
          )}
          <span
            id="guest-notes-counter"
            data-testid="guest-notes-counter"
            data-over={overLimit}
            className={overLimit ? 'font-semibold text-amber-200' : 'text-mist'}
          >
            {text.length}/{GUEST_NOTES_MAX}
          </span>
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-cream">Accessibility needs</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {ACCESSIBILITY_NEEDS.map((need) => {
              const checked = needs.includes(need.id)
              return (
                <label
                  key={need.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-2xl border px-3 py-2 text-sm ${
                    checked ? 'border-gold-500/50 bg-gold-500/10 text-cream' : 'border-white/10 bg-navy-950/40 text-mist'
                  }`}
                >
                  <input
                    type="checkbox"
                    data-testid={`guest-need-${need.id}`}
                    checked={checked}
                    onChange={() => toggleNeed(need.id)}
                    className="accent-gold-500"
                  />
                  {need.label}
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            data-testid="guest-notes-cancel"
            onClick={onClose}
            className="btn-ghost flex-1 rounded-2xl px-4 py-3 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="guest-notes-save"
            disabled={overLimit}
            onClick={() => onSave({ text: text.trim(), needs })}
            className="btn-gold flex-1 rounded-2xl px-4 py-3 text-sm font-semibold"
          >
            Save notes
          </button>
        </div>
      </div>
    </div>
  )
}

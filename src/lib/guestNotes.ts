import type { AccessibilityNeed, GuestNote, GuestNoteMap } from '../types'

export const GUEST_NOTES_MAX = 200

export const ACCESSIBILITY_NEEDS: { id: AccessibilityNeed; label: string }[] = [
  { id: 'mobility', label: 'Wheelchair / ECV' },
  { id: 'height', label: 'Height check' },
  { id: 'sensory', label: 'Sensory-friendly' },
  { id: 'dietary', label: 'Dietary' },
]

const NEED_IDS = new Set<string>(ACCESSIBILITY_NEEDS.map((need) => need.id))

export function needLabel(id: AccessibilityNeed): string {
  return ACCESSIBILITY_NEEDS.find((need) => need.id === id)?.label ?? id
}

export function hasGuestNote(note: GuestNote | undefined): note is GuestNote {
  return Boolean(note && (note.text.length > 0 || note.needs.length > 0))
}

export function normalizeGuestNotes(value: unknown): GuestNoteMap {
  if (!value || typeof value !== 'object') return {}
  const next: GuestNoteMap = {}
  for (const [memberId, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue
    const { text, needs } = raw as Partial<GuestNote>
    const note: GuestNote = {
      text: typeof text === 'string' ? text.trim().slice(0, GUEST_NOTES_MAX) : '',
      needs: Array.isArray(needs) ? needs.filter((need): need is AccessibilityNeed => NEED_IDS.has(need)) : [],
    }
    if (hasGuestNote(note)) next[memberId] = note
  }
  return next
}

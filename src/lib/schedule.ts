import type { Attraction, Availability, Reservation, TimeWindow } from '../types'
import { addMinutes, roundUpToHalfHour, windowsOverlap } from './clock'

export function generateWindows(now: Date, availability: Availability): TimeWindow[] {
  if (availability === 'sold-out') return []
  const first = roundUpToHalfHour(addMinutes(now, 28))
  const count = availability === 'limited' ? 3 : 5
  return Array.from({ length: count }, (_, index) => {
    const start = addMinutes(first, index * 45)
    const end = addMinutes(start, 60)
    return { start: start.toISOString(), end: end.toISOString() }
  })
}

export function nextVipWindow(now: Date, attraction: Attraction): TimeWindow | null {
  return generateWindows(now, attraction.availability)[0] ?? null
}

export function upcomingReservations(reservations: Reservation[]): Reservation[] {
  return reservations
    .filter((item) => item.status === 'upcoming')
    .sort((a, b) => a.windowStart.localeCompare(b.windowStart))
}

export function redeemedReservations(reservations: Reservation[]): Reservation[] {
  return reservations
    .filter((item) => item.status === 'redeemed')
    .sort((a, b) => (b.redeemedAt ?? b.windowStart).localeCompare(a.redeemedAt ?? a.windowStart))
}

export function findMemberConflicts(
  reservations: Reservation[],
  memberIds: string[],
  window: TimeWindow,
  excludeId?: string,
  ignoreAttractionId?: string,
): { memberId: string; reservation: Reservation }[] {
  const conflicts: { memberId: string; reservation: Reservation }[] = []
  for (const reservation of upcomingReservations(reservations)) {
    if (reservation.id === excludeId) continue
    if (ignoreAttractionId && reservation.attractionId === ignoreAttractionId) continue
    if (!windowsOverlap(reservation.windowStart, reservation.windowEnd, window.start, window.end)) continue
    for (const memberId of memberIds) {
      if (reservation.memberIds.includes(memberId)) {
        conflicts.push({ memberId, reservation })
      }
    }
  }
  return conflicts
}

export function firstOpenWindow(
  windows: TimeWindow[],
  reservations: Reservation[],
  memberIds: string[],
  attractionId: string,
  excludeId?: string,
): TimeWindow | null {
  return (
    windows.find((window) => {
      const booked = alreadyBookedMembers(reservations, attractionId, memberIds, excludeId)
      const conflicts = findMemberConflicts(reservations, memberIds, window, excludeId, attractionId)
      return booked.length === 0 && conflicts.length === 0
    }) ??
    windows[0] ??
    null
  )
}

export function nextOpenRerideWindow(
  now: Date,
  reservations: Reservation[],
  memberIds: string[],
): TimeWindow {
  for (let offset = 10; offset <= 180; offset += 10) {
    const start = new Date(now.getTime() + offset * 60_000)
    const end = new Date(start.getTime() + 40 * 60_000)
    const window = { start: start.toISOString(), end: end.toISOString() }
    if (findMemberConflicts(reservations, memberIds, window).length === 0) return window
  }
  const start = new Date(now.getTime() + 10 * 60_000)
  const end = new Date(start.getTime() + 40 * 60_000)
  return { start: start.toISOString(), end: end.toISOString() }
}

export function alreadyBookedMembers(
  reservations: Reservation[],
  attractionId: string,
  memberIds: string[],
  excludeId?: string,
): string[] {
  const booked = new Set<string>()
  for (const reservation of upcomingReservations(reservations)) {
    if (reservation.id === excludeId) continue
    if (reservation.attractionId !== attractionId) continue
    for (const memberId of memberIds) {
      if (reservation.memberIds.includes(memberId)) booked.add(memberId)
    }
  }
  return [...booked]
}

export function createReservationId(): string {
  return `vip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

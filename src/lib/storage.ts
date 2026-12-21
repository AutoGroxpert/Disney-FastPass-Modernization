import { PARTY } from '../data/catalog'
import type { DemoState, ParkFlagMap, ParkId, Reservation } from '../types'
import { atTodayTime, demoAnchorFor } from './clock'
import { normalizeGuestNotes } from './guestNotes'

const STORAGE_KEY = 'disney-fastpass-vip-demo-v1'

function seedReservations(demoNow: Date): Reservation[] {
  const redeemedStart = atTodayTime(demoNow, 9, 30)
  const redeemedEnd = atTodayTime(demoNow, 10, 30)
  const spaceStart = atTodayTime(demoNow, 11, 15)
  const spaceEnd = atTodayTime(demoNow, 12, 15)
  const hauntedStart = atTodayTime(demoNow, 14, 0)
  const hauntedEnd = atTodayTime(demoNow, 15, 0)

  return [
    {
      id: 'seed-jungle',
      attractionId: 'mk-jungle',
      parkId: 'mk',
      windowStart: redeemedStart.toISOString(),
      windowEnd: redeemedEnd.toISOString(),
      memberIds: PARTY.map((member) => member.id),
      status: 'redeemed',
      createdAt: atTodayTime(demoNow, 8, 50).toISOString(),
      redeemedAt: atTodayTime(demoNow, 9, 41).toISOString(),
      source: 'vip',
    },
    {
      id: 'seed-space',
      attractionId: 'mk-space',
      parkId: 'mk',
      windowStart: spaceStart.toISOString(),
      windowEnd: spaceEnd.toISOString(),
      memberIds: PARTY.map((member) => member.id),
      status: 'upcoming',
      createdAt: atTodayTime(demoNow, 9, 5).toISOString(),
      source: 'vip',
    },
    {
      id: 'seed-haunted',
      attractionId: 'mk-haunted',
      parkId: 'mk',
      windowStart: hauntedStart.toISOString(),
      windowEnd: hauntedEnd.toISOString(),
      memberIds: ['alex', 'jordan', 'maya'],
      status: 'upcoming',
      createdAt: atTodayTime(demoNow, 9, 12).toISOString(),
      source: 'vip',
    },
  ]
}

const PARK_IDS: ParkId[] = ['mk', 'epcot', 'hs', 'ak']

function parkFlags(value: boolean): ParkFlagMap {
  return { mk: value, epcot: value, hs: value, ak: value }
}

function normalizeParkFlags(value: unknown, fallback: boolean): ParkFlagMap {
  if (typeof value === 'boolean') return parkFlags(value)
  const next = parkFlags(fallback)
  if (!value || typeof value !== 'object') return next
  for (const parkId of PARK_IDS) {
    const flag = (value as Record<string, unknown>)[parkId]
    if (typeof flag === 'boolean') next[parkId] = flag
  }
  return next
}

export function createSeedState(realNow = new Date()): DemoState {
  const demoNow = demoAnchorFor(realNow)
  return {
    version: 1,
    selectedParkId: 'mk',
    selectedMemberIds: PARTY.map((member) => member.id),
    reservations: seedReservations(demoNow),
    rerideTokens: 3,
    loungeCheckedIn: parkFlags(false),
    viewingReserved: parkFlags(true),
    guestNotes: {},
    clockAnchorReal: realNow.getTime(),
    clockAnchorDemo: demoNow.getTime(),
  }
}

function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== 'object') return false
  const state = value as DemoState
  return (
    state.version === 1 &&
    Array.isArray(state.selectedMemberIds) &&
    Array.isArray(state.reservations) &&
    typeof state.rerideTokens === 'number' &&
    typeof state.clockAnchorReal === 'number' &&
    typeof state.clockAnchorDemo === 'number'
  )
}

export function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedState()
    const parsed: unknown = JSON.parse(raw)
    if (!isDemoState(parsed)) return createSeedState()
    return {
      ...parsed,
      loungeCheckedIn: normalizeParkFlags(parsed.loungeCheckedIn, false),
      viewingReserved: normalizeParkFlags(parsed.viewingReserved, true),
      guestNotes: normalizeGuestNotes(parsed.guestNotes),
    }
  } catch {
    return createSeedState()
  }
}

export function saveDemoState(state: DemoState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function resetDemoState(): DemoState {
  const next = createSeedState()
  saveDemoState(next)
  return next
}

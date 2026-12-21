export type ParkId = 'mk' | 'epcot' | 'hs' | 'ak'
export type Thrill = 'gentle' | 'moderate' | 'thrill'
export type Availability = 'available' | 'limited' | 'sold-out'
export type PassStatus = 'upcoming' | 'redeemed'
export type PassSource = 'vip' | 'reride'
export type AppView = 'attractions' | 'passes' | 'itinerary'
export type WaitFilter = 'all' | 'under-30' | '30-60' | 'over-60'
export type AvailabilityFilter = 'all' | Availability

export interface Park {
  id: ParkId
  name: string
  shortName: string
  tagline: string
  lounge: string
  viewing: string
  viewingTime: string
}

export interface PartyMember {
  id: string
  name: string
  role: string
  initials: string
  color: string
}

export interface Attraction {
  id: string
  parkId: ParkId
  name: string
  land: string
  standbyMinutes: number
  thrill: Thrill
  vipPriority: boolean
  availability: Availability
  height: string
  description: string
}

export interface TimeWindow {
  start: string
  end: string
}

export interface Reservation {
  id: string
  attractionId: string
  parkId: ParkId
  windowStart: string
  windowEnd: string
  memberIds: string[]
  status: PassStatus
  createdAt: string
  redeemedAt?: string
  source: PassSource
}

export type ParkFlagMap = Record<ParkId, boolean>

export type AccessibilityNeed = 'mobility' | 'height' | 'sensory' | 'dietary'

export interface GuestNote {
  text: string
  needs: AccessibilityNeed[]
}

export type GuestNoteMap = Record<string, GuestNote>

export interface DemoState {
  version: 1
  selectedParkId: ParkId
  selectedMemberIds: string[]
  reservations: Reservation[]
  rerideTokens: number
  loungeCheckedIn: ParkFlagMap
  viewingReserved: ParkFlagMap
  guestNotes: GuestNoteMap
  clockAnchorReal: number
  clockAnchorDemo: number
}

export interface ToastMessage {
  id: string
  title: string
  detail?: string
  tone: 'gold' | 'success' | 'warn'
}

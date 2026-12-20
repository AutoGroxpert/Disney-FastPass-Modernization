import { attractionById, parkById } from '../data/catalog'
import { atTodayTime, formatTime, formatWindow } from '../lib/clock'
import { upcomingReservations } from '../lib/schedule'
import type { DemoState, ParkId } from '../types'
import { PartyAvatars } from './PartyAvatars'

interface ItineraryViewProps {
  state: DemoState
  parkTime: Date
  parkId: ParkId
  onCheckInLounge: () => void
  onToggleViewing: () => void
}

interface ItineraryItem {
  id: string
  time: string
  sort: number
  title: string
  detail: string
  memberIds?: string[]
  kind: 'pass' | 'perk'
}

export function ItineraryView({
  state,
  parkTime,
  parkId,
  onCheckInLounge,
  onToggleViewing,
}: ItineraryViewProps) {
  const park = parkById(parkId)
  const loungeCheckedIn = state.loungeCheckedIn[parkId]
  const viewingReserved = state.viewingReserved[parkId]
  const items = buildItinerary(state, parkId, parkTime)

  return (
    <section className="grid gap-5 lg:grid-cols-[1.3fr_0.9fr]">
      <div className="panel rounded-3xl p-5 md:p-6">
        <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">Day itinerary</p>
        <h2 className="font-display mt-1 text-3xl text-cream">{park.name}</h2>
        <p className="mt-2 text-sm text-mist">{park.tagline}</p>
        <ol data-testid="itinerary-list" className="mt-6 space-y-4">
          {items.map((item) => (
            <li
              key={item.id}
              data-testid={`itinerary-item-${item.id}`}
              data-kind={item.kind}
              className="grid grid-cols-[72px_1fr] gap-4"
            >
              <p className="pt-1 text-sm text-gold-300">{item.time}</p>
              <div className="rounded-2xl border border-white/5 bg-navy-950/35 px-4 py-3">
                <p className="text-sm font-medium text-cream">{item.title}</p>
                <p className="mt-1 text-sm text-mist">{item.detail}</p>
                {item.memberIds ? (
                  <div className="mt-3">
                    <PartyAvatars memberIds={item.memberIds} size="sm" />
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-4">
        <article className="panel rounded-3xl p-5">
          <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">VIP lounge</p>
          <h3 className="font-display mt-1 text-2xl text-cream">{park.lounge}</h3>
          <p className="mt-2 text-sm leading-6 text-mist">
            Private seating, chilled towels, and a dedicated concierge. Access opens at 2:00 PM for Platinum guests.
          </p>
          <p className="mt-3 text-sm text-cream">
            Status: {loungeCheckedIn ? 'Checked in' : parkTime.getHours() >= 14 ? 'Ready for arrival' : 'Reserved'}
          </p>
          <button
            type="button"
            data-testid="lounge-check-in"
            onClick={onCheckInLounge}
            disabled={loungeCheckedIn}
            className="btn-gold mt-4 rounded-full px-4 py-2 text-sm font-semibold"
          >
            {loungeCheckedIn ? 'Lounge check-in complete' : 'Check in to lounge'}
          </button>
        </article>

        <article className="panel rounded-3xl p-5">
          <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">Reserved viewing</p>
          <h3 className="font-display mt-1 text-2xl text-cream">{park.viewing}</h3>
          <p className="mt-2 text-sm text-mist">Showtime {formatShowtime(park.viewingTime)} · party of {state.selectedMemberIds.length}</p>
          <p className="mt-3 text-sm text-cream">
            Status: {viewingReserved ? 'Section held' : 'Released'}
          </p>
          <button type="button" data-testid="viewing-toggle" onClick={onToggleViewing} className="btn-ghost mt-4 rounded-full px-4 py-2 text-sm">
            {viewingReserved ? 'Release viewing hold' : 'Restore reserved viewing'}
          </button>
        </article>

        <article className="panel rounded-3xl p-5">
          <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">Instant re-ride</p>
          <h3 className="font-display mt-1 text-2xl text-cream">{state.rerideTokens} tokens remaining</h3>
          <p className="mt-2 text-sm leading-6 text-mist">
            After a redeemed thrill or moderate attraction, spend a token from My Passes to open a short VIP return
            for the same party.
          </p>
        </article>
      </div>
    </section>
  )
}

function buildItinerary(state: DemoState, parkId: ParkId, parkTime: Date): ItineraryItem[] {
  const park = parkById(parkId)
  const items: ItineraryItem[] = []

  for (const reservation of state.reservations.filter((item) => item.parkId === parkId)) {
    const attraction = attractionById(reservation.attractionId)
    const start = new Date(reservation.windowStart)
    items.push({
      id: reservation.id,
      time: formatTime(start),
      sort: start.getTime(),
      title: attraction?.name ?? 'VIP attraction',
      detail:
        reservation.status === 'redeemed'
          ? `Redeemed · ${formatWindow(reservation.windowStart, reservation.windowEnd)}`
          : `VIP return ${formatWindow(reservation.windowStart, reservation.windowEnd)}`,
      memberIds: reservation.memberIds,
      kind: 'pass',
    })
  }

  const loungeTime = atTodayTime(parkTime, 14, 0)
  items.push({
    id: 'lounge',
    time: formatTime(loungeTime),
    sort: loungeTime.getTime(),
    title: park.lounge,
    detail: state.loungeCheckedIn[parkId] ? 'Checked in with concierge' : 'Reserved lounge access',
    kind: 'perk',
  })

  if (state.viewingReserved[parkId]) {
    const [hours, minutes] = park.viewingTime.split(':').map(Number)
    const viewing = atTodayTime(parkTime, hours ?? 21, minutes ?? 0)
    items.push({
      id: 'viewing',
      time: formatTime(viewing),
      sort: viewing.getTime(),
      title: 'Reserved viewing',
      detail: park.viewing,
      memberIds: state.selectedMemberIds,
      kind: 'perk',
    })
  }

  if (items.filter((item) => item.kind === 'pass').length === 0 && upcomingReservations(state.reservations).length === 0) {
    items.unshift({
      id: 'empty',
      time: formatTime(parkTime),
      sort: parkTime.getTime() - 1,
      title: 'No VIP returns yet',
      detail: 'Reserve attractions to build today’s itinerary.',
      kind: 'perk',
    })
  }

  return items.sort((a, b) => a.sort - b.sort)
}

function formatShowtime(value: string): string {
  const [hours, minutes] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(hours ?? 21, minutes ?? 0, 0, 0)
  return formatTime(date)
}

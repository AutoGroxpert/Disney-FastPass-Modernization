import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { landsForPark } from '../data/catalog'
import { formatWindow } from '../lib/clock'
import { alreadyBookedMembers, nextVipWindow } from '../lib/schedule'
import type {
  Attraction,
  AvailabilityFilter,
  ParkId,
  Reservation,
  WaitFilter,
} from '../types'

interface AttractionBoardProps {
  parkId: ParkId
  parkTime: Date
  attractions: Attraction[]
  reservations: Reservation[]
  selectedMemberIds: string[]
  search: string
  land: string
  waitFilter: WaitFilter
  availabilityFilter: AvailabilityFilter
  onSearch: (value: string) => void
  onLand: (value: string) => void
  onWaitFilter: (value: WaitFilter) => void
  onAvailabilityFilter: (value: AvailabilityFilter) => void
  onReserve: (attraction: Attraction) => void
  onViewPasses: () => void
}

export function AttractionBoard({
  parkId,
  parkTime,
  attractions,
  reservations,
  selectedMemberIds,
  search,
  land,
  waitFilter,
  availabilityFilter,
  onSearch,
  onLand,
  onWaitFilter,
  onAvailabilityFilter,
  onReserve,
  onViewPasses,
}: AttractionBoardProps) {
  const lands = landsForPark(parkId)
  const filtered = attractions.filter((attraction) => {
    const query = search.trim().toLowerCase()
    const matchesQuery =
      !query ||
      attraction.name.toLowerCase().includes(query) ||
      attraction.land.toLowerCase().includes(query)
    const matchesLand = land === 'all' || attraction.land === land
    const matchesWait =
      waitFilter === 'all' ||
      (waitFilter === 'under-30' && attraction.standbyMinutes < 30) ||
      (waitFilter === '30-60' && attraction.standbyMinutes >= 30 && attraction.standbyMinutes <= 60) ||
      (waitFilter === 'over-60' && attraction.standbyMinutes > 60)
    const matchesAvailability =
      availabilityFilter === 'all' || attraction.availability === availabilityFilter
    return matchesQuery && matchesLand && matchesWait && matchesAvailability
  })

  return (
    <section className="space-y-4">
      <div className="panel rounded-3xl p-4 md:p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <label className="relative md:col-span-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mist" />
            <input
              data-testid="attraction-search"
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Search attractions"
              className="w-full rounded-2xl border border-white/10 bg-navy-950/50 py-2.5 pr-3 pl-9 text-sm text-cream outline-none placeholder:text-mist"
            />
          </label>
          <select
            value={land}
            onChange={(event) => onLand(event.target.value)}
            className="rounded-2xl border border-white/10 bg-navy-950/50 px-3 py-2.5 text-sm text-cream"
          >
            <option value="all">All lands</option>
            {lands.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={waitFilter}
            onChange={(event) => onWaitFilter(event.target.value as WaitFilter)}
            className="rounded-2xl border border-white/10 bg-navy-950/50 px-3 py-2.5 text-sm text-cream"
          >
            <option value="all">Any standby wait</option>
            <option value="under-30">Under 30 min</option>
            <option value="30-60">30–60 min</option>
            <option value="over-60">Over 60 min</option>
          </select>
          <select
            value={availabilityFilter}
            onChange={(event) => onAvailabilityFilter(event.target.value as AvailabilityFilter)}
            className="rounded-2xl border border-white/10 bg-navy-950/50 px-3 py-2.5 text-sm text-cream"
          >
            <option value="all">Any VIP availability</option>
            <option value="available">Available</option>
            <option value="limited">Limited</option>
            <option value="sold-out">Sold out</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel rounded-3xl p-8 text-center text-mist">
          No attractions match those filters. Try another land or clear the search.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((attraction) => {
            const window = nextVipWindow(parkTime, attraction)
            const bookedMembers = alreadyBookedMembers(reservations, attraction.id, selectedMemberIds)
            const fullyBooked = bookedMembers.length === selectedMemberIds.length && selectedMemberIds.length > 0
            const booked = reservations.some(
              (reservation) =>
                reservation.status === 'upcoming' && reservation.attractionId === attraction.id,
            )
            return (
              <article
                key={attraction.id}
                data-testid={`attraction-card-${attraction.id}`}
                className="panel card-lift rounded-3xl p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] tracking-[0.18em] text-gold-400 uppercase">{attraction.land}</p>
                    <h3 className="font-display mt-1 text-2xl text-cream">{attraction.name}</h3>
                    <p className="mt-2 text-sm leading-6 text-mist">{attraction.description}</p>
                  </div>
                  <AvailabilityBadge availability={attraction.availability} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Tag>{thrillLabel(attraction.thrill)}</Tag>
                  <Tag>{attraction.land}</Tag>
                  {attraction.vipPriority ? <Tag gold>VIP priority</Tag> : null}
                  <Tag>{attraction.height}</Tag>
                  {booked ? <Tag gold>In wallet</Tag> : null}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-navy-950/45 px-4 py-3">
                    <p className="text-[11px] tracking-[0.16em] text-mist uppercase">Standby</p>
                    <p className="mt-1 text-2xl font-medium text-cream">{attraction.standbyMinutes} min</p>
                  </div>
                  <div className="rounded-2xl bg-gold-500/8 px-4 py-3 ring-1 ring-gold-500/15">
                    <p className="text-[11px] tracking-[0.16em] text-gold-300 uppercase">VIP return</p>
                    <p className="mt-1 text-lg font-medium text-cream">
                      {window ? formatWindow(window.start, window.end) : 'Unavailable'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="attraction-reserve"
                  disabled={attraction.availability === 'sold-out'}
                  onClick={() => (fullyBooked ? onViewPasses() : onReserve(attraction))}
                  className="btn-gold mt-4 w-full rounded-2xl px-4 py-3 text-sm font-semibold"
                >
                  {attraction.availability === 'sold-out'
                    ? 'VIP allocation filled'
                    : fullyBooked
                      ? 'View pass in wallet'
                      : 'Reserve VIP Pass'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

function Tag({ children, gold = false }: { children: ReactNode; gold?: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs ${
        gold ? 'bg-gold-500/15 text-gold-300' : 'bg-white/5 text-mist'
      }`}
    >
      {children}
    </span>
  )
}

function AvailabilityBadge({ availability }: { availability: Attraction['availability'] }) {
  const label =
    availability === 'available' ? 'Available' : availability === 'limited' ? 'Limited' : 'Sold out'
  const tone =
    availability === 'available'
      ? 'bg-emerald-400/15 text-emerald-300'
      : availability === 'limited'
        ? 'bg-amber-400/15 text-amber-200'
        : 'bg-rose-400/15 text-rose-200'
  return <span className={`rounded-full px-2.5 py-1 text-xs ${tone}`}>{label}</span>
}

function thrillLabel(thrill: Attraction['thrill']): string {
  if (thrill === 'thrill') return 'Thrill'
  if (thrill === 'moderate') return 'Moderate'
  return 'Gentle'
}

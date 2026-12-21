import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CalendarDays, MapPinned, Ticket } from 'lucide-react'
import { AttractionBoard } from './components/AttractionBoard'
import { GuestNotesDialog } from './components/GuestNotesDialog'
import { Header } from './components/Header'
import { ItineraryView } from './components/ItineraryView'
import { ParkSwitcher } from './components/ParkSwitcher'
import { PartySelector } from './components/PartySelector'
import { PassWallet } from './components/PassWallet'
import { ReservationModal } from './components/ReservationModal'
import { ToastStack } from './components/ToastStack'
import { ATTRACTIONS, attractionById, memberById, parkById } from './data/catalog'
import { currentDemoTime } from './lib/clock'
import { hasGuestNote } from './lib/guestNotes'
import { createReservationId, nextOpenRerideWindow, upcomingReservations } from './lib/schedule'
import { loadDemoState, resetDemoState, saveDemoState } from './lib/storage'
import type {
  AppView,
  Attraction,
  AvailabilityFilter,
  DemoState,
  GuestNote,
  Reservation,
  TimeWindow,
  ToastMessage,
  WaitFilter,
} from './types'

export default function App() {
  const [state, setState] = useState<DemoState>(() => loadDemoState())
  const [nowTick, setNowTick] = useState(() => Date.now())
  const [view, setView] = useState<AppView>('attractions')
  const [search, setSearch] = useState('')
  const [land, setLand] = useState('all')
  const [waitFilter, setWaitFilter] = useState<WaitFilter>('all')
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('all')
  const [reserveTarget, setReserveTarget] = useState<Attraction | null>(null)
  const [rescheduleTarget, setRescheduleTarget] = useState<Reservation | null>(null)
  const [expandedPassId, setExpandedPassId] = useState<string | null>('seed-space')
  const [scanningId, setScanningId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [confirmReset, setConfirmReset] = useState(false)
  const [notesMemberId, setNotesMemberId] = useState<string | null>(null)

  const parkTime = useMemo(
    () => currentDemoTime(state.clockAnchorReal, state.clockAnchorDemo, nowTick),
    [state.clockAnchorReal, state.clockAnchorDemo, nowTick],
  )
  const park = parkById(state.selectedParkId)
  const parkAttractions = ATTRACTIONS.filter((item) => item.parkId === state.selectedParkId)
  const activePasses = upcomingReservations(state.reservations).length

  useEffect(() => {
    saveDemoState(state)
  }, [state])

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (view === 'passes' && expandedPassId) {
      const timer = window.setTimeout(() => {
        document.getElementById(`pass-${expandedPassId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 60)
      return () => window.clearTimeout(timer)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [view, expandedPassId])

  function pushToast(title: string, detail?: string, tone: ToastMessage['tone'] = 'gold') {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((current) => [...current, { id, title, detail, tone }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 3200)
  }

  function updateState(updater: (current: DemoState) => DemoState) {
    setState((current) => updater(current))
  }

  function toggleMember(memberId: string) {
    updateState((current) => {
      const selected = current.selectedMemberIds.includes(memberId)
      if (selected && current.selectedMemberIds.length === 1) return current
      return {
        ...current,
        selectedMemberIds: selected
          ? current.selectedMemberIds.filter((id) => id !== memberId)
          : [...current.selectedMemberIds, memberId],
      }
    })
  }

  function saveGuestNote(memberId: string, note: GuestNote) {
    const name = memberById(memberId)?.name ?? memberId
    const keep = hasGuestNote(note)
    updateState((current) => {
      const guestNotes = { ...current.guestNotes }
      if (keep) guestNotes[memberId] = note
      else delete guestNotes[memberId]
      return { ...current, guestNotes }
    })
    setNotesMemberId(null)
    if (keep) pushToast('Guest notes saved', `The concierge will see ${name}’s notes when booking.`, 'success')
    else pushToast('Guest notes cleared', `${name} no longer has guest notes.`, 'warn')
  }

  function confirmReservation(window: TimeWindow, memberIds: string[]) {
    if (!reserveTarget && !rescheduleTarget) return

    if (rescheduleTarget) {
      updateState((current) => ({
        ...current,
        reservations: current.reservations.map((reservation) =>
          reservation.id === rescheduleTarget.id
            ? {
                ...reservation,
                windowStart: window.start,
                windowEnd: window.end,
                memberIds,
              }
            : reservation,
        ),
      }))
      pushToast('Pass rescheduled', `${attractionById(rescheduleTarget.attractionId)?.name} now returns later.`, 'success')
      setRescheduleTarget(null)
      setView('passes')
      return
    }

    if (!reserveTarget) return
    const reservation: Reservation = {
      id: createReservationId(),
      attractionId: reserveTarget.id,
      parkId: reserveTarget.parkId,
      windowStart: window.start,
      windowEnd: window.end,
      memberIds,
      status: 'upcoming',
      createdAt: parkTime.toISOString(),
      source: 'vip',
    }
    updateState((current) => ({
      ...current,
      reservations: [...current.reservations, reservation],
    }))
    setExpandedPassId(reservation.id)
    setReserveTarget(null)
    setView('passes')
    pushToast('VIP pass reserved', `${reserveTarget.name} is now in My Passes.`, 'success')
  }

  function redeemPass(id: string) {
    setScanningId(id)
    window.setTimeout(() => {
      updateState((current) => ({
        ...current,
        reservations: current.reservations.map((reservation) =>
          reservation.id === id
            ? { ...reservation, status: 'redeemed', redeemedAt: parkTime.toISOString() }
            : reservation,
        ),
      }))
      setScanningId(null)
      pushToast('Scan accepted', 'The VIP pass has been redeemed for this party.', 'success')
    }, 1100)
  }

  function cancelPass(id: string) {
    updateState((current) => ({
      ...current,
      reservations: current.reservations.filter((reservation) => reservation.id !== id),
    }))
    if (expandedPassId === id) setExpandedPassId(null)
    pushToast('Pass cancelled', 'The return window is available again.', 'warn')
  }

  function useReride(reservation: Reservation) {
    if (state.rerideTokens < 1) {
      pushToast('No tokens remaining', 'Reset the demo to restore instant re-ride tokens.', 'warn')
      return
    }
    const window = nextOpenRerideWindow(parkTime, state.reservations, reservation.memberIds)
    const next: Reservation = {
      id: createReservationId(),
      attractionId: reservation.attractionId,
      parkId: reservation.parkId,
      windowStart: window.start,
      windowEnd: window.end,
      memberIds: reservation.memberIds,
      status: 'upcoming',
      createdAt: parkTime.toISOString(),
      source: 'reride',
    }
    updateState((current) => ({
      ...current,
      rerideTokens: current.rerideTokens - 1,
      reservations: [...current.reservations, next],
    }))
    setExpandedPassId(next.id)
    pushToast('Re-ride token used', 'A short VIP return is now in your wallet.', 'success')
  }

  function handleReset() {
    const next = resetDemoState()
    setState(next)
    setNowTick(Date.now())
    setView('attractions')
    setSearch('')
    setLand('all')
    setWaitFilter('all')
    setAvailabilityFilter('all')
    setReserveTarget(null)
    setRescheduleTarget(null)
    setExpandedPassId('seed-space')
    setConfirmReset(false)
    setNotesMemberId(null)
    pushToast('Demo reset', 'Seeded reservations, party, and tokens are restored.')
  }

  const notesMember = notesMemberId ? memberById(notesMemberId) : undefined
  const modalAttraction = reserveTarget ?? (rescheduleTarget ? attractionById(rescheduleTarget.attractionId) ?? null : null)

  return (
    <div className="relative z-10 min-h-screen pb-24 md:pb-10">
      <Header
        parkTime={parkTime}
        activePasses={activePasses}
        rerideTokens={state.rerideTokens}
        onReset={() => setConfirmReset(true)}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 md:px-6">
        <section className="panel rounded-3xl p-4 md:p-5">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">Current park</p>
              <h2 className="font-display mt-1 text-3xl text-cream">{park.name}</h2>
              <p className="mt-1 text-sm text-mist">{park.tagline}</p>
            </div>
            <ParkSwitcher
              selectedParkId={state.selectedParkId}
              onSelect={(parkId) => {
                updateState((current) => ({ ...current, selectedParkId: parkId }))
                setLand('all')
                setSearch('')
              }}
            />
            <PartySelector
              selectedMemberIds={state.selectedMemberIds}
              guestNotes={state.guestNotes}
              onToggle={toggleMember}
              onEditNotes={setNotesMemberId}
            />
          </div>
        </section>

        <nav className="hidden gap-2 md:flex">
          <ViewTab testId="tab-attractions" active={view === 'attractions'} onClick={() => setView('attractions')} icon={<MapPinned size={16} />} label="Attractions" />
          <ViewTab testId="tab-passes" active={view === 'passes'} onClick={() => setView('passes')} icon={<Ticket size={16} />} label="My Passes" />
          <ViewTab testId="tab-itinerary" active={view === 'itinerary'} onClick={() => setView('itinerary')} icon={<CalendarDays size={16} />} label="Itinerary & Perks" />
        </nav>

        {view === 'attractions' ? (
          <AttractionBoard
            parkId={state.selectedParkId}
            parkTime={parkTime}
            attractions={parkAttractions}
            reservations={state.reservations}
            selectedMemberIds={state.selectedMemberIds}
            search={search}
            land={land}
            waitFilter={waitFilter}
            availabilityFilter={availabilityFilter}
            onSearch={setSearch}
            onLand={setLand}
            onWaitFilter={setWaitFilter}
            onAvailabilityFilter={setAvailabilityFilter}
            onReserve={setReserveTarget}
            onViewPasses={() => setView('passes')}
          />
        ) : null}

        {view === 'passes' ? (
          <PassWallet
            reservations={state.reservations}
            rerideTokens={state.rerideTokens}
            expandedId={expandedPassId}
            scanningId={scanningId}
            onExpand={setExpandedPassId}
            onRedeem={redeemPass}
            onCancel={cancelPass}
            onReschedule={(reservation) => setRescheduleTarget(reservation)}
            onReride={useReride}
          />
        ) : null}

        {view === 'itinerary' ? (
          <ItineraryView
            state={state}
            parkTime={parkTime}
            parkId={state.selectedParkId}
            onCheckInLounge={() => {
              updateState((current) => ({
                ...current,
                loungeCheckedIn: { ...current.loungeCheckedIn, [current.selectedParkId]: true },
              }))
              pushToast('Lounge checked in', `${park.lounge} is ready for your party.`, 'success')
            }}
            onToggleViewing={() => {
              updateState((current) => ({
                ...current,
                viewingReserved: {
                  ...current.viewingReserved,
                  [current.selectedParkId]: !current.viewingReserved[current.selectedParkId],
                },
              }))
            }}
          />
        ) : null}

        <footer className="px-1 pb-4 text-center text-xs leading-5 text-mist">
          Unofficial interview demo. Not affiliated with The Walt Disney Company. Parks, wait times, and VIP
          availability are simulated and stored only in this browser.
        </footer>
      </main>

      <nav className="panel fixed right-0 bottom-0 left-0 z-30 grid grid-cols-3 gap-1 border-x-0 border-b-0 p-2 md:hidden">
        <MobileTab testId="mobile-tab-attractions" active={view === 'attractions'} onClick={() => setView('attractions')} label="Attractions" />
        <MobileTab testId="mobile-tab-passes" active={view === 'passes'} onClick={() => setView('passes')} label="My Passes" />
        <MobileTab testId="mobile-tab-itinerary" active={view === 'itinerary'} onClick={() => setView('itinerary')} label="Itinerary" />
      </nav>

      {modalAttraction ? (
        <ReservationModal
          attraction={modalAttraction}
          parkTime={parkTime}
          reservations={state.reservations}
          defaultMemberIds={state.selectedMemberIds}
          guestNotes={state.guestNotes}
          existing={rescheduleTarget ?? undefined}
          onClose={() => {
            setReserveTarget(null)
            setRescheduleTarget(null)
          }}
          onConfirm={confirmReservation}
        />
      ) : null}

      {notesMember ? (
        <GuestNotesDialog
          key={notesMember.id}
          member={notesMember}
          note={state.guestNotes[notesMember.id]}
          onClose={() => setNotesMemberId(null)}
          onSave={(note) => saveGuestNote(notesMember.id, note)}
        />
      ) : null}

      {confirmReset ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
          <div data-testid="reset-dialog" className="panel w-full max-w-md rounded-3xl p-6">
            <h2 className="font-display text-3xl text-cream">Reset the demo?</h2>
            <p className="mt-2 text-sm leading-6 text-mist">
              This restores the seeded Platinum party, sample passes, and three re-ride tokens so you can present
              the flow again.
            </p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setConfirmReset(false)} className="btn-ghost flex-1 rounded-2xl px-4 py-3 text-sm">
                Keep current state
              </button>
              <button type="button" data-testid="reset-confirm" onClick={handleReset} className="btn-gold flex-1 rounded-2xl px-4 py-3 text-sm font-semibold">
                Reset Demo
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ToastStack toasts={toasts} />
    </div>
  )
}

function ViewTab({
  testId,
  active,
  onClick,
  icon,
  label,
}: {
  testId: string
  active: boolean
  onClick: () => void
  icon: ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
        active ? 'bg-gold-500 text-navy-950' : 'btn-ghost'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

function MobileTab({
  testId,
  active,
  onClick,
  label,
}: {
  testId: string
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-2xl px-3 py-3 text-sm ${active ? 'bg-gold-500 text-navy-950' : 'text-mist'}`}
    >
      {label}
    </button>
  )
}

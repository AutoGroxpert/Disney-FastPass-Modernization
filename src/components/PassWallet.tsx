import { useState } from 'react'
import { ChevronDown, ScanLine } from 'lucide-react'
import { attractionById, memberById, parkById } from '../data/catalog'
import { formatTime, formatWindow } from '../lib/clock'
import { redeemedReservations, upcomingReservations } from '../lib/schedule'
import type { Reservation } from '../types'
import { PartyAvatars } from './PartyAvatars'
import { QrCode } from './QrCode'

interface PassWalletProps {
  reservations: Reservation[]
  rerideTokens: number
  expandedId: string | null
  scanningId: string | null
  onExpand: (id: string | null) => void
  onRedeem: (id: string) => void
  onCancel: (id: string) => void
  onReschedule: (reservation: Reservation) => void
  onReride: (reservation: Reservation) => void
}

export function PassWallet({
  reservations,
  rerideTokens,
  expandedId,
  scanningId,
  onExpand,
  onRedeem,
  onCancel,
  onReschedule,
  onReride,
}: PassWalletProps) {
  const upcoming = upcomingReservations(reservations)
  const redeemed = redeemedReservations(reservations)

  return (
    <section className="space-y-6">
      <PassGroup
        testId="upcoming-passes"
        title="Upcoming passes"
        empty="No upcoming VIP passes. Reserve a return window from Attractions."
        items={upcoming}
        expandedId={expandedId}
        scanningId={scanningId}
        rerideTokens={rerideTokens}
        onExpand={onExpand}
        onRedeem={onRedeem}
        onCancel={onCancel}
        onReschedule={onReschedule}
        onReride={onReride}
      />
      <PassGroup
        testId="redeemed-passes"
        title="Redeemed passes"
        empty="Redeemed passes will appear here after a simulated scan."
        items={redeemed}
        expandedId={expandedId}
        scanningId={scanningId}
        rerideTokens={rerideTokens}
        onExpand={onExpand}
        onRedeem={onRedeem}
        onCancel={onCancel}
        onReschedule={onReschedule}
        onReride={onReride}
      />
    </section>
  )
}

function PassGroup({
  testId,
  title,
  empty,
  items,
  expandedId,
  scanningId,
  rerideTokens,
  onExpand,
  onRedeem,
  onCancel,
  onReschedule,
  onReride,
}: {
  testId: string
  title: string
  empty: string
  items: Reservation[]
  expandedId: string | null
  scanningId: string | null
  rerideTokens: number
  onExpand: (id: string | null) => void
  onRedeem: (id: string) => void
  onCancel: (id: string) => void
  onReschedule: (reservation: Reservation) => void
  onReride: (reservation: Reservation) => void
}) {
  return (
    <div data-testid={testId} data-count={items.length}>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="font-display text-3xl text-cream">{title}</h2>
        <p className="text-sm text-mist">{items.length} pass{items.length === 1 ? '' : 'es'}</p>
      </div>
      {items.length === 0 ? (
        <div className="panel rounded-3xl p-6 text-sm text-mist">{empty}</div>
      ) : (
        <div className="space-y-3">
          {items.map((reservation) => (
            <PassCard
              key={reservation.id}
              reservation={reservation}
              expanded={expandedId === reservation.id}
              scanning={scanningId === reservation.id}
              rerideTokens={rerideTokens}
              onExpand={onExpand}
              onRedeem={onRedeem}
              onCancel={onCancel}
              onReschedule={onReschedule}
              onReride={onReride}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function PassCard({
  reservation,
  expanded,
  scanning,
  rerideTokens,
  onExpand,
  onRedeem,
  onCancel,
  onReschedule,
  onReride,
}: {
  reservation: Reservation
  expanded: boolean
  scanning: boolean
  rerideTokens: number
  onExpand: (id: string | null) => void
  onRedeem: (id: string) => void
  onCancel: (id: string) => void
  onReschedule: (reservation: Reservation) => void
  onReride: (reservation: Reservation) => void
}) {
  const attraction = attractionById(reservation.attractionId)
  const park = parkById(reservation.parkId)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const qrValue = `VIP|${reservation.id}|${attraction?.name ?? reservation.attractionId}|${reservation.windowStart}`

  return (
    <article
      id={`pass-${reservation.id}`}
      data-testid={`pass-card-${reservation.id}`}
      data-attraction-id={reservation.attractionId}
      data-status={reservation.status}
      className="panel scroll-mt-28 overflow-hidden rounded-3xl md:scroll-mt-44"
    >
      <button
        type="button"
        data-testid="pass-toggle"
        aria-expanded={expanded}
        onClick={() => onExpand(expanded ? null : reservation.id)}
        className="flex w-full items-start justify-between gap-4 p-5 text-left"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[11px] tracking-[0.18em] text-gold-400 uppercase">
            {park.shortName} · {reservation.source === 'reride' ? 'Instant re-ride' : 'VIP FastPass'}
          </p>
          <h3 className="font-display mt-1 text-2xl text-cream">{attraction?.name ?? 'VIP attraction'}</h3>
          <p data-testid="pass-window" data-window-start={reservation.windowStart} className="mt-1 text-sm text-mist">
            {formatWindow(reservation.windowStart, reservation.windowEnd)}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <PartyAvatars memberIds={reservation.memberIds} size="sm" />
            <p className="hidden truncate text-xs text-mist sm:block">
              {reservation.memberIds.map((id) => memberById(id)?.name.split(' ')[0] ?? id).join(', ')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            data-testid="pass-status"
            className={`rounded-full px-2.5 py-1 text-xs ${
              reservation.status === 'upcoming' ? 'bg-gold-500/15 text-gold-300' : 'bg-emerald-400/15 text-emerald-300'
            }`}
          >
            {reservation.status === 'upcoming' ? 'Upcoming' : 'Redeemed'}
          </span>
          <ChevronDown size={18} className={`text-mist transition ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {expanded ? (
        <div data-testid="pass-details" className="fade-up border-t border-white/5 px-5 pt-5 pb-5">
          <div className="grid gap-5 md:grid-cols-[180px_1fr]">
            <div className="relative mx-auto w-[180px] rounded-2xl bg-[#f7f1e3] p-2">
              <QrCode value={qrValue} size={164} />
                {scanning ? (
                <div data-testid="pass-scanning" className="pointer-events-none absolute inset-2 overflow-hidden rounded-xl">
                  <div className="scan-line h-0.5 w-full bg-gold-500 shadow-[0_0_12px_#d4af37]" />
                </div>
              ) : null}
            </div>
            <div>
              <p className="text-[11px] tracking-[0.2em] text-gold-400 uppercase">Digital VIP Pass</p>
              <p className="font-display mt-1 text-3xl text-cream">{attraction?.name}</p>
              <dl className="mt-4 grid gap-2 text-sm">
                <Row label="Return window" value={formatWindow(reservation.windowStart, reservation.windowEnd)} />
                <Row label="Park" value={park.name} />
                <Row
                  label="Guests"
                  value={reservation.memberIds.map((id) => memberById(id)?.name ?? id).join(', ')}
                />
                <Row label="Pass ID" value={reservation.id.toUpperCase()} />
                {reservation.redeemedAt ? <Row label="Scanned" value={formatTime(reservation.redeemedAt)} /> : null}
              </dl>
              <p className="mt-4 text-xs leading-5 text-mist">
                Present this pass at the VIP entrance. The QR code is generated locally for this demo and does not
                contact a park system.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {reservation.status === 'upcoming' ? (
              <>
                <button
                  type="button"
                  data-testid="pass-redeem"
                  onClick={() => onRedeem(reservation.id)}
                  className="btn-gold inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
                >
                  <ScanLine size={15} />
                  Simulate Scan / Redeem
                </button>
                <button
                  type="button"
                  data-testid="pass-reschedule"
                  onClick={() => onReschedule(reservation)}
                  className="btn-ghost rounded-full px-4 py-2 text-sm"
                >
                  Reschedule
                </button>
                {confirmCancel ? (
                  <>
                    <button
                      type="button"
                      data-testid="pass-cancel-confirm"
                      onClick={() => onCancel(reservation.id)}
                      className="rounded-full bg-rose-500/20 px-4 py-2 text-sm text-rose-100"
                    >
                      Confirm cancel
                    </button>
                    <button
                      type="button"
                      data-testid="pass-cancel-keep"
                      onClick={() => setConfirmCancel(false)}
                      className="btn-ghost rounded-full px-4 py-2 text-sm"
                    >
                      Keep pass
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    data-testid="pass-cancel"
                    onClick={() => setConfirmCancel(true)}
                    className="btn-ghost rounded-full px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                data-testid="pass-reride"
                disabled={rerideTokens < 1}
                onClick={() => onReride(reservation)}
                className="btn-gold rounded-full px-4 py-2 text-sm font-semibold"
              >
                {rerideTokens > 0 ? 'Use instant re-ride token' : 'No re-ride tokens left'}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </article>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-mist">{label}</dt>
      <dd className="text-cream sm:text-right">{value}</dd>
    </div>
  )
}

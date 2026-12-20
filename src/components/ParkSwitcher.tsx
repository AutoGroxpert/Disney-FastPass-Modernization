import { PARKS } from '../data/catalog'
import type { ParkId } from '../types'

interface ParkSwitcherProps {
  selectedParkId: ParkId
  onSelect: (parkId: ParkId) => void
}

export function ParkSwitcher({ selectedParkId, onSelect }: ParkSwitcherProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {PARKS.map((park) => {
        const active = park.id === selectedParkId
        return (
          <button
            key={park.id}
            type="button"
            onClick={() => onSelect(park.id)}
            className={`min-w-max rounded-full px-4 py-2 text-sm transition ${
              active
                ? 'bg-gold-500 text-navy-950 shadow-[0_8px_20px_rgba(212,175,55,0.25)]'
                : 'btn-ghost'
            }`}
          >
            {park.shortName}
          </button>
        )
      })}
    </div>
  )
}

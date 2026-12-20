import { memberById } from '../data/catalog'

interface PartyAvatarsProps {
  memberIds: string[]
  size?: 'sm' | 'md'
}

export function PartyAvatars({ memberIds, size = 'md' }: PartyAvatarsProps) {
  const dim = size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-xs'
  return (
    <div className="flex items-center">
      {memberIds.map((id, index) => {
        const member = memberById(id)
        if (!member) return null
        return (
          <span
            key={id}
            title={member.name}
            className={`${dim} -ml-1 inline-flex items-center justify-center rounded-full border border-navy-900 font-semibold text-navy-950 first:ml-0`}
            style={{ background: member.color, zIndex: memberIds.length - index }}
          >
            {member.initials}
          </span>
        )
      })}
    </div>
  )
}

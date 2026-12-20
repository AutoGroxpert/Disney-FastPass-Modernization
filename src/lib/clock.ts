const DEMO_HOUR = 10
const DEMO_MINUTE = 42

export function demoAnchorFor(realNow = new Date()): Date {
  const demo = new Date(realNow)
  demo.setHours(DEMO_HOUR, DEMO_MINUTE, 0, 0)
  return demo
}

export function currentDemoTime(anchorReal: number, anchorDemo: number, realNow = Date.now()): Date {
  return new Date(anchorDemo + (realNow - anchorReal))
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000)
}

export function roundUpToHalfHour(date: Date): Date {
  const next = new Date(date)
  next.setSeconds(0, 0)
  const minutes = next.getMinutes()
  if (minutes === 0 || minutes === 30) return next
  if (minutes < 30) {
    next.setMinutes(30)
    return next
  }
  next.setHours(next.getHours() + 1, 0, 0, 0)
  return next
}

export function formatTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function formatWindow(start: string, end: string): string {
  return `${formatTime(start)} – ${formatTime(end)}`
}

export function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

export function atTodayTime(base: Date, hours: number, minutes: number): Date {
  const next = new Date(base)
  next.setHours(hours, minutes, 0, 0)
  return next
}

export function windowsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return new Date(aStart) < new Date(bEnd) && new Date(bStart) < new Date(aEnd)
}

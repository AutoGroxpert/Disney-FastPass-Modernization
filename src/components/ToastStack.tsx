import type { ToastMessage } from '../types'

interface ToastStackProps {
  toasts: ToastMessage[]
}

export function ToastStack({ toasts }: ToastStackProps) {
  return (
    <div className="pointer-events-none fixed top-3 right-3 left-3 z-50 flex flex-col gap-2 md:top-auto md:right-4 md:bottom-6 md:left-auto md:w-[360px]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-testid="toast"
          role="status"
          className={`fade-up rounded-2xl border px-4 py-3 shadow-xl ${
            toast.tone === 'success'
              ? 'border-emerald-400/30 bg-emerald-950/90'
              : toast.tone === 'warn'
                ? 'border-amber-400/30 bg-amber-950/90'
                : 'border-gold-500/30 bg-navy-800/95'
          }`}
        >
          <p className="text-sm font-medium text-cream">{toast.title}</p>
          {toast.detail ? <p className="mt-1 text-xs text-mist">{toast.detail}</p> : null}
        </div>
      ))}
    </div>
  )
}

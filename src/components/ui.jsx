// Shared UI primitives — one place for the card language used across features.

export function Card({ className = '', children, ...rest }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export function StatCard({ label, children, className = '' }) {
  return (
    <Card
      className={`transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md ${className}`}
    >
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      {children}
    </Card>
  )
}

export function Chip({ tone = 'blue', className = '', children }) {
  const tones = {
    blue: 'bg-blue-50 dark:bg-blue-500/15 border-blue-100 dark:border-blue-500/30 text-blue-700 dark:text-blue-300',
    green:
      'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    amber:
      'bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300',
    violet:
      'bg-violet-50 dark:bg-violet-500/15 border-violet-200 dark:border-violet-500/30 text-violet-700 dark:text-violet-300',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tones[tone] || tones.blue} ${className}`}
    >
      {children}
    </span>
  )
}

export function EmptyState({ children }) {
  return <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">{children}</p>
}

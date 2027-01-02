// Discipline OS UI kit — glass cards, rings, pills, segmented controls.

export function Panel({ title, sub, right, className = '', children }) {
  return (
    <section className={`glass rounded-3xl p-5 sm:p-6 ${className}`}>
      {(title || right) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            {title && (
              <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">{title}</h2>
            )}
            {sub && <p className="text-xs text-slate-500 dark:text-violet-200/60 mt-0.5">{sub}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Metric({ label, value, note, accent = 'violet' }) {
  return (
    <div className="glass rounded-3xl p-5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-violet-200/60">
        {label}
      </p>
      <p className={`mt-1.5 text-3xl font-black text-${accent}-700 dark:text-${accent}-300`}>{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500 dark:text-violet-200/60">{note}</p>}
    </div>
  )
}

export function Ring({ pct, size = 64, stroke = 7, tone = '#a855f7' }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(100, pct))
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-slate-200 dark:text-white/10" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={tone}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - p / 100)}
        className="transition-all duration-500"
      />
    </svg>
  )
}

export function Bar({ pct, tone = 'bg-violet-500' }) {
  return (
    <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
      <div className={`h-full rounded-full ${tone} transition-all duration-500`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  )
}

export function Pill({ tone = 'violet', children, className = '' }) {
  const map = {
    violet: 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-400/10 dark:text-violet-300 dark:border-violet-400/20',
    amber: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/20',
    green: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/20',
    rose: 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/20',
    slate: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-violet-100/70 dark:border-white/10',
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${map[tone] || map.violet} ${className}`}>
      {children}
    </span>
  )
}

export function Seg({ options, value, onChange, size = 'md' }) {
  const pad = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full bg-slate-200/70 dark:bg-white/5 p-1">
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          onClick={() => onChange(opt.value)}
          className={`rounded-full font-bold transition ${pad} ${
            value === opt.value
              ? 'grad-brand text-white shadow'
              : 'text-slate-600 dark:text-violet-100/60 hover:bg-white/60 dark:hover:bg-white/10'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ children }) {
  return (
    <p className="py-8 text-center text-sm text-slate-400 dark:text-violet-200/50">{children}</p>
  )
}

export function Btn({ tone = 'brand', className = '', ...props }) {
  const map = {
    brand: 'grad-brand text-white shadow-lg shadow-violet-500/25 hover:brightness-110',
    soft: 'bg-violet-100 text-violet-700 hover:bg-violet-200 dark:bg-violet-400/10 dark:text-violet-300 dark:hover:bg-violet-400/20',
    ghost: 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-violet-100/70 hover:bg-slate-100 dark:hover:bg-white/5',
    danger: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${map[tone] || map.brand} ${className}`}
      {...props}
    />
  )
}

// Discipline OS UI kit v3 — quiet-professional components.
// Neutral surfaces from index.css tokens; color = signal only.

export function PageHeader({ eyebrow, title, sub, right }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="eyebrow flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-0.5 text-[22px] font-extrabold leading-tight text-[color:var(--text)]">{title}</h1>
        {sub && <p className="mt-1 text-[13px] text-[color:var(--muted)]">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function Panel({ title, sub, right, className = '', children }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || right) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[15px] font-extrabold text-[color:var(--text)]">{title}</h2>}
            {sub && <p className="mt-0.5 text-xs text-[color:var(--muted)]">{sub}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

/** KPI card — big tabular number, eyebrow label. One primary + supporting. */
export function Stat({ label, value, note, big = false, tone }) {
  const toneColor = tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : tone === 'bad' ? 'var(--bad)' : 'var(--text)'
  return (
    <div className="card p-4">
      <p className="eyebrow">{label}</p>
      <p className={`num mt-1 font-extrabold tracking-tight ${big ? 'text-[34px]' : 'text-[24px]'} leading-none`} style={{ color: toneColor }}>
        {value}
      </p>
      {note && <p className="mt-1.5 text-xs text-[color:var(--muted)]">{note}</p>}
    </div>
  )
}

export function Ring({ pct, size = 72, stroke = 7, tone = 'var(--accent)' }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(100, pct))
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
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

export function Bar({ pct, tone = 'var(--accent)' }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-[color:var(--border)] overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: tone }}
      />
    </div>
  )
}

export function Pill({ tone = 'accent', children, className = '' }) {
  return <span className={`pill pill-${tone} ${className}`}>{children}</span>
}

export function Seg({ options, value, onChange, size = 'md' }) {
  return (
    <div className="seg flex-wrap">
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          onClick={() => onChange(opt.value)}
          className={`seg-btn ${value === opt.value ? 'seg-btn-on' : ''} ${size === 'sm' ? '!px-2.5 !py-1 !text-xs' : ''}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

/** Empty state = tiny onboarding: icon, one clear next action. */
export function Empty({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      {Icon && (
        <span className="grid h-11 w-11 place-items-center rounded-full bg-[color:var(--surface-2)] border border-[color:var(--border)] text-[color:var(--muted)]">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="mt-3 text-sm font-bold text-[color:var(--text-2)]">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-xs text-[color:var(--muted)]">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Btn({ tone = 'primary', size, className = '', ...props }) {
  return <button className={`btn btn-${tone} ${size === 'sm' ? 'btn-sm' : ''} ${className}`} {...props} />
}

/** Bottom sheet (mobile "more" menu, confirms). */
export function Sheet({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-sm bg-[color:var(--surface)] border border-[color:var(--border)] rounded-t-[20px] sm:rounded-[20px] p-5 pb-8 sm:pb-5 rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[color:var(--border-strong)] sm:hidden" />
        {title && <p className="mb-3 text-[15px] font-extrabold">{title}</p>}
        {children}
      </div>
    </div>
  )
}

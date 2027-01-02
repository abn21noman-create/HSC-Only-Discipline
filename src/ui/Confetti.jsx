// Featherweight confetti — pure CSS particles, no dependencies.
// Shows for a moment when the day hits 100%.
const COLORS = ['#7c3aed', '#d946ef', '#f59e0b', '#10b981', '#0ea5e9', '#f43f5e']

export default function Confetti({ show }) {
  if (!show) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {Array.from({ length: 36 }).map((_, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            top: '-14px',
            left: `${(i * 61) % 100}%`,
            width: `${7 + (i % 4) * 3}px`,
            height: `${5 + (i % 3) * 3}px`,
            background: COLORS[i % COLORS.length],
            borderRadius: 2,
            transform: `rotate(${i * 27}deg)`,
            animation: `confettiFall ${1.7 + (i % 5) * 0.35}s cubic-bezier(.2,.6,.4,1) ${(i % 9) * 0.11}s forwards`,
          }}
        />
      ))}
      <style>{`@keyframes confettiFall { to { transform: translateY(104vh) rotate(560deg); opacity: .85; } }`}</style>
    </div>
  )
}

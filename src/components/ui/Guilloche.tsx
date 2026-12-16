// The banknote-style security pattern. Welcome and passport only, always faint.
export function Guilloche({ className = "" }: { className?: string }) {
  return (
    <svg className={`pointer-events-none ${className}`} viewBox="0 0 260 260" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="0.6">
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx="130" cy="130" rx="120" ry="40" transform={`rotate(${i * 15} 130 130)`} />
        ))}
      </g>
    </svg>
  );
}
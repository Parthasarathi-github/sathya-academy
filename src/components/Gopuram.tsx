/** Stylised Dravidian temple gopuram — a simple Tamil Nadu motif (decorative only). */
export function Gopuram({ className = "" }: { className?: string }) {
  const tiers = Array.from({ length: 6 }, (_, i) => {
    const bottom = 136 - i * 17;
    const top = bottom - 17;
    const wb = 46 - i * 4.5;
    const wt = wb - 4;
    return { i, bottom, top, wb, wt };
  });
  return (
    <svg viewBox="0 0 120 170" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className={className} aria-hidden>
      {/* base wall + doorway */}
      <path d="M8 168V136h104v32" />
      <path d="M50 168v-18a10 10 0 0 1 20 0v18" />
      <path d="M4 168h112" />
      {tiers.map(({ i, bottom, top, wb, wt }) => (
        <g key={i}>
          <path d={`M${60 - wb} ${bottom}L${60 - wt} ${top}H${60 + wt}L${60 + wb} ${bottom}`} />
          {Array.from({ length: Math.max(1, 5 - Math.floor(i / 1.5)) }, (_, k) => {
            const n = Math.max(1, 5 - Math.floor(i / 1.5));
            const step = (wt * 2) / (n + 1);
            const x = 60 - wt + step * (k + 1);
            return <path key={k} d={`M${x - 2.2} ${bottom - 3}v-7a2.2 2.2 0 0 1 4.4 0v7`} strokeWidth="1.1" />;
          })}
        </g>
      ))}
      {/* barrel-vault crown and kalasams */}
      <path d="M38 34h44M40 34v-7c0-5 9-8 20-8s20 3 20 8v7" />
      {[46, 53, 60, 67, 74].map((x) => {
        const y = 19 + Math.abs(x - 60) * 0.14;
        return <path key={x} d={`M${x} ${y}v-5M${x - 2} ${y - 5}a2 2 0 0 0 4 0M${x} ${y - 7}v-3`} strokeWidth="1.2" />;
      })}
    </svg>
  );
}

const INK = '#1E1C1B';

/** Diagram label with a line to the part it names. */
export const Tag = ({ x, y, to, end, children }: { x: number; y: number; to: [number, number]; end?: boolean; children: string }) => (
  <g>
    <path d={`M${x + (end ? -children.length * 6.6 - 7 : children.length * 6.6 + 7)} ${y - 4}L${to[0].toFixed(1)} ${to[1].toFixed(1)}`} stroke={INK} strokeWidth="1.2" fill="none" />
    <circle cx={to[0]} cy={to[1]} r="2.6" fill={INK} />
    <text x={x} y={y} textAnchor={end ? 'end' : 'start'} fontSize="13" fontWeight="500" fill={INK}>{children}</text>
  </g>
);

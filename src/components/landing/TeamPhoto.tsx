import { motion, useReducedMotion } from 'framer-motion';

/**
 * Names are read off the ISEF badges in the photo. Everything is in photo pixels (940 x 900).
 * The names are written in a strip above the photo, so y is negative there. Each line carries on from the tail of the last letter, loops, and lands on that person.
 */
const STRIP = 170;
const PEOPLE = [
  { name: 'Anthony', full: 'Anthony Zhu', x: 156, line: 'M322 -69C336 -86 354 -80 352 -54C349 -8 300 44 262 44C232 44 226 8 252 4C282 0 284 70 264 128' },
  { name: 'Joshua', full: 'Joshua John', x: 490, line: 'M606 -69C620 -86 640 -80 638 -52C634 0 570 50 524 50C492 50 486 12 514 8C546 4 522 90 486 146' },
  { name: 'John', full: 'John Vu', x: 806, line: 'M897 -69C911 -86 928 -80 925 -54C919 -4 800 50 734 50C698 50 692 8 722 4C758 0 716 86 636 138' },
];

export function TeamPhoto({ hold = false }: { /** Wait with the names, for example while the doors are shut. */ hold?: boolean }) {
  const reduce = useReducedMotion();
  const draw = (delay: number, duration: number) => ({
    initial: reduce ? false as const : { pathLength: 0 }, whileInView: { pathLength: 1 },
    viewport: { once: true, amount: 0.5 }, transition: reduce ? { duration: 0 } : { delay, duration, ease: 'easeInOut' as const },
  });
  return (
    <figure className="rd-glass min-w-0 !rounded-[28px] p-3">
      <div className="relative" style={{ paddingTop: `${(STRIP / 940) * 100}%` }}>
        <img
          src={`${import.meta.env.BASE_URL}science-fair/team-isef-2023.webp`}
          alt="Anthony, Joshua and John at their ISEF 2023 booth in Dallas holding their project sign, EGSD053T."
          width={940} height={900} decoding="async" className="block h-auto w-full rounded-[20px]"
        />
        <svg key={hold ? 'wait' : 'draw'} opacity={hold ? 0 : 1} viewBox={`0 ${-STRIP} 940 ${900 + STRIP}`} aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {PEOPLE.map((p, i) => (
            <g key={p.name} data-person={p.name}>
              <motion.path d={p.line} stroke="#fff" strokeWidth="12" {...draw(0.7 + i * 0.6, 0.9)} />
              <motion.text x={p.x} y={-58} textAnchor="middle" fontSize="104" fill="#1E1C1B" stroke="#1E1C1B" strokeWidth="1.5"
                style={{ fontFamily: "Sacramento, 'Snell Roundhand', cursive" }}
                initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.5 }}
                transition={{ delay: reduce ? 0 : 0.3 + i * 0.6, duration: reduce ? 0 : 0.4 }}>
                {p.name}
              </motion.text>
              <motion.path d={p.line} stroke="#1E1C1B" strokeWidth="6" {...draw(0.7 + i * 0.6, 0.9)} />
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="mt-3 px-1 text-[13px] leading-relaxed text-muted-foreground">
        ISEF 2023 in Dallas. <span className="text-foreground">Left to right: {PEOPLE.map(p => p.full).join(', ')}.</span>
      </figcaption>
    </figure>
  );
}

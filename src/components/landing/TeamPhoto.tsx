import { motion, useReducedMotion } from 'framer-motion';

/**
 * Names are read off the ISEF badges in the photo. Everything is in photo pixels (940 x 900).
 * The names are written in a strip above the photo, so y is negative there. Each line runs from a name, loops, and lands on that person.
 */
const STRIP = 170;
const PEOPLE = [
  { name: 'Anthony', full: 'Anthony Zhu', x: 156, line: 'M96 -34C160 -44 232 -30 256 2C282 40 262 84 228 74C196 62 212 14 246 26C278 40 272 92 262 128' },
  { name: 'Joshua', full: 'Joshua John', x: 490, line: 'M418 -34C480 -44 552 -34 568 2C584 44 554 82 522 66C494 50 512 8 542 24C566 40 520 104 484 146' },
  { name: 'John', full: 'John Vu', x: 806, line: 'M872 -34C810 -44 730 -30 704 4C678 44 702 88 734 72C762 54 744 12 710 26C672 42 646 94 634 138' },
];

export function TeamPhoto() {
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
          width={940} height={900} loading="lazy" decoding="async" className="block h-auto w-full rounded-[20px]"
        />
        <svg viewBox={`0 ${-STRIP} 940 ${900 + STRIP}`} aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {PEOPLE.map((p, i) => (
            <g key={p.name} data-person={p.name}>
              <motion.path d={p.line} stroke="#fff" strokeWidth="12" {...draw(0.7 + i * 0.6, 0.9)} />
              <motion.path d={p.line} stroke="#1E1C1B" strokeWidth="5" {...draw(0.7 + i * 0.6, 0.9)} />
              <motion.text x={p.x} y={-58} textAnchor="middle" fontSize="104" fill="#1E1C1B" stroke="#1E1C1B" strokeWidth="1.5"
                style={{ fontFamily: "Sacramento, 'Snell Roundhand', cursive" }}
                initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.5 }}
                transition={{ delay: reduce ? 0 : 0.3 + i * 0.6, duration: reduce ? 0 : 0.4 }}>
                {p.name}
              </motion.text>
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

/** Names are read off the ISEF badges in the photo. x/y are percentages: the point just above each head. */
const PEOPLE = [
  { name: 'Anthony', full: 'Anthony Zhu', x: 27.7, y: 15 },
  { name: 'Joshua', full: 'Joshua John', x: 49.2, y: 9 },
  { name: 'John', full: 'John Vu', x: 65.8, y: 15 },
];

export function TeamPhoto() {
  return (
    <figure className="rd-glass !rounded-[28px] p-3">
      <div className="relative overflow-hidden rounded-[20px]">
        <img
          src={`${import.meta.env.BASE_URL}science-fair/team-isef-2023.webp`}
          alt="Anthony, Joshua and John at their ISEF 2023 booth in Dallas holding their project sign, EGSD053T."
          width={940} height={900} loading="lazy" decoding="async" className="block h-auto w-full"
        />
        {PEOPLE.map(p => (
          <span key={p.name} aria-hidden="true" data-person={p.name} style={{ left: `${p.x}%`, top: `${p.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-full rounded-full bg-[var(--rd-lime)] px-2.5 py-1 text-[12px] font-semibold leading-none text-[#1E1C1B] shadow-[0_6px_16px_-6px_rgba(0,0,0,.6)] sm:px-3 sm:py-1.5 sm:text-[14px]">
            {p.name}
            <span className="absolute left-1/2 top-full h-2 w-[2px] -translate-x-1/2 bg-[var(--rd-lime)]" />
          </span>
        ))}
      </div>
      <figcaption className="mt-3 px-1 text-[13px] leading-relaxed text-muted-foreground">
        ISEF 2023 in Dallas. <span className="text-foreground">Left to right: {PEOPLE.map(p => p.full).join(', ')}.</span>
      </figcaption>
    </figure>
  );
}

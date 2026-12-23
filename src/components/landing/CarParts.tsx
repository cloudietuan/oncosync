import { useEffect, useRef, useState } from 'react';
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { Tag } from './DiagramTag';

const INK = '#1E1C1B';

/** Side view of the car. The layers come together as it scrolls into view. */
export function CarParts() {
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const apart = useMotionValue(0);
  const [e, setE] = useState(0);
  const [held, setHeld] = useState<boolean | null>(null);
  useMotionValueEvent(apart, 'change', setE);

  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'center 55%'] });
  useMotionValueEvent(scrollYProgress, 'change', v => {
    if (reduce || held !== null) return;
    apart.set(1 - Math.min(1, Math.max(0, (v - 0.35) / 0.6)));
  });
  useEffect(() => {
    if (held === null) return;
    if (reduce) { apart.set(held ? 1 : 0); return; }
    const run = animate(apart, held ? 1 : 0, { type: 'spring', stiffness: 120, damping: 17 });
    return () => run.stop();
  }, [held, reduce, apart]);

  const open = held ?? e > 0.5;
  /** Vertical shift of each layer when the car is pulled apart. */
  const roof = -46 * e, cover = -28 * e, board = -14 * e, deck = 4 * e, cells = 20 * e, base = 36 * e, wheels = 50 * e;
  const at = (dy: number) => `translate(0 ${dy.toFixed(1)})`;

  return (
    <figure className="rd-solid h-full min-w-0 overflow-hidden p-3">
      <div ref={box} className="overflow-hidden rounded-[20px] bg-gradient-to-b from-[#FFF3C4] to-[#F6D23B]">
        <svg viewBox="0 0 400 300" className="block w-full" role="img"
          aria-label="Side view of our car. Solar panels sit on a clear cover, above the Arduino, the batteries and supercapacitor, the wheels, and the sensors at the front.">
          <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
            <g transform={at(wheels)}>
              <circle cx="262" cy="222" r="9" fill="#C9CED6" />
              <circle cx="168" cy="205" r="29" fill="#2C2A29" /><circle cx="168" cy="205" r="19" fill="#D9322B" />
              {[0, 60, 120].map(a => <path key={a} d="M168 187V223" transform={`rotate(${a} 168 205)`} stroke="#8E1B16" strokeWidth="3" />)}
              <circle cx="168" cy="205" r="5" fill="#F2CE2E" />
            </g>
            <g transform={at(base)}>
              <rect x="122" y="176" width="160" height="8" rx="3" fill="#F7F5F2" />
              <path d="M276 184V212" stroke="#D9322B" strokeWidth="2" /><rect x="270" y="210" width="12" height="13" rx="2" fill="#2C2A29" />
              <path d="M282 180H296" /><rect x="292" y="166" width="8" height="26" rx="2" fill="#3C7BD9" /><rect x="300" y="169" width="9" height="20" rx="3" fill="#D5DAE0" />
            </g>
            <g transform={at(cells)}>
              <rect x="140" y="156" width="56" height="18" rx="3" fill="#2C2A29" />
              {[146, 163, 180].map(x => <rect key={x} x={x} y="160" width="12" height="10" rx="2" fill="#D98A4E" />)}
              <rect x="216" y="155" width="25" height="19" rx="4" fill="#24348F" /><path d="M216 161H241" stroke="#9FB2F5" />
            </g>
            <g transform={at(deck)}>
              <path d="M132 152V176M272 152V176" stroke="#8E97A3" strokeWidth="4" />
              <rect x="122" y="145" width="160" height="8" rx="3" fill="#F7F5F2" />
            </g>
            <g transform={at(board)}>
              <path d="M150 134C156 104 184 112 190 134M170 134C182 100 214 108 222 134M204 134C216 112 240 112 246 134" stroke="#D9322B" fill="none" />
              <path d="M160 134C172 112 200 114 206 134M196 134C206 104 232 108 236 134" fill="none" />
              <rect x="142" y="134" width="64" height="10" rx="2" fill="#2467C9" /><rect x="212" y="134" width="46" height="10" rx="2" fill="#FFF7E3" />
            </g>
            <g transform={at(cover)}>
              <path d="M130 144V94L202 60L274 94V144Z" fill="#DFF0FF" opacity=".5" /><path d="M130 144V94L202 60L274 94V144M130 94H274" fill="none" />
            </g>
            <g transform={at(roof)}>
              <path d="M124 91L198 55L202 63L128 99Z" fill="#24348F" /><path d="M280 91L206 55L202 63L276 99Z" fill="#24348F" />
              <path d="M148 82L151 88M172 70L175 76M256 82L253 88M232 70L229 76" stroke="#9FB2F5" />
            </g>
          </g>
          <Tag x={10} y={48} to={[150, 82 + roof]}>Solar panels</Tag>
          <Tag x={10} y={104} to={[132, 116 + cover]}>Clear cover</Tag>
          <Tag x={10} y={148} to={[148, 139 + board]}>Arduino</Tag>
          <Tag x={10} y={192} to={[143, 166 + cells]}>Batteries</Tag>
          <Tag x={10} y={270} to={[150, 214 + wheels]}>Wheels</Tag>
          <Tag x={390} y={122} end to={[236, 165 + cells]}>Supercapacitor</Tag>
          <Tag x={390} y={222} end to={[304, 180 + base]}>Front sensor</Tag>
          <Tag x={390} y={284} end to={[278, 217 + base]}>Lane sensors</Tag>
        </svg>
      </div>
      <div className="px-1 pt-3">
        <button type="button" onClick={() => setHeld(!open)}
          className="inline-flex min-h-[44px] items-center rounded-full bg-[#1E1C1B] px-4 text-[13px] font-medium text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {open ? 'Put it together' : 'Take it apart'}
        </button>
      </div>
      <figcaption className="px-1 pt-3 text-[13px] leading-relaxed text-muted-foreground">
        The panels made about 3 volts after 5 hours in the sun, and a supercapacitor stored it. A 9V battery still ran the Arduino. Drawing, simplified from our build.
      </figcaption>
    </figure>
  );
}

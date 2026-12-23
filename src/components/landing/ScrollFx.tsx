import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

/** Card that lifts and straightens into place as you scroll, and backs out if you scroll up. */
export function Rise({ tilt = 0, className = '', children }: { tilt?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 78%'] });
  const y = useTransform(scrollYProgress, [0, 1], [60, 0]);
  const rotate = useTransform(scrollYProgress, [0, 1], [tilt, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.93, 1]);
  const opacity = useTransform(scrollYProgress, v => 0.6 + 0.4 * Math.min(1, v / 0.6));
  return (
    <div ref={ref} className={`min-w-0 ${className}`}>
      {reduce ? children : <motion.div className="h-full" style={{ y, rotate, scale, opacity }}>{children}</motion.div>}
    </div>
  );
}

function Word({ p, from, to, children }: { p: MotionValue<number>; from: number; to: number; children: string }) {
  const opacity = useTransform(p, v => 0.16 + 0.84 * Math.min(1, Math.max(0, (v - from) / (to - from))));
  const y = useTransform(p, [from, to], ['0.28em', '0em']);
  return <motion.span className="inline-block" style={{ opacity, y }}>{children}</motion.span>;
}

/** Heading that inks in one word at a time as it scrolls up the screen. */
export function InkText({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 92%', 'start 52%'] });
  const words = children.split(' ');
  return (
    <span ref={ref} className="block">
      {reduce ? children : words.map((w, i) => (
        <span key={i}><Word p={scrollYProgress} from={i / (words.length + 1)} to={(i + 2) / (words.length + 1)}>{w}</Word>{i < words.length - 1 ? ' ' : ''}</span>
      ))}
    </span>
  );
}

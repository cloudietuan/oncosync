import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Numbered section label: "01  Title  sub ──────". Keeps every screen organised the same way. */
export const SectionHead = ({ num, title, sub, id, as: H = 'h2' }: { num: string; title: string; sub?: string; id?: string; as?: 'h2' | 'h3' }) => (
  <div className="rd-section-head">
    <span className="rd-num" aria-hidden="true">{num}</span>
    <H id={id}>{title}{sub && <span className="rd-section-sub"> {sub}</span>}</H>
    <span className="rd-rule" aria-hidden="true" />
  </div>
);

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 18, scale: 0.985 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const } } };

/** Grid whose children rise in one after another the first time they scroll into view. */
export const RevealGrid = ({ children, className = '' }: { children: ReactNode; className?: string }) => {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div variants={container} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} className={className}>
      {children}
    </motion.div>
  );
};

export const RevealItem = ({ children, className = '' }: { children: ReactNode; className?: string }) => {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return <motion.div variants={item} className={className}>{children}</motion.div>;
};

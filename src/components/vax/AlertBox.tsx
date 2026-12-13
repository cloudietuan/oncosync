import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, OctagonAlert, type LucideIcon } from 'lucide-react';

interface AlertBoxProps {
  variant: 'info' | 'warning' | 'success' | 'error';
  /** Optional lucide icon. Legacy string/emoji values are ignored in favour of the variant icon. */
  icon?: LucideIcon | string;
  title: string;
  description: string;
}

const variantClass: Record<AlertBoxProps['variant'], string> = {
  info: 'vax-alert-info',
  warning: 'vax-alert-warning',
  success: 'vax-alert-success',
  error: 'vax-alert-error',
};

const variantIcon: Record<AlertBoxProps['variant'], LucideIcon> = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle2,
  error: OctagonAlert,
};

const iconColor: Record<AlertBoxProps['variant'], string> = {
  info: 'text-primary',
  warning: 'text-amber-700 dark:text-amber-400',
  success: 'text-emerald-700 dark:text-emerald-400',
  error: 'text-red-700 dark:text-red-400',
};

const AlertBox = ({ variant, icon, title, description }: AlertBoxProps) => {
  const Icon = typeof icon === 'function' || (typeof icon === 'object' && icon) ? (icon as LucideIcon) : variantIcon[variant];
  return (
    <motion.div
      className={variantClass[variant]}
      role={variant === 'error' ? 'alert' : 'note'}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <Icon size={18} aria-hidden="true" className={`flex-shrink-0 mt-0.5 ${iconColor[variant]}`} />
      <div className="min-w-0">
        <div className="text-[13px] font-semibold tracking-tight text-foreground">{title}</div>
        <div className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">{description}</div>
      </div>
    </motion.div>
  );
};

export default AlertBox;

import { forwardRef, type LabelHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

const baseClasses =
  'text-sm font-medium leading-none text-slate-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 dark:text-slate-200';

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => {
    return <label ref={ref} className={cn(baseClasses, className)} {...props} />;
  }
);

Label.displayName = 'Label';

export default Label;

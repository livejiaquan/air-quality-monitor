import type { ReactNode } from 'react';

/** The one small-label style: 24px pill, 14px/600, optional status dot. */
export function Chip({
  tone = 'neutral',
  dot,
  title,
  className = '',
  children
}: {
  tone?: 'neutral' | 'warn';
  dot?: 'accent' | 'warn';
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  const toneClass = tone === 'warn' ? 'bg-warnbg text-warn ring-warn/25' : 'bg-sunken text-muted ring-line';
  return (
    <span title={title} className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-sm font-semibold leading-none ring-1 ring-inset ${toneClass} ${className}`}>
      {dot && <span className={`h-2 w-2 rounded-full ${dot === 'warn' ? 'bg-amber-500' : 'bg-accent'}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

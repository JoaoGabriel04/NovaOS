import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@novaos/utils';

type Material = 'acrylic' | 'mica' | 'none';

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  material?: Material;
}

/** Base material surface. Everything visible in NovaOS sits on a Surface. */
export const Surface = forwardRef<HTMLDivElement, SurfaceProps>(
  ({ material = 'acrylic', className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        material === 'acrylic' && 'nova-acrylic',
        material === 'mica' && 'nova-mica',
        'rounded-[var(--nova-radius-surface)]',
        className,
      )}
      {...props}
    />
  ),
);
Surface.displayName = 'Surface';

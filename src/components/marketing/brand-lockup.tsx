import { LogoMark } from '@/components/brand/logo';
import { cn } from '@/lib/utils';

/**
 * Marketing brand lockup.
 *
 * The OpenDesign reference uses a raster wordmark; LoftBuild.os keeps its own
 * mark and wordmark while inheriting the treatment (tight display type, blue
 * accent on the domain suffix).
 */
export function BrandLockup({
  className,
  id = 'lb-marketing-mark',
}: {
  readonly className?: string;
  readonly id?: string;
}) {
  return (
    <span className={cn('brand', className)}>
      <LogoMark className="brand-mark" id={id} />
      <span className="brand-word">
        LoftBuild<span className="brand-dot">.os</span>
      </span>
    </span>
  );
}

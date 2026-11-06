import { cn } from '@/lib/utils';

/**
 * Facebook glyph.
 *
 * Lucide 1.x removed brand marks, and pulling a whole icon pack for one glyph is
 * wasteful. This is the official "f" silhouette as an inline path so it inherits
 * `currentColor` and renders identically in every state.
 */
export function FacebookIcon({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-4', className)}
    >
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.9h-2.34V22c4.78-.76 8.45-4.92 8.45-9.94Z" />
    </svg>
  );
}

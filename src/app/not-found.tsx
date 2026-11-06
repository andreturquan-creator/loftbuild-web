import Link from 'next/link';
import { LogoMark } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="mb-6 grid size-12 place-items-center rounded-xl border border-white/10 bg-white/[0.04]">
        <LogoMark className="size-6" />
      </span>
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-soft">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        That view does not exist, or your role does not have access to it.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard/leads">Back to the pipeline</Link>
      </Button>
    </div>
  );
}

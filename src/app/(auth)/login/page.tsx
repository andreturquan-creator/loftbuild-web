import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isDevAuth, getSession, safeNextPath } from '@/lib/auth/session';
import { LoginView } from './login-view';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default async function LoginPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextParam = typeof params.next === 'string' ? params.next : undefined;
  const errorParam = typeof params.error === 'string' ? params.error : undefined;
  const expired = params.expired === '1';
  const nextPath = safeNextPath(nextParam);

  const session = await getSession();
  if (session !== null) {
    redirect(nextPath);
  }

  return (
    <LoginView
      nextPath={nextPath}
      error={errorParam ?? null}
      expired={expired}
      devMode={isDevAuth()}
    />
  );
}

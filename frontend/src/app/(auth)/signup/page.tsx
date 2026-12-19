import type { Metadata } from 'next';
import { AuthForm } from '@/features/auth/components/auth-form';

/** Crawlable (so this tag is read) but kept out of search results. */
export const metadata: Metadata = {
  title: 'Create your account',
  description: 'Create your ET Official account and start journaling your trades.',
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : null);

/** Query params are read here, on the server, so the form is in the HTML from the first byte. */
export default async function SignupPage({ searchParams }: Props) {
  const query = await searchParams;
  return <AuthForm signup next={one(query.next)} errorCode={one(query.error)} />;
}

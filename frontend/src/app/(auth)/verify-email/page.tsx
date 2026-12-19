import type { Metadata } from 'next';
import { VerifyEmailForm } from '@/features/auth/components/verify-email-form';

export const metadata: Metadata = {
  title: 'Verify your email',
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function VerifyEmailPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return <VerifyEmailForm next={typeof next === 'string' ? next : null} />;
}

import type { ReactNode } from 'react';
import Link from 'next/link';
import { SiteNavbar } from '@/features/marketing/components/site-navbar';
import { SiteFooter } from '@/features/marketing/components/site-footer';
import { home, sectionLabel } from '@/features/marketing/marketing-styles';
import { cn } from '@/lib/cn';

export const legalLinks = [
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Use' },
  { href: '/refund', label: 'Refund Policy' },
  { href: '/risk-disclosure', label: 'Risk Disclosure' },
];

/** Shared shell for the legal pages: plain, readable, server-rendered. */
export function LegalPage({
  title,
  updated,
  intro,
  current,
  children,
}: {
  title: string;
  /** ISO date, e.g. 2026-12-18 */
  updated: string;
  intro: ReactNode;
  current: string;
  children: ReactNode;
}) {
  const label = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${updated}T00:00:00Z`));
  return (
    <div className={home}>
      <SiteNavbar />
      <main className="min-h-screen px-6 pt-[150px] pb-[110px] max-[560px]:px-[18px] max-[560px]:pt-[120px]">
        <div className="mx-auto grid max-w-[1192px] grid-cols-[200px_minmax(0,1fr)] gap-16 max-[860px]:grid-cols-1 max-[860px]:gap-8">
          <nav aria-label="Legal pages" className="max-[860px]:order-2">
            <ul className="sticky top-[100px] grid gap-1 text-[14px]">
              {legalLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={l.href === current ? 'page' : undefined}
                    className={cn(
                      'block rounded-md px-3 py-2 hover:bg-raised hover:text-fg',
                      l.href === current ? 'bg-raised font-semibold text-fg' : 'text-muted',
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <article className="legal max-w-[720px]">
            <span className={sectionLabel}>LEGAL</span>
            <h1 className="mt-3 font-display text-[length:clamp(32px,4vw,44px)] leading-[1.1] font-semibold tracking-[-0.03em]">
              {title}
            </h1>
            <p className="mt-3 font-mono text-[12.5px] text-dim">
              Last updated <time dateTime={updated}>{label}</time>
            </p>
            <div className="mt-6 text-[16px] leading-[1.75] text-muted">{intro}</div>
            <div className="mt-10">{children}</div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

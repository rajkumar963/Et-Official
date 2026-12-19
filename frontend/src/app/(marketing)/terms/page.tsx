import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/features/legal/legal-page';
import { contactChannels } from '@/config/site';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'The terms for using the ET Official trading journal, buying courses in USDT and joining the community.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="2026-12-18"
      current="/terms"
      intro={
        <p>
          These terms apply when you use etofficial.com, the ET Official trading journal and the
          courses we sell. By creating an account or buying a course you agree to them.
        </p>
      }
    >
      <h2>Education, not advice</h2>
      <p>
        Everything on this site, including the courses, e-books, broker pages and community posts,
        is general education. It is not personal financial, investment or trading advice, and it is
        not a promise of results. Read the <Link href="/risk-disclosure">Risk Disclosure</Link>{' '}
        before you trade.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate details and keep your password private.</li>
        <li>You are responsible for what happens under your account.</li>
        <li>
          We may suspend accounts that abuse the service, attempt fraud or try to break its
          security.
        </li>
      </ul>

      <h2>Your journal data</h2>
      <p>
        The trades and notes you enter belong to you. You can export them as CSV at any time. We use
        them only to provide the journal to you, as described in our{' '}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>Buying a course</h2>
      <ul>
        <li>Prices are shown in USDT. You pay on the network you select: TRC20, BEP20 or ERC20.</li>
        <li>
          Send the exact amount on the network you chose. Payments sent on a different network or to
          a different address may not be recoverable.
        </li>
        <li>
          Our team checks each payment on the blockchain. Once it is approved, the course is shared
          to the Gmail address you give at checkout and appears in My courses.
        </li>
        <li>
          Refunds are covered by our <Link href="/refund">Refund Policy</Link>.
        </li>
      </ul>

      <h2>Course licence</h2>
      <p>
        A course is licensed to you for your own personal learning. Do not share your access,
        re-upload, resell or redistribute the videos or materials. We may remove access if course
        content is shared.
      </p>

      <h2>Third-party links</h2>
      <p>
        Broker pages link to third-party platforms, some through partner links. We do not control
        those platforms. Check their terms and the rules in your country before opening an account.
      </p>

      <h2>Availability and changes</h2>
      <p>
        We work to keep the site running but cannot promise it will always be available or free of
        errors. We may update these terms; the date at the top of this page shows the latest
        version.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms:{' '}
        <a href={contactChannels.email.href}>{contactChannels.email.label}</a>.
      </p>
    </LegalPage>
  );
}

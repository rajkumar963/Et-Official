import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/features/legal/legal-page';
import { contactChannels } from '@/config/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'What ET Official collects when you use the trading journal, courses and contact form, why, and how to have it deleted.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="2026-12-18"
      current="/privacy"
      intro={
        <p>
          This policy explains what ET Official (“we”, “us”) collects when you use etofficial.com,
          the trading journal and our courses, why we collect it, and the choices you have.
        </p>
      }
    >
      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account details:</strong> your name, email address and a securely hashed password.
          If you sign in with Google, we receive your name, email address and profile picture from
          Google.
        </li>
        <li>
          <strong>Your journal:</strong> the trades you enter (symbol, direction, prices, size,
          P&amp;L, strategy, tags and notes), your starting balance and recorded withdrawals.
        </li>
        <li>
          <strong>Orders:</strong> the course or e-book you buy, the amount, the USDT network, your
          transaction hash and sending wallet address, the Gmail address the course is shared with,
          and the optional WhatsApp or Telegram contact you give us.
        </li>
        <li>
          <strong>Messages:</strong> what you send through the contact form (name, email, topic and
          message).
        </li>
        <li>
          <strong>Usage data:</strong> pages viewed and actions taken on the site, device and
          browser type, collected with PostHog product analytics.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and show your journal, calendar and analytics.</li>
        <li>To verify payments on the blockchain, approve orders and share course access.</li>
        <li>To send account emails such as verification codes and order updates.</li>
        <li>To answer your messages.</li>
        <li>To understand how the site is used and improve it.</li>
      </ul>
      <p>We do not sell your personal data, and we do not show advertising.</p>

      <h2>Cookies</h2>
      <p>
        We use two essential cookies to keep you signed in: a short-lived access cookie (15 minutes)
        and a refresh cookie (7 days). Both are HttpOnly, so scripts on the page cannot read them.
        PostHog analytics may also store an identifier in your browser.
      </p>

      <h2>Who processes your data</h2>
      <ul>
        <li>Our hosting and database providers, which store the site and your data.</li>
        <li>Google, if you choose Google sign-in, and Google Drive, for course delivery.</li>
        <li>Resend, which delivers our emails.</li>
        <li>PostHog, for product analytics.</li>
      </ul>
      <p>
        Blockchain transactions are public by nature. Anything you send on TRC20, BEP20 or ERC20 is
        visible on that network’s public ledger.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account and journal while your account is open. We keep order records for as
        long as we need them for accounting and to resolve disputes. Signed-in sessions expire after
        7 days without use.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can export your trades as CSV at any time from the journal.</li>
        <li>
          You can ask us to correct or delete your account and data by writing to{' '}
          <a href={contactChannels.email.href}>{contactChannels.email.label}</a>.
        </li>
      </ul>

      <h2>Changes</h2>
      <p>
        If we change this policy we will update the date at the top of this page. Questions? Use the{' '}
        <Link href="/contact">contact page</Link>.
      </p>
    </LegalPage>
  );
}

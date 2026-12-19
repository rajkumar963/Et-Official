import type { Metadata } from 'next';
import { LegalPage } from '@/features/legal/legal-page';
import { contactChannels } from '@/config/site';

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'When ET Official course payments in USDT can be refunded, and how to ask.',
  alternates: { canonical: '/refund' },
};

/* Business owner: confirm these terms before publishing. They describe the conservative,
 * common policy for digital courses paid in crypto; adjust the windows and cases to match
 * what you actually offer. */
export default function RefundPage() {
  return (
    <LegalPage
      title="Refund Policy"
      updated="2026-12-18"
      current="/refund"
      intro={
        <p>
          Courses are digital and are paid in USDT, which cannot be reversed by a bank. This page
          explains when we refund a payment and how to ask.
        </p>
      }
    >
      <h2>Before your order is approved</h2>
      <p>
        If we reject your payment, or you change your mind before we approve the order, we refund
        the amount we received to the wallet it came from, on the same network.
      </p>

      <h2>After access is granted</h2>
      <p>
        Once a course has been shared to your Gmail, the videos are available to you immediately, so
        the purchase is not refundable.
      </p>

      <h2>When we always refund</h2>
      <ul>
        <li>You paid twice for the same course.</li>
        <li>You paid more than the amount shown at checkout (we refund the difference).</li>
        <li>We are unable to deliver the course you paid for.</li>
      </ul>

      <h2>Network fees and wrong networks</h2>
      <p>
        Refunds are sent in USDT, less the network fee for sending them. Payments sent on a
        different network from the one selected, or to a different address, may be impossible to
        recover.
      </p>

      <h2>How to ask</h2>
      <p>
        Email <a href={contactChannels.email.href}>{contactChannels.email.label}</a> with your order
        number and transaction hash. We reply within a few working days.
      </p>
    </LegalPage>
  );
}

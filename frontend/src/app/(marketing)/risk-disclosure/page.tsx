import type { Metadata } from 'next';
import { LegalPage } from '@/features/legal/legal-page';

export const metadata: Metadata = {
  title: 'Risk Disclosure',
  description:
    'Trading binary options, forex, gold and crypto carries a high risk of loss. Read this before you trade.',
  alternates: { canonical: '/risk-disclosure' },
};

export default function RiskDisclosurePage() {
  return (
    <LegalPage
      title="Risk Disclosure"
      updated="2026-12-18"
      current="/risk-disclosure"
      intro={
        <p>
          Trading is risky. Most retail traders lose money. Please read this before you trade or act
          on anything you learn here.
        </p>
      }
    >
      <h2>You can lose money</h2>
      <p>
        Binary options, forex, gold (XAUUSD), CFDs and crypto are high-risk products. Prices move
        quickly, leverage magnifies losses as well as gains, and you can lose all of the money you
        put in. Only trade with money you can afford to lose.
      </p>

      <h2>No guarantee of results</h2>
      <p>
        Our courses, e-books, strategies and community posts teach methods and a process. They do
        not promise profits, win rates or income. Past results, including any example in a lesson,
        do not predict future results.
      </p>

      <h2>Sample data is not real performance</h2>
      <p>
        Figures labelled “sample” on this site are illustrations of how the journal displays data.
        They are not real accounts or trading results.
      </p>

      <h2>Not personal advice</h2>
      <p>
        We do not know your finances, goals or experience. Nothing here is personal financial or
        investment advice. Consider speaking to a licensed adviser.
      </p>

      <h2>Brokers and local rules</h2>
      <p>
        Brokers listed on this site are third parties, and some links are partner links. Binary
        options and some leveraged products are restricted or not permitted in certain countries,
        including India. It is your responsibility to check the rules where you live before you open
        an account.
      </p>

      <h2>Scams</h2>
      <p>
        We will never ask for your broker password, ask you to send money to “manage” your account,
        or promise fixed returns. Anyone who does is not us.
      </p>
    </LegalPage>
  );
}

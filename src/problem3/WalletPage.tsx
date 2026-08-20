import React, { useMemo } from 'react';
import { WalletRow } from './WalletRow';
import { useWalletBalances, usePrices } from './hooks';

type Blockchain = 'Osmosis' | 'Ethereum' | 'Arbitrum' | 'Zilliqa' | 'Neo';

interface WalletBalance {
  blockchain: Blockchain;
  currency: string;
  amount: number;
}

interface FormattedWalletBalance extends WalletBalance {
  formatted: string;
}

// Explicit surface: only the attributes the root <div> actually consumes.
// Adding another one when genuinely needed is a one-line change here.
interface Props {
  className?: string;
  id?: string;
  children?: React.ReactNode;
}

// Pure static data at module scope: created once, never appears in hook deps.
const PRIORITY_BY_BLOCKCHAIN: Record<Blockchain, number> = {
  Osmosis: 100,
  Ethereum: 50,
  Arbitrum: 30,
  Zilliqa: 20,
  Neo: 20,
};

const getPriority = (blockchain: string): number =>
  PRIORITY_BY_BLOCKCHAIN[blockchain as Blockchain] ?? -99;

// Recommended: wrap WalletRow in React.memo so rows whose props did not
// change skip re-rendering on price ticks. Row styling is left to whatever
// styling solution the project uses — nothing is assumed here.
const WalletPage = ({ className, id, children }: Props) => {
  const balances = useWalletBalances();
  const prices = usePrices();

  // Sort depends on balances only — price ticks must not re-sort the list.
  // Each balance's priority is computed once and reused by filter and sort.
  const sortedBalances = useMemo(
    () =>
      balances
        .map((balance) => ({ balance, priority: getPriority(balance.blockchain) }))
        .filter(({ priority, balance }) => priority > -99 && balance.amount > 0)
        .toSorted((a, b) => b.priority - a.priority)
        .map(({ balance }) => balance),
    [balances],
  );

  const rows = useMemo(
    () =>
      sortedBalances.map((balance) => {
        const usdValue = (prices[balance.currency] ?? 0) * balance.amount;
        const formatted: FormattedWalletBalance = {
          ...balance,
          formatted: balance.amount.toLocaleString(undefined, {
            maximumFractionDigits: 6,
          }),
        };
        return (
          <WalletRow
            key={`${balance.blockchain}:${balance.currency}`}
            amount={balance.amount}
            usdValue={usdValue}
            formattedAmount={formatted.formatted}
          />
        );
      }),
    [sortedBalances, prices],
  );

  return (
    <div className={className} id={id}>
      {rows}
      {children}
    </div>
  );
};

export default WalletPage;

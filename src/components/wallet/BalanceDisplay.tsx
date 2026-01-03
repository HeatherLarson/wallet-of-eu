import { useState } from 'react';
import { useSatsToUsd } from '@/hooks/useExchangeRate';
import { Skeleton } from '@/components/ui/skeleton';

interface BalanceDisplayProps {
  totalBalance: number;
  isLoading?: boolean;
}

export function BalanceDisplay({ totalBalance, isLoading }: BalanceDisplayProps) {
  const [showSats, setShowSats] = useState(true);
  const usdValue = useSatsToUsd(totalBalance);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center py-8 px-4">
        <Skeleton className="h-16 w-48 mb-2" />
        <Skeleton className="h-6 w-24" />
      </div>
    );
  }

  const formatSats = (sats: number): string => {
    return sats.toLocaleString('en-US');
  };

  const formatUsd = (usd: number): string => {
    return usd.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="flex flex-col items-center py-8 px-4">
      <button
        onClick={() => setShowSats(!showSats)}
        className="flex flex-col items-center transition-all duration-300 hover:scale-105 cursor-pointer"
        title={`Click to show in ${showSats ? 'USD' : 'sats'}`}
      >
        <div className="flex items-baseline gap-2">
          <span className="text-5xl sm:text-6xl font-bold tabular-nums text-primary">
            {showSats ? formatSats(totalBalance) : (usdValue !== null ? formatUsd(usdValue) : '...')}
          </span>
          <span className="text-xl sm:text-2xl text-muted-foreground font-medium">
            {showSats ? 'sats' : 'USD'}
          </span>
        </div>
        <div className="text-sm text-muted-foreground mt-2">
          {showSats ? (
            usdValue !== null ? (
              <span>≈ ${formatUsd(usdValue)}</span>
            ) : (
              <Skeleton className="h-4 w-16 inline-block" />
            )
          ) : (
            <span>{formatSats(totalBalance)} sats</span>
          )}
        </div>
      </button>
    </div>
  );
}

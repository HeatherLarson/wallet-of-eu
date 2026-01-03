import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { getBtcUsdRate } from '@/lib/exchangeRateService';

/**
 * Hook to fetch and cache BTC/USD exchange rate
 */
export function useExchangeRate() {
  return useQuery({
    queryKey: ['btc-usd-rate'],
    queryFn: getBtcUsdRate,
    staleTime: 60000,
    refetchInterval: 120000,
    retry: 2,
    retryDelay: 1000,
  });
}

/**
 * Hook to convert sats to USD with current exchange rate
 */
export function useSatsToUsd(sats: number | null | undefined) {
  const { data: rate } = useExchangeRate();
  
  return useMemo(() => {
    if (sats === null || sats === undefined || !rate) return null;
    return (sats / 100_000_000) * rate;
  }, [sats, rate]);
}

/**
 * Hook to convert USD to sats with current exchange rate
 */
export function useUsdToSats(usd: number | null | undefined) {
  const { data: rate } = useExchangeRate();
  
  return useMemo(() => {
    if (usd === null || usd === undefined || !rate) return null;
    return Math.floor((usd / rate) * 100_000_000);
  }, [usd, rate]);
}

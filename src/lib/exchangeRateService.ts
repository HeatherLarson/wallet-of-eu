/**
 * Exchange rate service for fetching BTC/USD rates from Coinbase API
 * 
 * Module-level cache to avoid excessive API calls
 */
const COINBASE_API_URL = "https://api.coinbase.com/v2/exchange-rates";
const CACHE_DURATION_MS = 60000; // 1 minute cache

let cachedRate: number | null = null;
let cacheTimestamp: number = 0;

/**
 * Get the current BTC/USD exchange rate from Coinbase API
 * Uses caching to avoid excessive API calls
 * 
 * @returns Promise resolving to BTC/USD exchange rate
 */
export async function getBtcUsdRate(): Promise<number> {
  const now = Date.now();
  
  // Return cached rate if still valid
  if (cachedRate && (now - cacheTimestamp) < CACHE_DURATION_MS) {
    return cachedRate;
  }

  try {
    const response = await fetch(`${COINBASE_API_URL}?currency=BTC`, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!data?.data?.rates?.USD) {
      throw new Error("Invalid response format from Coinbase API");
    }

    const rate = parseFloat(data.data.rates.USD);
    
    if (isNaN(rate) || rate <= 0) {
      throw new Error(`Invalid exchange rate received: ${data.data.rates.USD}`);
    }

    // Update cache
    cachedRate = rate;
    cacheTimestamp = now;

    return rate;
  } catch (error) {
    // If we have a cached rate, use it as fallback
    if (cachedRate) {
      return cachedRate;
    }

    throw new Error(`Unable to fetch BTC/USD exchange rate`);
  }
}

/**
 * Convert sats to USD using current exchange rate
 */
export async function satsToUsd(sats: number): Promise<number> {
  const rate = await getBtcUsdRate();
  return (sats / 100_000_000) * rate;
}

/**
 * Convert USD to sats using current exchange rate
 */
export async function usdToSats(usdAmount: number): Promise<number> {
  const rate = await getBtcUsdRate();
  return Math.floor((usdAmount / rate) * 100_000_000);
}

/**
 * Clear the cached exchange rate
 */
export function clearCache(): void {
  cachedRate = null;
  cacheTimestamp = 0;
}

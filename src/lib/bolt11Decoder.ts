/**
 * BOLT11 Lightning Invoice Decoder
 * 
 * Decodes BOLT11 invoices and extracts payment amounts
 */

/**
 * Validate if a string is a valid BOLT11 invoice
 */
export function isValidBolt11Invoice(invoice: string): boolean {
  if (!invoice || typeof invoice !== 'string') {
    return false;
  }

  const normalized = invoice.toLowerCase().trim();
  
  // Remove lightning: prefix if present
  const cleanInvoice = normalized.startsWith('lightning:') 
    ? normalized.slice(10) 
    : normalized;
  
  // BOLT11 invoices start with 'lnbc' (mainnet) or 'lntb' (testnet)
  // and contain '1' followed by characters (the bech32 separator)
  return (
    (cleanInvoice.startsWith('lnbc') || cleanInvoice.startsWith('lntb')) && 
    /1[a-z0-9]/.test(cleanInvoice) &&
    cleanInvoice.length > 20
  );
}

/**
 * Decode a BOLT11 invoice and extract the amount in satoshis
 * @returns The amount in satoshis, or null if amount cannot be determined (amountless invoice)
 */
export function decodeBolt11Amount(invoice: string): number | null {
  try {
    if (!invoice || typeof invoice !== 'string') {
      return null;
    }

    let normalizedInvoice = invoice.toLowerCase().trim();
    
    // Remove lightning: prefix if present
    if (normalizedInvoice.startsWith('lightning:')) {
      normalizedInvoice = normalizedInvoice.slice(10);
    }

    if (!isValidBolt11Invoice(normalizedInvoice)) {
      return null;
    }

    // Parse the prefix to extract amount
    // Format: lnbc[amount][suffix] where suffix can be m, u, n, p
    const prefixMatch = normalizedInvoice.match(/^ln(?:bc|tb)(\d*)([munp]?)/);
    if (!prefixMatch) {
      return null;
    }

    const [, amountStr, suffix] = prefixMatch;

    // If no amount specified, return null (amountless invoice)
    if (!amountStr) {
      return null;
    }

    const amount = parseInt(amountStr, 10);
    if (isNaN(amount)) {
      return null;
    }

    // Define multipliers for different denominations
    // m = milli (0.001), u = micro (0.000001), n = nano (0.000000001), p = pico (0.000000000001)
    const multipliers: Record<string, number> = {
      m: 0.001,
      u: 0.000001,
      n: 0.000000001,
      p: 0.000000000001
    };

    // Apply multiplier if suffix exists
    const multiplier = multipliers[suffix] || 1;
    const amountInBitcoin = amount * multiplier;

    // Convert Bitcoin to satoshis (1 Bitcoin = 100,000,000 satoshis)
    const amountInSatoshis = Math.round(amountInBitcoin * 100_000_000);

    return amountInSatoshis;
  } catch (error) {
    console.error('Error decoding BOLT11 invoice:', error);
    return null;
  }
}

/**
 * Clean and normalize an invoice string
 */
export function cleanInvoice(invoice: string): string {
  let cleaned = invoice.trim().toLowerCase();
  if (cleaned.startsWith('lightning:')) {
    cleaned = cleaned.slice(10);
  }
  return cleaned;
}

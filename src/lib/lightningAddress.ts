/**
 * Lightning Address Implementation
 * 
 * Resolves Lightning addresses to invoices via LNURL-pay protocol
 */

export interface LNURLPayResponse {
  status?: 'OK' | 'ERROR';
  tag: 'payRequest';
  commentAllowed?: number;
  minSendable: number;
  maxSendable: number;
  metadata: string;
  callback: string;
}

export interface LNURLInvoiceResponse {
  status?: 'OK' | 'ERROR';
  reason?: string;
  pr?: string;
}

export interface GetInvoiceParams {
  lightningAddress: string;
  amountSats: number;
  comment?: string;
}

/**
 * Validate if a string is a valid Lightning address
 */
export function isValidLightningAddress(address: string): boolean {
  if (!address || typeof address !== 'string') {
    return false;
  }

  const trimmed = address.trim();
  const parts = trimmed.split('@');
  
  if (parts.length !== 2) {
    return false;
  }

  const [username, domain] = parts;
  
  if (!username || username.length === 0) {
    return false;
  }

  if (!domain || !domain.includes('.')) {
    return false;
  }

  const domainParts = domain.split('.');
  if (domainParts.length < 2 || domainParts[domainParts.length - 1].length < 2) {
    return false;
  }

  return true;
}

/**
 * Resolve Lightning address to LNURL-pay endpoint
 */
export async function resolveLightningAddress(
  lightningAddress: string
): Promise<LNURLPayResponse> {
  if (!isValidLightningAddress(lightningAddress)) {
    throw new Error('Invalid Lightning address format');
  }

  const [username, domain] = lightningAddress.split('@');
  const lnurlEndpoint = `https://${domain}/.well-known/lnurlp/${username}`;
  
  const response = await fetch(lnurlEndpoint, {
    headers: { 'Accept': 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to resolve Lightning address: ${response.status}`);
  }

  const data: LNURLPayResponse = await response.json();

  if (data.status && data.status !== 'OK') {
    throw new Error('LNURL endpoint returned error status');
  }

  if (data.tag !== 'payRequest') {
    throw new Error(`Unexpected LNURL tag: ${data.tag}`);
  }

  return data;
}

/**
 * Get BOLT11 invoice from Lightning address
 */
export async function getInvoiceFromLightningAddress(
  params: GetInvoiceParams
): Promise<string> {
  const { lightningAddress, amountSats, comment } = params;

  if (!isValidLightningAddress(lightningAddress)) {
    throw new Error('Invalid Lightning address format');
  }

  if (amountSats <= 0) {
    throw new Error('Amount must be greater than 0');
  }

  // Resolve LNURL-pay endpoint
  const lnurlData = await resolveLightningAddress(lightningAddress);

  // Validate amount
  const minSats = lnurlData.minSendable / 1000;
  const maxSats = lnurlData.maxSendable / 1000;

  if (amountSats < minSats) {
    throw new Error(`Amount ${amountSats} sats is below minimum ${minSats} sats`);
  }

  if (amountSats > maxSats) {
    throw new Error(`Amount ${amountSats} sats exceeds maximum ${maxSats} sats`);
  }

  // Request invoice
  const amountMsats = amountSats * 1000;
  const callbackUrl = new URL(lnurlData.callback);
  callbackUrl.searchParams.set('amount', amountMsats.toString());

  if (comment && lnurlData.commentAllowed) {
    if (comment.length > lnurlData.commentAllowed) {
      throw new Error(`Comment length ${comment.length} exceeds maximum ${lnurlData.commentAllowed}`);
    }
    callbackUrl.searchParams.set('comment', comment);
  }

  const invoiceResponse = await fetch(callbackUrl.toString(), {
    headers: { 'Accept': 'application/json' },
  });

  if (!invoiceResponse.ok) {
    throw new Error(`Failed to get invoice: ${invoiceResponse.status}`);
  }

  const invoiceData: LNURLInvoiceResponse = await invoiceResponse.json();

  if (invoiceData.pr) {
    return invoiceData.pr;
  }

  if (invoiceData.status && invoiceData.status !== 'OK') {
    throw new Error(`Invoice generation failed: ${invoiceData.reason || 'Unknown error'}`);
  }

  throw new Error('No invoice returned from provider');
}

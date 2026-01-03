import { useState, useEffect } from 'react';
import { useSeoMeta } from '@unhead/react';
import { useToast } from '@/hooks/useToast';
import { useCashu } from '@/hooks/wallet/useCashu';
import { useHistoryManager } from '@/hooks/wallet/useHistoryManager';
import { WalletHeader } from '@/components/wallet/WalletHeader';
import { BalanceDisplay } from '@/components/wallet/BalanceDisplay';
import { ActionButtons } from '@/components/wallet/ActionButtons';
import { TransactionHistory } from '@/components/wallet/TransactionHistory';
import { ReceiveDrawer } from '@/components/wallet/ReceiveDrawer';
import { SendDrawer } from '@/components/wallet/SendDrawer';
import { ScannerDrawer } from '@/components/wallet/ScannerDrawer';
import type { QRScanResult } from '@/hooks/useQRCodeScanner';
import { isValidBolt11Invoice, decodeBolt11Amount } from '@/lib/bolt11Decoder';
import { isValidLightningAddress } from '@/lib/lightningAddress';
import { useTheme } from '@/hooks/useTheme';

export default function Index() {
  useSeoMeta({
    title: 'Satoshi Wallet',
    description: 'A beautiful Lightning wallet inspired by Wallet of Satoshi',
  });

  // Force dark theme for WoS-like design
  const { setTheme } = useTheme();
  useEffect(() => {
    setTheme('dark');
  }, [setTheme]);

  const { toast } = useToast();
  
  // Wallet state
  const {
    coco,
    repositories,
    balances,
    mints,
    totalBalance,
    isInitialized,
    isLoading,
    refreshMints,
  } = useCashu();

  const {
    historyEntries,
    isLoadingHistory,
  } = useHistoryManager({ coco, isInitialized });

  // Active mint - auto-select first mint if none selected
  const [activeMintUrl, setActiveMintUrl] = useState<string | null>(null);
  
  useEffect(() => {
    if (!activeMintUrl && mints.length > 0) {
      setActiveMintUrl(mints[0].url);
    }
  }, [activeMintUrl, mints]);

  // Drawer states
  const [showReceive, setShowReceive] = useState(false);
  const [showSend, setShowSend] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  // Pre-filled send data from scanner
  const [prefillInvoice, setPrefillInvoice] = useState<string | null>(null);
  const [prefillAddress, setPrefillAddress] = useState<string | null>(null);

  const handleScanResult = (result: QRScanResult) => {
    switch (result.type) {
      case 'lightning_invoice':
        setPrefillInvoice(result.value);
        setShowSend(true);
        break;
      case 'lightning_address':
        setPrefillAddress(result.value);
        setShowSend(true);
        break;
      case 'cashu_token':
        // Handle Cashu token receive
        handleCashuToken(result.value);
        break;
      default:
        toast({ 
          variant: 'destructive', 
          title: 'Unknown Format', 
          description: 'Could not recognize the scanned content' 
        });
    }
  };

  const handleCashuToken = async (token: string) => {
    if (!coco) return;
    
    try {
      await coco.wallet.receive(token);
      toast({ title: 'Token Received!', description: 'Cashu token redeemed successfully' });
    } catch (err) {
      // Check for unknown mint error and auto-add
      const errorMessage = err instanceof Error ? err.message : String(err);
      if (errorMessage.includes('Mint') && errorMessage.includes('is not known')) {
        const mintUrlMatch = errorMessage.match(/Mint (https?:\/\/[^\s]+)/);
        if (mintUrlMatch) {
          try {
            await coco.mint.addMint(mintUrlMatch[1], { trusted: true });
            await coco.wallet.receive(token);
            toast({ title: 'Token Received!', description: 'Cashu token redeemed and mint added' });
            await refreshMints();
            return;
          } catch (retryErr) {
            toast({ variant: 'destructive', title: 'Failed', description: retryErr instanceof Error ? retryErr.message : 'Unknown error' });
          }
        }
      }
      toast({ variant: 'destructive', title: 'Failed', description: err instanceof Error ? err.message : 'Unknown error' });
    }
  };

  // Get balance for active mint (for send limit)
  const activeMintBalance = activeMintUrl ? (balances[activeMintUrl] || 0) : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <WalletHeader
        coco={coco}
        mints={mints}
        repositories={repositories}
        refreshMints={refreshMints}
        activeMintUrl={activeMintUrl}
        setActiveMintUrl={setActiveMintUrl}
        balances={balances}
      />

      {/* Balance */}
      <BalanceDisplay 
        totalBalance={totalBalance} 
        isLoading={isLoading} 
      />

      {/* Action Buttons */}
      <ActionButtons
        onReceive={() => setShowReceive(true)}
        onSend={() => setShowSend(true)}
        onScan={() => setShowScanner(true)}
        disabled={!isInitialized}
      />

      {/* Transaction History */}
      <TransactionHistory
        entries={historyEntries}
        isLoading={isLoadingHistory}
      />

      {/* Receive Drawer */}
      <ReceiveDrawer
        isOpen={showReceive}
        onClose={() => setShowReceive(false)}
        coco={coco}
        activeMintUrl={activeMintUrl}
      />

      {/* Send Drawer */}
      <SendDrawer
        isOpen={showSend}
        onClose={() => {
          setShowSend(false);
          setPrefillInvoice(null);
          setPrefillAddress(null);
        }}
        coco={coco}
        activeMintUrl={activeMintUrl}
        maxBalance={activeMintBalance}
      />

      {/* Scanner Drawer */}
      <ScannerDrawer
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onResult={handleScanResult}
      />

      {/* Footer */}
      <div className="mt-auto px-4 py-4 text-center">
        <p className="text-xs text-muted-foreground">
          Vibed with{' '}
          <a 
            href="https://shakespeare.diy" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Shakespeare
          </a>
          {' '}&{' '}
          <a 
            href="https://soapbox.pub/mkstack" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            MKStack
          </a>
        </p>
      </div>
    </div>
  );
}

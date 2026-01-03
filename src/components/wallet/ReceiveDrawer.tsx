import { useState, useRef, useEffect } from 'react';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Zap, Copy, Check, X } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useQRCodeGenerator } from '@/hooks/useQRCodeGenerator';
import { useSatsToUsd } from '@/hooks/useExchangeRate';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

type Manager = Awaited<typeof import('coco-cashu-core').initializeCoco> extends (...args: unknown[]) => Promise<infer R> ? R : never;

interface ReceiveDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  coco: Manager | null;
  activeMintUrl: string | null;
}

export function ReceiveDrawer({ isOpen, onClose, coco, activeMintUrl }: ReceiveDrawerProps) {
  const { toast } = useToast();
  const { generateQRCode } = useQRCodeGenerator();
  
  const [amount, setAmount] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [invoice, setInvoice] = useState<{
    quoteId: string;
    request: string;
    qrCode: string;
    amount: number;
    expiry: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const usdValue = useSatsToUsd(invoice?.amount || 0);

  // Reset state when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setAmount('');
      setInvoice(null);
      setCopied(false);
      setTimeRemaining(null);
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    }
  }, [isOpen]);

  // Countdown timer
  useEffect(() => {
    if (!invoice?.expiry) return;
    
    const updateTimer = () => {
      const remaining = invoice.expiry - Math.floor(Date.now() / 1000);
      if (remaining <= 0) {
        setTimeRemaining(0);
        toast({ variant: 'destructive', title: 'Invoice Expired', description: 'Please create a new invoice' });
        setInvoice(null);
      } else {
        setTimeRemaining(remaining);
      }
    };
    
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [invoice?.expiry, toast]);

  const handleCreateInvoice = async () => {
    if (!coco || !amount || !activeMintUrl) return;
    
    const amountNum = parseInt(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({ variant: 'destructive', title: 'Invalid Amount', description: 'Please enter a valid amount' });
      return;
    }

    setIsCreating(true);
    try {
      const quote = await coco.quotes.createMintQuote(activeMintUrl, amountNum);
      const qrCode = await generateQRCode(quote.request);
      
      setInvoice({
        quoteId: quote.quote,
        request: quote.request,
        qrCode,
        amount: amountNum,
        expiry: quote.expiry,
      });

      // Listen for payment
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }

      const unsubscribe = coco.on('mint-quote:redeemed', (payload: unknown) => {
        const redeemedQuote = payload as { quoteId?: string };
        if (redeemedQuote.quoteId === quote.quote) {
          toast({ title: 'Payment Received!', description: `${amountNum.toLocaleString()} sats added to your wallet` });
          onClose();
          unsubscribeRef.current = null;
          unsubscribe();
        }
      });

      unsubscribeRef.current = unsubscribe;
    } catch (err) {
      toast({ variant: 'destructive', title: 'Failed', description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!invoice) return;
    try {
      await navigator.clipboard.writeText(invoice.request);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Copy Failed', description: 'Could not copy to clipboard' });
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-h-[90vh]">
        <DrawerHeader className="text-center">
          <DrawerTitle className="text-2xl font-bold">Receive</DrawerTitle>
          <VisuallyHidden.Root asChild>
            <DrawerDescription>
              Create a Lightning invoice to receive sats
            </DrawerDescription>
          </VisuallyHidden.Root>
        </DrawerHeader>
        
        <div className="px-4 pb-8 pb-safe-bottom">
          {!activeMintUrl ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Please select a mint in settings first</p>
            </div>
          ) : !invoice ? (
            // Amount input
            <div className="space-y-6">
              <div className="text-center text-muted-foreground text-sm">
                Enter amount to receive via Lightning
              </div>
              <Input
                type="number"
                placeholder="Amount in sats"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateInvoice()}
                className="h-14 text-center text-xl"
                autoFocus
              />
              <Button
                onClick={handleCreateInvoice}
                disabled={!amount || isCreating}
                className="w-full h-14 text-lg rounded-xl"
              >
                <Zap className="h-5 w-5 mr-2" />
                {isCreating ? 'Creating...' : 'Create Invoice'}
              </Button>
            </div>
          ) : (
            // Invoice display
            <div className="space-y-4">
              {/* Close button for invoice view */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setInvoice(null)}
                className="absolute top-4 right-4"
              >
                <X className="h-5 w-5" />
              </Button>

              {/* Timer */}
              {timeRemaining !== null && (
                <div className="text-center">
                  <span className={`text-sm ${timeRemaining < 60 ? 'text-destructive' : 'text-muted-foreground'}`}>
                    Expires in {formatTime(timeRemaining)}
                  </span>
                </div>
              )}

              {/* QR Code */}
              <div className="flex justify-center">
                <div className="bg-white p-4 rounded-2xl shadow-lg">
                  <img
                    src={invoice.qrCode}
                    alt="Lightning Invoice QR Code"
                    className="w-56 h-56"
                  />
                </div>
              </div>

              {/* Amount */}
              <div className="text-center">
                <p className="text-3xl font-bold text-primary">
                  {invoice.amount.toLocaleString()} sats
                </p>
                {usdValue !== null && (
                  <p className="text-muted-foreground">≈ ${usdValue.toFixed(2)}</p>
                )}
              </div>

              {/* Copy button */}
              <Button
                onClick={handleCopy}
                variant="outline"
                className="w-full h-12"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-2 text-green-500" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy Invoice
                  </>
                )}
              </Button>

              {/* Invoice preview */}
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground font-mono break-all">
                  {invoice.request.slice(0, 40)}...
                </p>
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

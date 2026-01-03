import { useState, useEffect } from 'react';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Zap, ArrowRight, X, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useLightningAddress } from '@/hooks/useLightningAddress';
import { decodeBolt11Amount, isValidBolt11Invoice } from '@/lib/bolt11Decoder';
import { isValidLightningAddress } from '@/lib/lightningAddress';
import { useSatsToUsd } from '@/hooks/useExchangeRate';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

type Manager = Awaited<typeof import('coco-cashu-core').initializeCoco> extends (...args: unknown[]) => Promise<infer R> ? R : never;

interface SendDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  coco: Manager | null;
  activeMintUrl: string | null;
  maxBalance: number;
}

type SendStep = 'input' | 'amount' | 'confirm';

export function SendDrawer({ isOpen, onClose, coco, activeMintUrl, maxBalance }: SendDrawerProps) {
  const { toast } = useToast();
  const { getInvoice, isLoading: isResolvingAddress } = useLightningAddress();
  
  const [step, setStep] = useState<SendStep>('input');
  const [input, setInput] = useState('');
  const [amount, setAmount] = useState('');
  const [pendingAddress, setPendingAddress] = useState<string | null>(null);
  const [pendingInvoice, setPendingInvoice] = useState<string | null>(null);
  const [decodedAmount, setDecodedAmount] = useState<number | null>(null);
  const [isSending, setIsSending] = useState(false);

  const usdValue = useSatsToUsd(decodedAmount || 0);

  // Reset state when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setStep('input');
      setInput('');
      setAmount('');
      setPendingAddress(null);
      setPendingInvoice(null);
      setDecodedAmount(null);
    }
  }, [isOpen]);

  const handleInputSubmit = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    // Check if it's a Lightning invoice
    if (isValidBolt11Invoice(trimmed)) {
      const invoiceAmount = decodeBolt11Amount(trimmed);
      if (invoiceAmount !== null) {
        setPendingInvoice(trimmed);
        setDecodedAmount(invoiceAmount);
        setStep('confirm');
      } else {
        toast({ variant: 'destructive', title: 'Invalid Invoice', description: 'Could not decode invoice amount' });
      }
      return;
    }

    // Check if it's a Lightning address
    if (isValidLightningAddress(trimmed)) {
      setPendingAddress(trimmed);
      setStep('amount');
      return;
    }

    toast({ variant: 'destructive', title: 'Invalid Input', description: 'Enter a Lightning invoice or address' });
  };

  const handleAmountSubmit = async () => {
    if (!pendingAddress || !amount) return;

    const amountNum = parseInt(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({ variant: 'destructive', title: 'Invalid Amount', description: 'Please enter a valid amount' });
      return;
    }

    if (amountNum > maxBalance) {
      toast({ variant: 'destructive', title: 'Insufficient Balance', description: `You only have ${maxBalance.toLocaleString()} sats` });
      return;
    }

    try {
      const invoice = await getInvoice({
        lightningAddress: pendingAddress,
        amountSats: amountNum,
      });
      setPendingInvoice(invoice);
      setDecodedAmount(amountNum);
      setStep('confirm');
    } catch (err) {
      toast({ variant: 'destructive', title: 'Failed', description: err instanceof Error ? err.message : 'Could not get invoice' });
    }
  };

  const handleConfirm = async () => {
    if (!coco || !pendingInvoice || !activeMintUrl || decodedAmount === null) return;

    if (decodedAmount > maxBalance) {
      toast({ variant: 'destructive', title: 'Insufficient Balance', description: `You only have ${maxBalance.toLocaleString()} sats` });
      return;
    }

    setIsSending(true);
    try {
      const meltQuote = await coco.quotes.createMeltQuote(activeMintUrl, pendingInvoice);
      await coco.quotes.payMeltQuote(activeMintUrl, meltQuote.quote);
      
      toast({ title: 'Payment Sent!', description: `${decodedAmount.toLocaleString()} sats sent successfully` });
      onClose();
    } catch (err) {
      toast({ variant: 'destructive', title: 'Payment Failed', description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsSending(false);
    }
  };

  const handleBack = () => {
    if (step === 'confirm') {
      if (pendingAddress) {
        setStep('amount');
        setPendingInvoice(null);
        setDecodedAmount(null);
      } else {
        setStep('input');
        setPendingInvoice(null);
        setDecodedAmount(null);
      }
    } else if (step === 'amount') {
      setStep('input');
      setPendingAddress(null);
      setAmount('');
    }
  };

  const truncateAddress = (addr: string) => {
    if (addr.length <= 24) return addr;
    return `${addr.slice(0, 12)}...${addr.slice(-10)}`;
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-h-[90vh]">
        <DrawerHeader className="text-center">
          <DrawerTitle className="text-2xl font-bold">Send</DrawerTitle>
          <VisuallyHidden.Root asChild>
            <DrawerDescription>
              Send sats via Lightning
            </DrawerDescription>
          </VisuallyHidden.Root>
        </DrawerHeader>
        
        <div className="px-4 pb-8 pb-safe-bottom">
          {!activeMintUrl ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Please select a mint in settings first</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Back button for steps 2 and 3 */}
              {step !== 'input' && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBack}
                  className="absolute top-4 left-4"
                >
                  <X className="h-5 w-5" />
                </Button>
              )}

              {/* Step indicator */}
              {(pendingAddress || pendingInvoice) && (
                <div className="flex items-center justify-center gap-2 text-sm">
                  <span className="inline-flex items-center px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg">
                    <span className="font-semibold text-primary">To:</span>
                    <span className="ml-2 text-foreground font-mono">
                      {pendingAddress ? truncateAddress(pendingAddress) : 'Invoice'}
                    </span>
                  </span>
                </div>
              )}

              {step === 'input' && (
                // Step 1: Input
                <>
                  <div className="text-center text-muted-foreground text-sm">
                    Enter invoice or Lightning address
                  </div>
                  <Input
                    placeholder="lnbc... or user@domain.com"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleInputSubmit()}
                    className="h-14 text-center"
                    autoFocus
                  />
                  <Button
                    onClick={handleInputSubmit}
                    disabled={!input.trim()}
                    className="w-full h-14 text-lg rounded-xl"
                  >
                    <ArrowRight className="h-5 w-5 mr-2" />
                    Continue
                  </Button>
                </>
              )}

              {step === 'amount' && (
                // Step 2: Amount for Lightning address
                <>
                  <div className="text-center text-muted-foreground text-sm">
                    Enter amount to send
                  </div>
                  <Input
                    type="number"
                    placeholder="Amount in sats"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAmountSubmit()}
                    className="h-14 text-center text-xl"
                    autoFocus
                  />
                  <div className="text-center text-xs text-muted-foreground">
                    Available: {maxBalance.toLocaleString()} sats
                  </div>
                  <Button
                    onClick={handleAmountSubmit}
                    disabled={!amount || isResolvingAddress}
                    className="w-full h-14 text-lg rounded-xl"
                  >
                    {isResolvingAddress ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Getting Invoice...
                      </>
                    ) : (
                      <>
                        <ArrowRight className="h-5 w-5 mr-2" />
                        Continue
                      </>
                    )}
                  </Button>
                </>
              )}

              {step === 'confirm' && decodedAmount !== null && (
                // Step 3: Confirmation
                <>
                  <div className="text-center space-y-2 py-4">
                    <p className="text-5xl font-bold text-primary">
                      {decodedAmount.toLocaleString()}
                    </p>
                    <p className="text-xl text-muted-foreground">sats</p>
                    {usdValue !== null && (
                      <p className="text-muted-foreground">≈ ${usdValue.toFixed(2)}</p>
                    )}
                  </div>
                  <Button
                    onClick={handleConfirm}
                    disabled={isSending}
                    className="w-full h-14 text-lg rounded-xl"
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Zap className="h-5 w-5 mr-2" />
                        Confirm & Send
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

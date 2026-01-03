import { useEffect, useCallback } from 'react';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useQRCodeScanner, classifyQRCode, type QRScanResult } from '@/hooks/useQRCodeScanner';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

interface ScannerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onResult: (result: QRScanResult) => void;
}

export function ScannerDrawer({ isOpen, onClose, onResult }: ScannerDrawerProps) {
  const { toast } = useToast();
  const { startScanning, stopScanning, error } = useQRCodeScanner();

  const handleResult = useCallback((result: QRScanResult) => {
    stopScanning();
    onResult(result);
    onClose();
  }, [stopScanning, onResult, onClose]);

  useEffect(() => {
    if (isOpen) {
      // Small delay to ensure the DOM element is rendered
      const timer = setTimeout(() => {
        startScanning(handleResult);
      }, 100);
      return () => clearTimeout(timer);
    } else {
      stopScanning();
    }
  }, [isOpen, startScanning, stopScanning, handleResult]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        toast({ variant: 'destructive', title: 'Empty Clipboard', description: 'No text found in clipboard' });
        return;
      }
      
      const result = classifyQRCode(text.trim());
      handleResult(result);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Paste Failed', description: 'Could not read clipboard' });
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-h-[90vh]">
        <DrawerHeader className="text-center">
          <DrawerTitle className="text-2xl font-bold">Scan QR Code</DrawerTitle>
          <VisuallyHidden.Root asChild>
            <DrawerDescription>
              Scan a Lightning invoice, address, or Cashu token
            </DrawerDescription>
          </VisuallyHidden.Root>
        </DrawerHeader>
        
        <div className="px-4 pb-8 pb-safe-bottom space-y-4">
          {/* Scanner viewport */}
          <div className="relative w-full aspect-square max-w-[300px] mx-auto">
            <div
              id="qr-reader"
              className="w-full h-full rounded-2xl overflow-hidden bg-muted"
            />
            
            {/* Error overlay */}
            {error && (
              <div className="absolute inset-x-4 top-4 p-3 bg-destructive text-destructive-foreground rounded-lg text-center text-sm">
                {error}
              </div>
            )}
            
            {/* Corner decorations */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 left-0 w-12 h-12 border-t-4 border-l-4 border-primary rounded-tl-2xl" />
              <div className="absolute top-0 right-0 w-12 h-12 border-t-4 border-r-4 border-primary rounded-tr-2xl" />
              <div className="absolute bottom-0 left-0 w-12 h-12 border-b-4 border-l-4 border-primary rounded-bl-2xl" />
              <div className="absolute bottom-0 right-0 w-12 h-12 border-b-4 border-r-4 border-primary rounded-br-2xl" />
            </div>
          </div>

          {/* Paste button */}
          <Button
            onClick={handlePaste}
            variant="outline"
            className="w-full h-12"
          >
            <Clipboard className="h-4 w-4 mr-2" />
            Paste from Clipboard
          </Button>
          
          <p className="text-center text-xs text-muted-foreground">
            Scan Lightning invoices, addresses, or Cashu tokens
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

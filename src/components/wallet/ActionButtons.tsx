import { ArrowDown, ArrowUp, Scan } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ActionButtonsProps {
  onReceive: () => void;
  onSend: () => void;
  onScan: () => void;
  disabled?: boolean;
}

export function ActionButtons({ onReceive, onSend, onScan, disabled }: ActionButtonsProps) {
  return (
    <div className="flex items-center justify-center gap-4 px-4 py-6">
      <Button
        onClick={onReceive}
        disabled={disabled}
        className="flex-1 max-w-[140px] h-14 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold text-base shadow-lg shadow-primary/20 transition-all duration-200 hover:shadow-xl hover:shadow-primary/30"
      >
        <ArrowDown className="h-5 w-5 mr-2" />
        Receive
      </Button>
      
      <Button
        onClick={onScan}
        disabled={disabled}
        variant="outline"
        className="h-14 w-14 rounded-xl border-2 border-border hover:border-primary hover:bg-primary/10 transition-all duration-200"
      >
        <Scan className="h-6 w-6" />
      </Button>
      
      <Button
        onClick={onSend}
        disabled={disabled}
        variant="outline"
        className="flex-1 max-w-[140px] h-14 rounded-xl border-2 border-border hover:border-primary hover:bg-primary/10 font-semibold text-base transition-all duration-200"
      >
        <ArrowUp className="h-5 w-5 mr-2" />
        Send
      </Button>
    </div>
  );
}

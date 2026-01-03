import { ArrowDown, ArrowUp, Clock, Zap } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import type { HistoryEntry } from 'coco-cashu-core';
import { useSatsToUsd } from '@/hooks/useExchangeRate';

interface TransactionHistoryProps {
  entries: HistoryEntry[];
  isLoading: boolean;
}

function TransactionItem({ entry }: { entry: HistoryEntry }) {
  const isReceive = entry.type === 'mint' || entry.type === 'receive';
  const amount = entry.amount || 0;
  const usdValue = useSatsToUsd(amount);
  
  const getIcon = () => {
    switch (entry.type) {
      case 'mint':
        return <Zap className="h-4 w-4 text-primary" />;
      case 'melt':
        return <Zap className="h-4 w-4 text-muted-foreground" />;
      case 'receive':
        return <ArrowDown className="h-4 w-4 text-green-500" />;
      case 'send':
        return <ArrowUp className="h-4 w-4 text-red-400" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getLabel = () => {
    switch (entry.type) {
      case 'mint':
        return 'Lightning Receive';
      case 'melt':
        return 'Lightning Send';
      case 'receive':
        return 'Token Received';
      case 'send':
        return 'Token Sent';
      default:
        return entry.type;
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (hours < 1) {
      const minutes = Math.floor(diff / (1000 * 60));
      return minutes < 1 ? 'Just now' : `${minutes}m ago`;
    }
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex items-center justify-between py-3 px-4 hover:bg-muted/50 transition-colors rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          {getIcon()}
        </div>
        <div>
          <p className="text-sm font-medium">{getLabel()}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(entry.createdAt)}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-sm font-semibold ${isReceive ? 'text-green-500' : 'text-red-400'}`}>
          {isReceive ? '+' : '-'}{amount.toLocaleString()} sats
        </p>
        {usdValue !== null && (
          <p className="text-xs text-muted-foreground">
            ≈ ${usdValue.toFixed(2)}
          </p>
        )}
      </div>
    </div>
  );
}

export function TransactionHistory({ entries, isLoading }: TransactionHistoryProps) {
  if (isLoading) {
    return (
      <div className="flex-1 px-4">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">History</h2>
        </div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-24 mb-1" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 px-4 pb-4">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">History</h2>
      </div>
      
      {entries.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
            <Clock className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-sm">No transactions yet</p>
          <p className="text-muted-foreground text-xs mt-1">Your transaction history will appear here</p>
        </div>
      ) : (
        <ScrollArea className="h-[calc(100vh-420px)] min-h-[200px]">
          <div className="space-y-1">
            {entries.map((entry, index) => (
              <TransactionItem key={entry.id || index} entry={entry} />
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Plus, Trash2, Check, Server } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useMintManager, type CashuMint, getCleanMintLabel } from '@/hooks/wallet/useMintManager';
import type { Repositories } from 'coco-cashu-core';

type Manager = Awaited<typeof import('coco-cashu-core').initializeCoco> extends (...args: unknown[]) => Promise<infer R> ? R : never;

interface MintManagerProps {
  coco: Manager | null;
  mints: CashuMint[];
  repositories: Repositories | null;
  refreshMints: () => Promise<void>;
  activeMintUrl: string | null;
  setActiveMintUrl: (url: string | null) => void;
  balances: { [mintUrl: string]: number };
}

export function MintManager({
  coco,
  mints,
  repositories,
  refreshMints,
  activeMintUrl,
  setActiveMintUrl,
  balances,
}: MintManagerProps) {
  const {
    mintUrl,
    setMintUrl,
    handleAddMint,
    handleRemoveMintClick,
    handleConfirmRemoveMint,
    mintToRemove,
    showRemoveMintModal,
    setShowRemoveMintModal,
  } = useMintManager({
    coco,
    mints,
    repositories,
    refreshMints,
  });

  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    setIsAdding(true);
    await handleAddMint();
    setIsAdding(false);
  };

  return (
    <>
      <Card className="border-0 shadow-none">
        <CardHeader className="px-0">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Server className="h-5 w-5" />
            Mints
          </CardTitle>
        </CardHeader>
        <CardContent className="px-0 space-y-4">
          {/* Add Mint */}
          <div className="flex gap-2">
            <Input
              placeholder="mint.example.com"
              value={mintUrl}
              onChange={(e) => setMintUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd();
              }}
              className="flex-1"
            />
            <Button onClick={handleAdd} disabled={!mintUrl.trim() || isAdding} size="icon">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Mint List */}
          <div className="space-y-2">
            {mints.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No mints configured. Add a mint to get started.
              </p>
            ) : (
              mints.map((mint) => {
                const isActive = activeMintUrl === mint.url;
                const balance = balances[mint.url] || 0;
                
                return (
                  <div
                    key={mint.url}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                      isActive 
                        ? 'bg-primary/10 border-primary' 
                        : 'bg-muted/50 border-transparent hover:bg-muted'
                    }`}
                  >
                    <button
                      onClick={() => setActiveMintUrl(mint.url)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        {isActive && <Check className="h-4 w-4 text-primary" />}
                        <div>
                          <p className="text-sm font-medium truncate max-w-[200px]">
                            {getCleanMintLabel(mint)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {balance.toLocaleString()} sats
                          </p>
                        </div>
                      </div>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleRemoveMintClick(mint)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Remove Mint Confirmation */}
      <AlertDialog open={showRemoveMintModal} onOpenChange={setShowRemoveMintModal}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Mint</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{' '}
              <strong>{mintToRemove ? getCleanMintLabel(mintToRemove) : ''}</strong>?
              {mintToRemove && balances[mintToRemove.url] > 0 && (
                <span className="block mt-2 text-destructive font-medium">
                  Warning: You have {balances[mintToRemove.url].toLocaleString()} sats in this mint!
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmRemoveMint} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

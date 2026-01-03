import { useState } from 'react';
import { Settings, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { MintManager } from './MintManager';
import type { CashuMint } from '@/hooks/wallet/useMintManager';
import type { Repositories } from 'coco-cashu-core';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

type Manager = Awaited<typeof import('coco-cashu-core').initializeCoco> extends (...args: unknown[]) => Promise<infer R> ? R : never;

interface WalletHeaderProps {
  coco: Manager | null;
  mints: CashuMint[];
  repositories: Repositories | null;
  refreshMints: () => Promise<void>;
  activeMintUrl: string | null;
  setActiveMintUrl: (url: string | null) => void;
  balances: { [mintUrl: string]: number };
}

export function WalletHeader({
  coco,
  mints,
  repositories,
  refreshMints,
  activeMintUrl,
  setActiveMintUrl,
  balances,
}: WalletHeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-2">
        <div className="flex items-center">
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-yellow-500 bg-clip-text text-transparent">
            SATOSHI
          </span>
          <span className="text-xl font-light text-muted-foreground ml-1">
            WALLET
          </span>
        </div>
      </div>

      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Settings
            </SheetTitle>
            <VisuallyHidden.Root asChild>
              <SheetDescription>
                Manage your mints and wallet settings
              </SheetDescription>
            </VisuallyHidden.Root>
          </SheetHeader>
          <div className="mt-6">
            <MintManager
              coco={coco}
              mints={mints}
              repositories={repositories}
              refreshMints={refreshMints}
              activeMintUrl={activeMintUrl}
              setActiveMintUrl={setActiveMintUrl}
              balances={balances}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

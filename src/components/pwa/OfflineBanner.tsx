import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { Button } from '@/src/components/ui/button';

export const OfflineBanner: React.FC = () => {
  const { isOnline, isChecking, recheckConnection } = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      className="bg-amber-50 border-b border-amber-200 text-amber-950 px-4 py-2.5 text-xs z-50"
      role="status"
      aria-live="polite"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2">
          <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
          <span className="leading-snug">
            <strong>You&apos;re offline.</strong> Cached interface views remain available; live products, vendor updates, authentication, and WhatsApp checkout require an internet connection.
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isChecking}
          onClick={recheckConnection}
          className="h-8 bg-amber-100 border-amber-300 text-amber-950 hover:bg-amber-200 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          <span>{isChecking ? 'Checking...' : 'Retry'}</span>
        </Button>
      </div>
    </div>
  );
};

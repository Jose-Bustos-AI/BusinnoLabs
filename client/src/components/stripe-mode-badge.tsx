import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle } from "lucide-react";

interface PaymentStatus {
  nodeEnv: string;
  backendKeyPrefix: string;
  frontendKeyPrefix: string;
  webhookConfigured: boolean;
  stripeMode: 'test' | 'live';
  timestamp: string;
}

export default function StripeModeBadge() {
  const { data: status } = useQuery<PaymentStatus>({
    queryKey: ['/api/payments/status'],
    staleTime: 60000, // Cache for 1 minute
    enabled: import.meta.env.DEV, // Only show in development
  });

  // Only show in development mode
  if (!import.meta.env.DEV || !status) {
    return null;
  }

  const isTestMode = status.stripeMode === 'test';
  
  return (
    <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg border" data-testid="stripe-mode-badge">
      <div className="flex items-center gap-1">
        {isTestMode ? (
          <Shield className="h-4 w-4 text-blue-600" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-orange-600" />
        )}
        
        <Badge 
          variant={isTestMode ? "secondary" : "destructive"}
          className={isTestMode ? "bg-blue-100 text-blue-800" : "bg-orange-100 text-orange-800"}
        >
          Stripe {status.stripeMode.toUpperCase()}
        </Badge>
      </div>
      
      <div className="text-xs text-muted-foreground">
        Backend: {status.backendKeyPrefix} | Frontend: {status.frontendKeyPrefix}
        {status.webhookConfigured && " | Webhook: ✓"}
      </div>
    </div>
  );
}
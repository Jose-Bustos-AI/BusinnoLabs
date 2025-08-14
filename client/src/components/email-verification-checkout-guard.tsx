import { useState } from "react";
import { AlertTriangle, Mail } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuthStore } from "@/store/auth-store";

interface EmailVerificationCheckoutGuardProps {
  onVerified: () => void;
  productTitle?: string;
}

export default function EmailVerificationCheckoutGuard({ onVerified, productTitle }: EmailVerificationCheckoutGuardProps) {
  // Skip guard completely in development
  if (import.meta.env.DEV) {
    return null;
  }
  
  const [isResending, setIsResending] = useState(false);
  const { user } = useAuthStore();
  const { toast } = useToast();

  if (!user || user.emailVerified) {
    return null;
  }

  const handleResendVerification = async () => {
    setIsResending(true);
    try {
      const response = await apiRequest("POST", "/api/auth/resend-verification");
      const data = await response.json();
      
      if (response.ok) {
        toast({
          title: "Verification Email Sent",
          description: "Please check your email for the verification link.",
        });
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to send verification email",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleGoToVerification = () => {
    const currentUrl = window.location.pathname + window.location.search;
    window.location.href = `/auth/verify-required?next=${encodeURIComponent(currentUrl)}`;
  };

  return (
    <Alert className="mb-6 bg-orange-50 border-orange-200" data-testid="alert-checkout-verification-required">
      <AlertTriangle className="h-4 w-4 text-orange-600" />
      <AlertDescription>
        <div className="space-y-4">
          <div>
            <div className="font-medium text-orange-800 mb-1">
              Email Verification Required for Purchase
            </div>
            <div className="text-sm text-orange-700">
              {productTitle 
                ? `To purchase "${productTitle}", please verify your email address (${user.email}) first.`
                : `Please verify your email address (${user.email}) before making any purchases.`
              }
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              onClick={handleGoToVerification}
              className="bg-orange-600 hover:bg-orange-700 text-white"
              data-testid="button-go-to-verification"
            >
              <Mail className="w-4 h-4 mr-2" />
              Verify Email Now
            </Button>
            
            <Button
              variant="outline"
              onClick={handleResendVerification}
              disabled={isResending}
              className="border-orange-300 text-orange-700 hover:bg-orange-100"
              data-testid="button-resend-checkout"
            >
              {isResending ? "Sending..." : "Resend Email"}
            </Button>
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
}
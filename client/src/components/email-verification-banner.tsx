import { useState } from "react";
import { AlertTriangle, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface EmailVerificationBannerProps {
  isVerified: boolean;
  userEmail: string;
}

export default function EmailVerificationBanner({ isVerified, userEmail }: EmailVerificationBannerProps) {
  // Skip banner completely in development
  if (import.meta.env.DEV) {
    return null;
  }
  
  const [isVisible, setIsVisible] = useState(!isVerified);
  const [isResending, setIsResending] = useState(false);
  const { toast } = useToast();

  if (!isVisible || isVerified) {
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

  const handleDismiss = () => {
    setIsVisible(false);
  };

  return (
    <Alert className="mb-6 bg-yellow-50 border-yellow-200" data-testid="alert-email-verification">
      <AlertTriangle className="h-4 w-4 text-yellow-600" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex-1">
          <div className="font-medium text-yellow-800">Email Verification Required</div>
          <div className="text-sm text-yellow-700 mt-1">
            Please verify your email address ({userEmail}) to access all features.
          </div>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResendVerification}
            disabled={isResending}
            className="border-yellow-300 text-yellow-700 hover:bg-yellow-100"
            data-testid="button-resend-verification"
          >
            <Mail className="w-4 h-4 mr-1" />
            {isResending ? "Sending..." : "Resend Email"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="text-yellow-600 hover:bg-yellow-100 h-8 w-8 p-0"
            data-testid="button-dismiss-banner"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
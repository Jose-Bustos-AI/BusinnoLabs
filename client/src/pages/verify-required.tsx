import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { AlertTriangle, Mail, RefreshCw, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuthStore } from "@/store/auth-store";

export default function VerifyRequired() {
  const [, setLocation] = useLocation();
  const [isResending, setIsResending] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [verificationLink, setVerificationLink] = useState<string>('');
  const [isDevVerifying, setIsDevVerifying] = useState(false);
  const { user, setUser } = useAuthStore();
  const { toast } = useToast();

  // Get the 'next' parameter from URL
  const urlParams = new URLSearchParams(window.location.search);
  const nextUrl = urlParams.get('next') || '/dashboard';

  useEffect(() => {
    // If user becomes verified, redirect to intended destination
    if (user?.emailVerified) {
      setLocation(nextUrl);
    }
  }, [user?.emailVerified, nextUrl, setLocation]);

  const handleResendVerification = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to resend verification email.",
        variant: "destructive",
      });
      setLocation('/login');
      return;
    }

    setIsResending(true);
    try {
      const response = await apiRequest("POST", "/api/auth/resend-verification");
      const data = await response.json();
      
      if (response.ok) {
        // Set verification link if available (DEV mode)
        if (data.verificationLink) {
          setVerificationLink(data.verificationLink);
        }
        
        toast({
          title: "Email de Verificación Enviado",
          description: data.devMode 
            ? "Enlace de verificación disponible abajo (Modo DEV)" 
            : "Por favor revisa tu email para el enlace de verificación.",
        });
      } else if (response.status === 401) {
        toast({
          title: "Sesión Expirada",
          description: "Tu sesión ha expirado. Por favor inicia sesión nuevamente.",
          variant: "destructive",
        });
        setLocation('/login');
      } else {
        toast({
          title: "Error",
          description: data.message || "Error al enviar email de verificación",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error de red. Por favor inténtalo de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleRetryAccess = async () => {
    setIsRetrying(true);
    try {
      // Refresh user data to check verification status
      const response = await apiRequest("GET", "/api/auth/me");
      const data = await response.json();
      
      if (response.ok && data.user) {
        setUser(data.user);
        
        if (data.user.emailVerified) {
          toast({
            title: "Email Verified!",
            description: "Redirecting to your destination...",
          });
          setTimeout(() => setLocation(nextUrl), 1000);
        } else {
          toast({
            title: "Email Not Yet Verified",
            description: "Please check your email and click the verification link.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to check verification status",
        variant: "destructive",
      });
    } finally {
      setIsRetrying(false);
    }
  };

  const handleDevVerify = async () => {
    setIsDevVerifying(true);
    try {
      const response = await apiRequest("POST", "/api/auth/dev/verify-self");
      const data = await response.json();
      
      if (response.ok) {
        // Update user data
        const userResponse = await apiRequest("GET", "/api/auth/me");
        const userData = await userResponse.json();
        
        if (userResponse.ok && userData.user) {
          setUser(userData.user);
          
          toast({
            title: "¡Email Verificado Instantáneamente!",
            description: "Redirigiendo al dashboard... (Modo DEV)",
          });
          
          setTimeout(() => setLocation(nextUrl), 1000);
        }
      } else {
        toast({
          title: "Error",
          description: data.message || "Error al verificar email",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error de red al verificar email",
        variant: "destructive",
      });
    } finally {
      setIsDevVerifying(false);
    }
  };

  const copyVerificationLink = async () => {
    try {
      await navigator.clipboard.writeText(verificationLink);
      toast({
        title: "Enlace Copiado",
        description: "El enlace de verificación se ha copiado al portapapeles",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar el enlace",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-16 h-16 text-orange-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Autenticación Requerida
            </h1>
            <p className="text-gray-600 mb-6">
              Por favor inicia sesión para continuar.
            </p>
            <Button onClick={() => setLocation('/login')} className="w-full" data-testid="button-login">
              Ir al Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-4 p-3 bg-orange-100 rounded-full w-fit">
            <Mail className="w-8 h-8 text-orange-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900">
            Email Verification Required
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <Alert className="bg-orange-50 border-orange-200" data-testid="alert-verification-required">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <div className="font-medium mb-1">Access Restricted</div>
              <div className="text-sm">
                You need to verify your email address ({user.email}) to continue to protected areas.
              </div>
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="text-center">
              <h3 className="font-semibold text-gray-900 mb-2">
                What you need to do:
              </h3>
              <ol className="text-left text-sm text-gray-600 space-y-1">
                <li>1. Check your email inbox</li>
                <li>2. Click the verification link</li>
                <li>3. Return here to continue</li>
              </ol>
            </div>

            <div className="space-y-3">
              <Button
                onClick={handleResendVerification}
                disabled={isResending}
                className="w-full"
                data-testid="button-resend-verification"
              >
                <Mail className="w-4 h-4 mr-2" />
                {isResending ? "Sending..." : "Resend Verification Email"}
              </Button>

              <Button
                variant="outline"
                onClick={handleRetryAccess}
                disabled={isRetrying}
                className="w-full"
                data-testid="button-retry-access"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRetrying ? 'animate-spin' : ''}`} />
                {isRetrying ? "Checking..." : "I've Verified, Continue"}
              </Button>

              {/* DEV Mode Section */}
              <div className="space-y-3 pt-4 border-t border-purple-200">
                {/* DEV Instant Verify Button */}
                <Button
                  variant="secondary"
                  onClick={handleDevVerify}
                  disabled={isDevVerifying}
                  className="w-full bg-purple-100 hover:bg-purple-200 text-purple-800 border-purple-300"
                  data-testid="button-dev-verify"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {isDevVerifying ? "Verificando..." : "🚀 Verificar Instantáneamente (DEV)"}
                </Button>

                {/* Verification Link (if available) */}
                {verificationLink && (
                  <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                    <p className="text-sm text-purple-800 font-medium mb-2">
                      📧 Enlace de Verificación (DEV Mode):
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={verificationLink}
                        readOnly
                        className="flex-1 p-2 text-xs bg-white border border-purple-300 rounded"
                      />
                      <Button
                        size="sm"
                        onClick={copyVerificationLink}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        Copiar
                      </Button>
                    </div>
                    <p className="text-xs text-purple-600 mt-2">
                      Puedes copiar este enlace y abrirlo en una nueva pestaña
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t text-center">
            <p className="text-xs text-gray-500">
              ¿No recibiste el email? Revisa tu carpeta de spam o reenvía el mensaje.
            </p>
            <p className="text-xs text-purple-600 mt-1">
              🔧 Modo DEV activo: Verificación instantánea disponible
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
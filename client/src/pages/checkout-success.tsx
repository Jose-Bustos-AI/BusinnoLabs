import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { CheckCircle, ArrowRight, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

type Status = 'idle' | 'verifying' | 'success' | 'timeout' | 'error';

export default function CheckoutSuccess() {
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<Status>('idle');
  const [productId, setProductId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>('');

  // Get session_id from URL parameters (always executed, no conditional)
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session_id');

  // Main verification useEffect - prioritize finalize endpoint
  useEffect(() => {
    let cancelled = false;

    async function finalizePayment() {
      if (!sessionId) {
        if (!cancelled) {
          setMessage('No session ID provided');
          setStatus('error');
        }
        return;
      }

      if (!cancelled) {
        setStatus('verifying');
      }

      try {
        // Direct finalization and immediate redirect (no state management)
        console.log('🔄 Attempting finalize with session:', sessionId);
        const finalizeResponse = await fetch('/api/payments/finalize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId })
        });
        
        if (cancelled) return;
        
        console.log('📡 Finalize response status:', finalizeResponse.status);

        if (finalizeResponse.ok) {
          const finalizeData = await finalizeResponse.json();
          console.log('✅ Finalize data:', finalizeData);
          if (finalizeData.ok && finalizeData.productId) {
            console.log('🎯 SUCCESS! Redirecting immediately to:', finalizeData.productId);
            // Force immediate redirect - try both methods
            const redirectUrl = `/account/product/${finalizeData.productId}`;
            console.log('🚀 Redirecting to:', redirectUrl);
            
            // Try window.location.href first (more reliable)
            window.location.href = redirectUrl;
            
            // Fallback after small delay
            setTimeout(() => {
              window.location.replace(redirectUrl);
            }, 100);
            
            return;
          } else {
            console.log('⚠️ Finalize response missing ok/productId:', finalizeData);
          }
        } else {
          const errorData = await finalizeResponse.json();
          console.log('❌ Finalize error:', errorData);
        }

        // Fallback: Try the webhook-based verification
        const verifyResponse = await fetch(`/api/payments/verify?session_id=${sessionId}`);
        
        if (cancelled) return;

        if (!verifyResponse.ok) {
          const errorData = await verifyResponse.json();
          setMessage(errorData.message || 'Payment verification failed');
          setStatus('error');
          return;
        }

        const verifyData = await verifyResponse.json();

        if (verifyData.ok && verifyData.productId) {
          console.log('✨ Fallback success! Redirecting to:', verifyData.productId);
          // Immediate redirect from fallback too
          window.location.replace(`/account/product/${verifyData.productId}`);
          return;
        } else if (verifyData.reason === 'timeout' && verifyData.productId) {
          console.log('⏰ Timeout but have productId, redirecting to:', verifyData.productId);
          // Even with timeout, if we have productId, redirect
          window.location.replace(`/account/product/${verifyData.productId}`);
          return;
        } else {
          if (!cancelled) {
            setMessage(verifyData.message || 'Unknown error during verification');
            setStatus('error');
          }
        }
      } catch (error) {
        if (!cancelled) {
          setMessage('Network error during payment verification');
          setStatus('error');
        }
      }
    }

    if (sessionId && status === 'idle') {
      finalizePayment();
    }

    return () => {
      cancelled = true;
    };
  }, [sessionId, status]);

  // This useEffect is no longer needed since we redirect immediately
  // Keeping it for any edge cases with state-based rendering
  useEffect(() => {
    console.log('🔄 Redirect check - Status:', status, 'ProductId:', productId);
    if (status === 'success' && productId) {
      console.log('🚀 Immediate redirect for productId:', productId);
      window.location.replace(`/account/product/${productId}`);
    }
  }, [status, productId]);

  // Render based on status - no hooks inside these renders
  if (status === 'verifying') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardContent className="text-center py-12">
              <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-6" />
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                Procesando tu Compra
              </h1>
              <p className="text-gray-600">
                Verificando tu pago y preparando el acceso a tu producto...
              </p>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  if (status === 'success' && productId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardHeader className="text-center pb-4">
              <div className="mx-auto mb-4 p-3 bg-green-100 rounded-full w-fit">
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
              <CardTitle className="text-3xl font-bold text-gray-900">
                ¡Compra Exitosa!
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <Alert className="bg-green-50 border-green-200" data-testid="alert-success">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <div className="font-medium mb-1">Redirigiendo a tu producto...</div>
                  <div className="text-sm">
                    Tu compra ha sido confirmada y el acceso ha sido otorgado.
                  </div>
                </AlertDescription>
              </Alert>

              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="font-semibold text-lg mb-2" data-testid="text-purchased-product">
                  Producto Analytics Dashboard SaaS
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  Dashboard completo con métricas en tiempo real, charts interactivos y sistema de reportes.
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-primary">
                    $199.00
                  </span>
                  <span className="text-sm text-gray-500">
                    Comprado el {new Date().toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="text-center space-y-4">
                <div className="flex items-center justify-center space-x-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-sm text-gray-600">Redirigiendo en 2 segundos...</span>
                </div>
              </div>

              <div className="text-center text-sm text-gray-500 border-t pt-4">
                <p>
                  Se ha enviado un email de confirmación a tu dirección con los enlaces de descarga y documentación.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  if (status === 'timeout' && productId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardHeader className="text-center pb-4">
              <div className="mx-auto mb-4 p-3 bg-orange-100 rounded-full w-fit">
                <AlertTriangle className="w-12 h-12 text-orange-600" />
              </div>
              <CardTitle className="text-3xl font-bold text-gray-900">
                ¡Pago Procesando!
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <Alert className="bg-orange-50 border-orange-200" data-testid="alert-timeout">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-800">
                  <div className="font-medium mb-1">Tu pago fue exitoso</div>
                  <div className="text-sm">
                    Estamos procesando tu acceso. Puedes ir directamente a tu producto ahora.
                  </div>
                </AlertDescription>
              </Alert>

              <div className="text-center space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  <Button 
                    onClick={() => window.location.replace(`/account/product/${productId}`)}
                    className="w-full"
                    size="lg"
                    data-testid="button-go-to-product-timeout"
                  >
                    <ArrowRight className="mr-2 h-5 w-5" />
                    Ir Ahora a tu Producto
                  </Button>
                  
                  <Button 
                    variant="outline"
                    onClick={() => setLocation('/dashboard')}
                    className="w-full"
                    data-testid="button-view-dashboard"
                  >
                    Ver Mi Biblioteca
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardContent className="text-center py-12">
              <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-6" />
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                Error de Verificación
              </h1>
              <p className="text-gray-600 mb-6">
                {message}
              </p>
              <Button onClick={() => setLocation('/catalog')} data-testid="button-back-catalog">
                Volver al Catálogo
              </Button>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  // Default render for idle state or any other case
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card>
          <CardContent className="text-center py-12">
            <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Cargando...
            </h1>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
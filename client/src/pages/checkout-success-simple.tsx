import { useEffect } from "react";
import { CheckCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

export default function CheckoutSuccessSimple() {
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');

    if (!sessionId) {
      console.error('No session ID found');
      return;
    }

    console.log('🚀 Processing payment for session:', sessionId);

    // Immediate finalization attempt
    const finalize = async () => {
      try {
        const response = await fetch('/api/payments/finalize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId })
        });

        if (response.ok) {
          const data = await response.json();
          console.log('✅ Finalize response:', data);
          
          if (data.ok && data.productId) {
            console.log('🎯 Redirecting to product:', data.productId);
            // Force redirect immediately
            window.location.href = `/account/product/${data.productId}`;
            return;
          }
        }

        // Fallback: use debug endpoint 
        const debugResponse = await fetch(`/api/payments/debug-checkout?session_id=${sessionId}`);
        if (debugResponse.ok) {
          const debugData = await debugResponse.json();
          console.log('🔍 Debug response:', debugData);
          
          if (debugData.productIdResolved) {
            console.log('🎯 Fallback redirect to:', debugData.productIdResolved);
            window.location.href = `/account/product/${debugData.productIdResolved}`;
            return;
          }
        }

        console.error('Could not determine product ID from payment');
        
      } catch (error) {
        console.error('Error processing payment:', error);
      }
    };

    // Execute immediately on mount
    finalize();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <CardTitle className="text-3xl">¡Pago Exitoso!</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <p>Preparando acceso a tu producto...</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Serás redirigido automáticamente en unos segundos.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
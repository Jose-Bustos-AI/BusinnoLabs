import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Shield, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useAuthStore } from "@/store/auth-store";
import EmailVerificationCheckoutGuard from "@/components/email-verification-checkout-guard";
import StripeModeBadge from "@/components/stripe-mode-badge";
import type { products } from "@shared/schema";

if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

type Product = typeof products.$inferSelect;
type PurchaseCheck = { hasPurchased: boolean };

function CheckoutForm({ product }: { product: Product }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

  const confirmPurchaseMutation = useMutation({
    mutationFn: async (data: { paymentIntentId: string; productId: string }) => {
      const response = await apiRequest("POST", "/api/confirm-purchase", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchases"] });
      toast({
        title: "¡Compra exitosa!",
        description: "Tu producto está disponible en el dashboard",
      });
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Error confirmando compra",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/dashboard`,
        },
        redirect: 'if_required',
      });

      if (error) {
        toast({
          title: "Error en el pago",
          description: error.message,
          variant: "destructive",
        });
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        confirmPurchaseMutation.mutate({
          paymentIntentId: paymentIntent.id,
          productId: product.id,
        });
      }
    } catch (error: any) {
      toast({
        title: "Error procesando pago",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <Shield className="text-blue-600 mt-1 mr-3 flex-shrink-0" />
          <div>
            <h4 className="font-medium text-blue-900 mb-1">Información de Pago</h4>
            <p className="text-blue-700 text-sm">
              Tu pago será procesado de forma segura por Stripe
            </p>
          </div>
        </div>
      </div>

      <div className="border border-gray-300 rounded-lg p-4">
        <PaymentElement />
      </div>

      <Button 
        type="submit" 
        className="w-full" 
        size="lg"
        disabled={!stripe || isProcessing || confirmPurchaseMutation.isPending}
        data-testid="button-complete-purchase"
      >
        {isProcessing || confirmPurchaseMutation.isPending ? (
          "Procesando..."
        ) : (
          <>
            <Shield className="mr-2 h-5 w-5" />
            Completar Compra - ${product?.price}
          </>
        )}
      </Button>
    </form>
  );
}

export default function Checkout() {
  const { productId } = useParams();
  const [clientSecret, setClientSecret] = useState("");
  const { user } = useAuthStore();
  const { toast } = useToast();

  const { data: product, isLoading: productLoading } = useQuery<Product>({
    queryKey: ["/api/products/slug", productId],
  });

  const { data: purchaseCheck } = useQuery<PurchaseCheck>({
    queryKey: ["/api/purchases/check", product?.id],
    enabled: !!product?.id,
  });

  const createPaymentMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/create-payment-intent", { 
        productId: product?.id 
      });
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe Checkout
      if (data.url) {
        window.location.href = data.url;
      } else {
        setClientSecret(data.clientSecret); // Fallback for legacy payment intent flow
      }
    },
    onError: (error: any) => {
      // Check if error is due to email not verified
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        toast({
          title: "Email Verification Required",
          description: "Please verify your email before making a purchase.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Error creando intención de pago",
          variant: "destructive",
        });
      }
    },
  });

  useEffect(() => {
    // Skip email verification check in development
    const isEmailVerified = import.meta.env.DEV || user?.emailVerified;
    if (product && !purchaseCheck?.hasPurchased && isEmailVerified) {
      createPaymentMutation.mutate();
    }
  }, [product, purchaseCheck, user?.emailVerified]);

  if (productLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-8">
            <div className="bg-gray-200 h-8 w-1/3 rounded"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-gray-200 h-96 rounded-lg"></div>
              <div className="bg-gray-200 h-96 rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Producto no encontrado</h1>
            <Link href="/catalog">
              <Button>Volver al catálogo</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (purchaseCheck?.hasPurchased) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Ya tienes este producto</h1>
            <p className="text-gray-600 mb-6">Este producto ya está en tu biblioteca</p>
            <Link href="/dashboard">
              <Button>Ir al Dashboard</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!clientSecret && !createPaymentMutation.isPending) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Error</h1>
            <p className="text-gray-600 mb-6">No se pudo inicializar el pago</p>
            <Link href={`/product/${product?.slug || ''}`}>
              <Button>Volver al producto</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Email Verification Guard */}
        {/* Email verification guard disabled in development */}
        {!import.meta.env.DEV && (
          <EmailVerificationCheckoutGuard 
            onVerified={() => window.location.reload()} 
            productTitle={product?.title || ''}
          />
        )}

        {/* Stripe Mode Badge (development only) */}
        <StripeModeBadge />

        {/* Header */}
        <div className="mb-8">
          <Link href={`/product/${product?.slug || ''}`} className="inline-flex items-center text-primary hover:text-blue-600 mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al producto
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Finalizar Compra</h1>
          <p className="text-gray-600">Proceso seguro y rápido con Stripe</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Resumen del Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start space-x-4">
                  <img 
                    src={product?.imageUrl || "https://images.unsplash.com/photo-1460925895917-afdab827c52f?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=80"} 
                    alt={product?.title}
                    className="w-20 h-16 object-cover rounded"
                  />
                  <div className="flex-1">
                    <h4 className="font-semibold" data-testid="text-checkout-product-title">
                      {product?.title}
                    </h4>
                    <p className="text-sm text-gray-600">Licencia completa • Uso comercial</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {product?.technologies?.slice(0, 3).map((tech: string) => (
                        <Badge key={tech} variant="secondary" className="text-xs">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-xl font-bold text-primary" data-testid="text-checkout-price">
                    ${product?.price}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span>${product?.price}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Impuestos:</span>
                    <span>$0.00</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-semibold">
                    <span>Total:</span>
                    <span className="text-xl text-primary" data-testid="text-checkout-total">
                      ${product?.price}
                    </span>
                  </div>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <Shield className="text-green-600 mt-1 mr-3 flex-shrink-0" />
                    <div>
                      <h4 className="font-medium text-green-900 mb-1">Compra Segura</h4>
                      <p className="text-green-700 text-sm">
                        Procesado por Stripe • SSL Encryption • Garantía de 30 días
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment Form */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Información de Pago</CardTitle>
              </CardHeader>
              <CardContent>
                {clientSecret ? (
                  <Elements stripe={stripePromise} options={{ clientSecret }}>
                    <CheckoutForm product={product} />
                  </Elements>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                    <span className="ml-3">Preparando formulario de pago...</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

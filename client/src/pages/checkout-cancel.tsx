import { useLocation } from "wouter";
import { XCircle, ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

export default function CheckoutCancel() {
  const [, setLocation] = useLocation();

  // Get product info from URL if available
  const urlParams = new URLSearchParams(window.location.search);
  const productSlug = urlParams.get('product');

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card>
          <CardHeader className="text-center pb-4">
            <div className="mx-auto mb-4 p-3 bg-gray-100 rounded-full w-fit">
              <XCircle className="w-12 h-12 text-gray-500" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Purchase Cancelled
            </CardTitle>
          </CardHeader>
          
          <CardContent className="text-center space-y-6">
            <p className="text-gray-600">
              Your payment was cancelled and no charges were made to your account.
            </p>

            <div className="space-y-3">
              {productSlug ? (
                <Button 
                  onClick={() => setLocation(`/product/${productSlug}`)}
                  className="w-full"
                  size="lg"
                  data-testid="button-back-product"
                >
                  <ArrowLeft className="mr-2 h-5 w-5" />
                  Back to Product
                </Button>
              ) : (
                <Button 
                  onClick={() => setLocation('/catalog')}
                  className="w-full"
                  size="lg"
                  data-testid="button-back-catalog"
                >
                  <ArrowLeft className="mr-2 h-5 w-5" />
                  Back to Catalog
                </Button>
              )}
              
              <Button 
                variant="outline"
                onClick={() => setLocation('/')}
                className="w-full"
                data-testid="button-home"
              >
                <Home className="mr-2 h-5 w-5" />
                Go Home
              </Button>
            </div>

            <div className="text-sm text-gray-500 pt-4 border-t">
              <p>
                Need help? Contact our support team if you encountered any issues during checkout.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Footer />
    </div>
  );
}
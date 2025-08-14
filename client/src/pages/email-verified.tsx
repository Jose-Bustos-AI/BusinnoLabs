import { CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function EmailVerified() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="mb-6">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Email Verified!
          </h1>
          <p className="text-gray-600">
            Your email has been successfully verified. You can now access all features of Businnovalabs.
          </p>
        </div>
        
        <div className="space-y-4">
          <Link href="/dashboard">
            <Button className="w-full" data-testid="button-continue-dashboard">
              Continue to Dashboard
            </Button>
          </Link>
          
          <Link href="/catalog">
            <Button variant="outline" className="w-full" data-testid="button-browse-catalog">
              Browse Catalog
            </Button>
          </Link>
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Welcome to the Businnovalabs community! 🎉
          </p>
        </div>
      </div>
    </div>
  );
}
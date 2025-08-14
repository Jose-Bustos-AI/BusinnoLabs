import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Loader2, Shield } from "lucide-react";
import type { User } from "@shared/schema";

interface AuthGuardProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export default function AuthGuard({ children, requireAdmin = false }: AuthGuardProps) {
  const [, navigate] = useLocation();
  const { user, setUser } = useAuthStore();

  // Try to get user from server if not in store
  const { data: authData, isLoading, error } = useQuery<{ user: User }>({
    queryKey: ["/api/auth/me"],
    enabled: !user,
    retry: false,
  });

  useEffect(() => {
    if (authData?.user && !user) {
      setUser(authData.user);
    }
  }, [authData, user, setUser]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-gray-600">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  // If no user and auth check failed, show login prompt
  if (!user && (error || authData === null)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Acceso Restringido
            </h2>
            <p className="text-gray-600 mb-6">
              Necesitas iniciar sesión para acceder a esta página
            </p>
            <div className="space-y-3">
              <Link href="/login" className="block">
                <Button className="w-full" data-testid="button-auth-login">
                  Iniciar Sesión
                </Button>
              </Link>
              <Link href="/register" className="block">
                <Button variant="outline" className="w-full" data-testid="button-auth-register">
                  Crear Cuenta
                </Button>
              </Link>
              <Link href="/" className="block">
                <Button variant="ghost" className="w-full" data-testid="button-auth-home">
                  Volver al Inicio
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check admin requirement
  if (requireAdmin && user && !user.isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Acceso de Administrador Requerido
            </h2>
            <p className="text-gray-600 mb-6">
              No tienes permisos suficientes para acceder a esta página
            </p>
            <div className="space-y-3">
              <Link href="/dashboard" className="block">
                <Button className="w-full" data-testid="button-admin-dashboard">
                  Ir al Dashboard
                </Button>
              </Link>
              <Link href="/" className="block">
                <Button variant="outline" className="w-full" data-testid="button-admin-home">
                  Volver al Inicio
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // User is authenticated and authorized
  return <>{children}</>;
}

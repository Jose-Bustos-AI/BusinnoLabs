import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Book, Plus, BarChart3, ShoppingBag, DollarSign, Settings, Eye, Users, Package } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import EmailVerificationBanner from "@/components/email-verification-banner";

interface Purchase {
  id: string;
  productId: string;
  amount: string;
  createdAt: string;
  product: {
    title: string;
    slug: string;
    imageUrl?: string;
  };
}

export default function Dashboard() {
  const { user } = useAuthStore();
  
  // Check if user is admin
  const isAdmin = user?.email === 'admin@businnovalabs.com';
  
  const { data: purchases = [], isLoading } = useQuery<Purchase[]>({
    queryKey: ["/api/purchases"],
    enabled: !isAdmin // Only fetch purchases for regular users
  });

  // Admin stats query
  const { data: adminStats, isLoading: adminLoading } = useQuery({
    queryKey: ["/api/admin/stats"],
    enabled: isAdmin
  });

  const totalSpent = purchases.reduce((sum: number, purchase: Purchase) => 
    sum + parseFloat(purchase.amount), 0
  );

  // Admin Dashboard
  if (isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900" data-testid="text-dashboard-title">
                Panel de Control
              </h1>
              <p className="text-gray-600">Gestiona tu plataforma microSaaS</p>
            </div>
            <Link href="/admin">
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Settings className="h-4 w-4 mr-2" />
                Panel Completo
              </Button>
            </Link>
          </div>

          {/* Admin Stats */}
          {adminLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded animate-pulse"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Productos</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600" data-testid="text-admin-products">
                    {adminStats?.totalProducts || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Productos publicados
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600" data-testid="text-admin-revenue">
                    ${adminStats?.totalRevenue || '0.00'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Ventas realizadas
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Ventas</CardTitle>
                  <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600" data-testid="text-admin-sales">
                    {adminStats?.totalSales || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Transacciones completadas
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Acciones Rápidas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link href="/admin">
                  <Button variant="outline" className="w-full h-20 flex-col gap-2">
                    <Settings className="h-6 w-6" />
                    Panel Admin
                  </Button>
                </Link>
                <Link href="/catalog">
                  <Button variant="outline" className="w-full h-20 flex-col gap-2">
                    <Eye className="h-6 w-6" />
                    Ver Catálogo
                  </Button>
                </Link>
                <Button variant="outline" className="w-full h-20 flex-col gap-2">
                  <BarChart3 className="h-6 w-6" />
                  Reportes
                </Button>
                <Button variant="outline" className="w-full h-20 flex-col gap-2">
                  <Users className="h-6 w-6" />
                  Usuarios
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  // Regular User Dashboard
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Email Verification Banner */}
        {/* Email verification banner disabled in development */}
        {user && !import.meta.env.DEV && (
          <EmailVerificationBanner 
            isVerified={user.emailVerified || false} 
            userEmail={user.email} 
          />
        )}

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Mi Dashboard</h1>
            <p className="text-gray-600">Gestiona tus productos y descargas</p>
          </div>
          <Link href="/catalog">
            <Button data-testid="button-browse-catalog">
              <Plus className="mr-2 h-4 w-4" />
              Explorar Catálogo
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Productos Adquiridos</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-products">
                {purchases.length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Invertido</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600" data-testid="text-total-spent">
                ${totalSpent.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Valor del Portfolio</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary" data-testid="text-portfolio-value">
                ${totalSpent.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Products Library */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Tu Biblioteca de Productos</h2>
          
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="bg-gray-200 h-16 w-16 rounded-lg mb-4"></div>
                    <div className="bg-gray-200 h-6 rounded mb-2"></div>
                    <div className="bg-gray-200 h-4 rounded mb-4"></div>
                    <div className="space-y-2">
                      <div className="bg-gray-200 h-10 rounded"></div>
                      <div className="bg-gray-200 h-10 rounded"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : purchases.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {purchases.map((purchase: Purchase) => (
                <Card key={purchase.id} className="border-2 border-green-200 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="bg-green-100 p-3 rounded-lg">
                        {purchase.product?.imageUrl ? (
                          <img 
                            src={purchase.product.imageUrl} 
                            alt={purchase.product?.title}
                            className="w-10 h-10 object-cover rounded"
                          />
                        ) : (
                          <BarChart3 className="text-green-600 text-xl h-10 w-10" />
                        )}
                      </div>
                      <Badge className="bg-green-100 text-green-800">ADQUIRIDO</Badge>
                    </div>
                    <h4 className="font-semibold text-gray-900 mb-2" data-testid={`product-title-${purchase.productId}`}>
                      {purchase.product?.title}
                    </h4>
                    <p className="text-gray-600 text-sm mb-4">
                      Comprado el {new Date(purchase.createdAt).toLocaleDateString()}
                    </p>
                    <div className="space-y-2">
                      <Link href={`/account/product/${purchase.productId}`}>
                        <Button 
                          className="w-full" 
                          size="sm"
                          data-testid={`button-access-${purchase.productId}`}
                        >
                          <Book className="mr-2 h-4 w-4" />
                          Acceder al Producto
                        </Button>
                      </Link>
                      <Link href={`/product/${purchase.product?.slug || purchase.productId}`}>
                        <Button 
                          variant="outline" 
                          className="w-full" 
                          size="sm"
                          data-testid={`button-view-public-${purchase.productId}`}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Ver Página Pública
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-gray-300 p-12 text-center">
              <div className="text-gray-400 text-6xl mb-4">📦</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Aún no tienes productos
              </h3>
              <p className="text-gray-600 mb-6">
                Explora nuestro catálogo y encuentra el microSaaS perfecto para tu negocio
              </p>
              <Link href="/catalog">
                <Button data-testid="button-explore-empty">
                  <Plus className="mr-2 h-4 w-4" />
                  Explorar Catálogo
                </Button>
              </Link>
            </Card>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-100 rounded-xl p-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Acciones Rápidas</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/catalog">
              <Button variant="outline" className="w-full justify-start" data-testid="button-quick-browse">
                <Plus className="mr-2 h-4 w-4" />
                Explorar nuevos productos
              </Button>
            </Link>
            <Button variant="outline" className="w-full justify-start" data-testid="button-quick-support">
              <Book className="mr-2 h-4 w-4" />
              Centro de soporte
            </Button>
            <Button variant="outline" className="w-full justify-start" data-testid="button-quick-updates">
              <Download className="mr-2 h-4 w-4" />
              Buscar actualizaciones
            </Button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

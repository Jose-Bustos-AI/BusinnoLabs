import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Download, 
  FileText, 
  Video, 
  Code, 
  ExternalLink, 
  Lock,
  CheckCircle,
  PlayCircle
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import AuthGuard from "@/components/auth-guard";

interface ProductAsset {
  id: string;
  type: 'video' | 'doc' | 'zip' | 'template' | 'repository';
  title: string;
  url: string;
  order: number;
}

interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  shortDescription: string;
  imageUrl?: string;
  price: string;
  technologies: string[];
  features: string[];
}

interface Purchase {
  id: string;
  productId: string;
  createdAt: string;
  amount: string;
  product: {
    title: string;
    slug: string;
  };
}

interface PurchaseCheck {
  hasPurchased: boolean;
}

export default function AccountProduct() {
  const { id: productId } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuthStore();
  const [activeAssetType, setActiveAssetType] = useState<string>('all');

  // Verify user has purchased this product
  const { data: purchaseCheck, isLoading: checkingPurchase } = useQuery<PurchaseCheck>({
    queryKey: ['/api/purchases/check', productId],
    enabled: !!user && !!productId,
  });

  // Get product details
  const { data: product, isLoading: loadingProduct } = useQuery<Product>({
    queryKey: ['/api/products', productId],
    enabled: !!productId && !!purchaseCheck?.hasPurchased,
  });

  // Get product assets (only available after purchase verification)
  const { data: assets = [], isLoading: loadingAssets } = useQuery<ProductAsset[]>({
    queryKey: ['/api/products', productId, 'assets'],
    enabled: !!productId && !!purchaseCheck?.hasPurchased,
    queryFn: async () => {
      const response = await fetch(`/api/products/private/${productId}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch product assets');
      }
      const data = await response.json();
      return data.assets || [];
    }
  });

  // Get user's purchase record for this product
  const { data: purchases = [] } = useQuery<Purchase[]>({
    queryKey: ['/api/purchases'],
    enabled: !!user,
  });

  const userPurchase = purchases.find((p: Purchase) => p.productId === productId);

  if (checkingPurchase || loadingProduct) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-4">
            <div className="bg-gray-200 h-8 w-1/3 rounded"></div>
            <div className="bg-gray-200 h-64 rounded-lg"></div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Check if user has access to this product
  if (!purchaseCheck?.hasPurchased) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardContent className="text-center py-12">
              <Lock className="w-16 h-16 text-red-500 mx-auto mb-6" />
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                Acceso Restringido
              </h1>
              <p className="text-gray-600 mb-6">
                No tienes acceso a este producto. Debes comprarlo primero para acceder a su contenido privado.
              </p>
              <div className="space-y-3">
                <Button onClick={() => setLocation(`/product/${product?.slug || productId}`)} data-testid="button-view-product">
                  Ver Producto
                </Button>
                <Button variant="outline" onClick={() => setLocation('/dashboard')} data-testid="button-back-dashboard">
                  Volver al Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card>
            <CardContent className="text-center py-12">
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                Producto no encontrado
              </h1>
              <Button onClick={() => setLocation('/dashboard')} data-testid="button-back-dashboard">
                Volver al Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="h-5 w-5" />;
      case 'doc': return <FileText className="h-5 w-5" />;
      case 'zip': return <Download className="h-5 w-5" />;
      case 'template': return <Code className="h-5 w-5" />;
      case 'repository': return <Code className="h-5 w-5" />;
      default: return <FileText className="h-5 w-5" />;
    }
  };

  const filteredAssets = activeAssetType === 'all' 
    ? assets 
    : assets.filter(asset => asset.type === activeAssetType);

  const assetTypes = Array.from(new Set(assets.map(asset => asset.type)));

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <nav className="mb-4" data-testid="breadcrumb">
              <Button 
                variant="ghost" 
                onClick={() => setLocation('/dashboard')}
                className="p-0 h-auto text-primary hover:text-blue-600"
              >
                Dashboard
              </Button>
              <span className="mx-2 text-gray-500">/</span>
              <span className="text-gray-700">Mi Producto</span>
            </nav>
            
            <div className="flex items-start space-x-6">
              {product.imageUrl && (
                <img 
                  src={product.imageUrl} 
                  alt={product.title}
                  className="w-24 h-24 rounded-lg object-cover"
                  data-testid="img-product"
                />
              )}
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-product-title">
                  {product.title}
                </h1>
                <p className="text-gray-600 mb-4" data-testid="text-product-description">
                  {product.shortDescription}
                </p>
                <div className="flex items-center space-x-4">
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Comprado
                  </Badge>
                  {userPurchase && (
                    <span className="text-sm text-gray-500" data-testid="text-purchase-date">
                      Adquirido el {new Date(userPurchase.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar with navigation */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Contenido del Producto</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant={activeAssetType === 'all' ? 'default' : 'ghost'}
                    className="w-full justify-start"
                    onClick={() => setActiveAssetType('all')}
                    data-testid="filter-all"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Todo ({assets.length})
                  </Button>
                  
                  {assetTypes.map(type => {
                    const typeCount = assets.filter(asset => asset.type === type).length;
                    const typeLabels = {
                      video: 'Videos de Instalación',
                      doc: 'Documentación',
                      zip: 'Código Fuente',
                      template: 'Plantillas',
                      repository: 'Repositorios'
                    };
                    
                    return (
                      <Button
                        key={type}
                        variant={activeAssetType === type ? 'default' : 'ghost'}
                        className="w-full justify-start"
                        onClick={() => setActiveAssetType(type)}
                        data-testid={`filter-${type}`}
                      >
                        {getAssetIcon(type)}
                        <span className="ml-2">
                          {typeLabels[type as keyof typeof typeLabels] || type} ({typeCount})
                        </span>
                      </Button>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Technologies */}
              {product.technologies && product.technologies.length > 0 && (
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="text-lg">Tecnologías</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {product.technologies.map((tech: string) => (
                        <Badge key={tech} variant="outline" data-testid={`tech-${tech}`}>
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Main content area */}
            <div className="lg:col-span-3">
              {loadingAssets ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="animate-pulse">
                      <div className="bg-gray-200 h-24 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : filteredAssets.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No hay contenido disponible
                    </h3>
                    <p className="text-gray-600">
                      {activeAssetType === 'all' 
                        ? 'Este producto aún no tiene contenido disponible.'
                        : `No hay ${activeAssetType === 'video' ? 'videos' : activeAssetType} disponibles.`
                      }
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* Success Alert */}
                  <Alert className="bg-green-50 border-green-200" data-testid="alert-access-granted">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      <div className="font-medium mb-1">¡Acceso completo otorgado!</div>
                      <div className="text-sm">
                        Puedes descargar todos los recursos y acceder a la documentación completa.
                      </div>
                    </AlertDescription>
                  </Alert>

                  {/* Assets list */}
                  {filteredAssets
                    .sort((a, b) => a.order - b.order)
                    .map((asset) => (
                    <Card key={asset.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className="p-2 bg-primary/10 rounded-lg">
                              {getAssetIcon(asset.type)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900" data-testid={`asset-title-${asset.id}`}>
                                {asset.title}
                              </h3>
                              <p className="text-sm text-gray-600 capitalize">
                                {asset.type === 'video' && 'Video de instalación'}
                                {asset.type === 'doc' && 'Documentación'}
                                {asset.type === 'zip' && 'Archivo descargable'}
                                {asset.type === 'template' && 'Plantilla de código'}
                                {asset.type === 'repository' && 'Repositorio de código'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            {asset.type === 'video' ? (
                              <Button
                                onClick={() => window.open(asset.url, '_blank')}
                                data-testid={`button-play-${asset.id}`}
                              >
                                <PlayCircle className="mr-2 h-4 w-4" />
                                Ver Video
                              </Button>
                            ) : (
                              <Button
                                onClick={() => window.open(asset.url, '_blank')}
                                data-testid={`button-download-${asset.id}`}
                              >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                {asset.type === 'repository' ? 'Ver Repositorio' : 'Descargar'}
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        
        <Footer />
      </div>
    </AuthGuard>
  );
}
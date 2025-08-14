import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import {
  ArrowLeft,
  Play,
  Download,
  ExternalLink,
  FileText,
  Video,
  Code2,
  Archive,
  ChevronDown,
  ChevronRight,
  Clock,
  Calendar,
  CheckCircle,
  Zap,
  HelpCircle,
  Shield,
  History,
  Eye,
  FileCode,
  GitBranch,
  Layers,
  Timer,
  Star,
  Award,
  Bookmark,
  ChevronUp,
  PlayCircle,
  Package,
  BookOpen,
  Smartphone,
  Globe
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import AuthGuard from "@/components/auth-guard";

// Types
interface ProductAsset {
  id: string;
  type: 'hero_video' | 'video' | 'doc' | 'zip' | 'repo' | 'link';
  title: string;
  description: string;
  url: string;
  order: number;
  fileSize?: string;
  duration?: string;
  lastUpdated?: string;
  version?: string;
  format?: string;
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

interface PurchaseCheck {
  hasPurchased: boolean;
}

// Component para video modal
function VideoModal({ asset, isOpen, onClose }: { asset: ProductAsset; isOpen: boolean; onClose: () => void }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full h-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5" />
            {asset.title}
          </DialogTitle>
        </DialogHeader>
        <div className="flex-1 bg-black rounded-lg overflow-hidden">
          <iframe
            src={asset.url}
            className="w-full h-full"
            frameBorder="0"
            allowFullScreen
            title={asset.title}
          />
        </div>
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Timer className="h-4 w-4" />
              {asset.duration || '12:34'}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Actualizado hace 2 días
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Component para content block
function ContentBlockCard({ block, onDownload }: { block: any; onDownload?: (id: string) => void }) {
  const renderBlockContent = () => {
    switch (block.kind) {
      case 'text':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {block.title}
              </CardTitle>
              {block.subtitle && <p className="text-gray-600">{block.subtitle}</p>}
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                {block.body_md && (
                  <div dangerouslySetInnerHTML={{ __html: block.body_md.replace(/\n/g, '<br>') }} />
                )}
              </div>
            </CardContent>
          </Card>
        );

      case 'video':
        const isEmbeddable = block.meta_json?.embed && block.url;
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5" />
                {block.title}
                {block.meta_json?.duration_min && (
                  <Badge variant="secondary">{block.meta_json.duration_min} min</Badge>
                )}
              </CardTitle>
              {block.subtitle && <p className="text-gray-600">{block.subtitle}</p>}
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">{block.body_md}</p>
                
                {isEmbeddable ? (
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg">
                    <iframe
                      src={block.url}
                      title={block.title}
                      className="absolute inset-0 h-full w-full"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {block.meta_json?.thumbnail && (
                        <img 
                          src={block.meta_json.thumbnail} 
                          alt={block.title}
                          className="w-20 h-12 object-cover rounded"
                        />
                      )}
                      <div>
                        <p className="font-medium">{block.title}</p>
                        <p className="text-sm text-gray-500">
                          Duración: {block.meta_json?.duration_min || 0} minutos
                        </p>
                      </div>
                    </div>
                    <Button onClick={() => window.open(block.url, '_blank')}>
                      <PlayCircle className="h-4 w-4 mr-2" />
                      Ver Video
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );

      case 'requirements':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                {block.title}
              </CardTitle>
              {block.subtitle && <p className="text-gray-600">{block.subtitle}</p>}
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {(block.meta_json?.items || []).map((item: string, idx: number) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        );

      case 'faq':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5" />
                {block.title}
              </CardTitle>
              {block.subtitle && <p className="text-gray-600">{block.subtitle}</p>}
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(block.meta_json?.qa || []).map((qa: any, idx: number) => (
                  <div key={idx}>
                    <h4 className="font-semibold mb-2">{qa.question}</h4>
                    <p className="text-gray-600">{qa.answer}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );

      case 'doc':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                {block.title}
              </CardTitle>
              {block.subtitle && <p className="text-gray-600">{block.subtitle}</p>}
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 flex-1">{block.body_md?.substring(0, 100)}...</p>
                <Button variant="outline" onClick={() => onDownload?.(block.id)}>
                  <Download className="h-4 w-4 mr-2" />
                  Descargar
                </Button>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return (
          <Card>
            <CardHeader>
              <CardTitle>{block.title}</CardTitle>
              {block.subtitle && <p className="text-gray-600">{block.subtitle}</p>}
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">{block.body_md || 'Contenido no disponible'}</p>
            </CardContent>
          </Card>
        );
    }
  };

  return renderBlockContent();
}

// Component para asset card premium
function AssetCard({ asset, onPlay, onDownload }: { asset: ProductAsset; onPlay?: () => void; onDownload?: (id: string) => void }) {
  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'hero_video':
      case 'video':
        return <PlayCircle className="h-5 w-5 text-blue-500" />;
      case 'doc':
        return <FileText className="h-5 w-5 text-green-500" />;
      case 'repo':
        return <GitBranch className="h-5 w-5 text-purple-500" />;
      case 'zip':
        return <Archive className="h-5 w-5 text-orange-500" />;
      case 'link':
        return <ExternalLink className="h-5 w-5 text-gray-500" />;
      default:
        return <FileCode className="h-5 w-5 text-gray-500" />;
    }
  };

  const getActionText = (type: string) => {
    switch (type) {
      case 'hero_video':
      case 'video':
        return `Ver Video de ${asset.title.toLowerCase()} (${asset.duration || '12:34'})`;
      case 'doc':
        return 'Ver Documentación';
      case 'repo':
        return 'Ver Repositorio';
      case 'zip':
        return `Descargar código completo (${asset.fileSize || '2.4 MB'})`;
      case 'link':
        return 'Abrir Enlace';
      default:
        return 'Acceder';
    }
  };

  const getMeta = (asset: ProductAsset) => {
    const meta = [];
    if (asset.duration) meta.push(asset.duration);
    if (asset.fileSize) meta.push(asset.fileSize);
    if (asset.format) meta.push(asset.format);
    if (asset.version) meta.push(`v${asset.version}`);
    meta.push(asset.lastUpdated || 'Actualizado hace 3 días');
    return meta;
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            <div className="p-2 bg-gray-50 rounded-lg">
              {getAssetIcon(asset.type)}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{asset.title}</h3>
              <p className="text-sm text-gray-600 mb-2">{asset.description}</p>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                {getMeta(asset).map((item, idx) => (
                  <span key={idx} className="flex items-center gap-1">
                    {idx === 0 && asset.type === 'video' && <Timer className="h-3 w-3" />}
                    {idx === 0 && asset.type === 'zip' && <Package className="h-3 w-3" />}
                    {item}
                    {idx < getMeta(asset).length - 1 && <span className="mx-1">•</span>}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={onPlay}
              className="min-w-[120px]"
              data-testid={`button-${asset.type}-${asset.id}`}
            >
              {getActionText(asset.type)}
            </Button>

            {['repo', 'zip', 'doc'].includes(asset.type) && onDownload && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onDownload(asset.id)}
                data-testid={`button-download-${asset.id}`}
              >
                <Download className="h-4 w-4" />
              </Button>
            )}
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Component para sidebar pegajoso
function StickySidebar({ assets, activeSection, onSectionChange, onVideoPlay }: { 
  assets: ProductAsset[]; 
  activeSection: string; 
  onSectionChange: (section: string) => void;
  onVideoPlay?: (video: ProductAsset) => void;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  const assetsByType = {
    'Videos': (assets || []).filter(a => ['hero_video', 'video'].includes(a.type)),
    'Documentación': (assets || []).filter(a => a.type === 'doc'),
    'Código': (assets || []).filter(a => ['repo', 'zip'].includes(a.type)),
    'Enlaces': (assets || []).filter(a => a.type === 'link')
  };

  const getProgress = (type: string) => {
    // Mock progress - en producción vendría del estado del usuario
    const progressMap: Record<string, number> = {
      'Videos': 60,
      'Documentación': 30,
      'Código': 100,
      'Enlaces': 0
    };
    return progressMap[type] || 0;
  };

  return (
    <div className="sticky top-6 h-fit">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Contenido del Producto</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
            >
              {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </Button>
          </div>
        </CardHeader>
        {!isCollapsed && (
          <CardContent className="pt-0">
            <ScrollArea className="h-[400px]">
              <div className="space-y-4">
                {Object.entries(assetsByType).map(([type, typeAssets]) => {
                  if (typeAssets.length === 0) return null;
                  
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between mb-2">
                        <button
                          className={`text-sm font-medium ${
                            activeSection === type ? 'text-blue-600' : 'text-gray-700'
                          }`}
                          onClick={() => onSectionChange(type)}
                        >
                          {type} ({typeAssets.length})
                        </button>
                        <div className="flex items-center gap-2">
                          <Progress value={getProgress(type)} className="w-12 h-1" />
                          <span className="text-xs text-gray-500">{getProgress(type)}%</span>
                        </div>
                      </div>
                      <div className="space-y-1 ml-4">
                        {typeAssets.map((asset, idx) => (
                          <div 
                            key={asset.id}
                            className="flex items-center gap-2 text-sm cursor-pointer hover:text-blue-600 group"
                            onClick={() => {
                              if (asset.type === 'video' || asset.type === 'hero_video') {
                                onVideoPlay?.(asset);
                              }
                            }}
                          >
                            <CheckCircle className="h-3 w-3 text-green-500" />
                            <span className="truncate flex-1">{asset.title}</span>
                            {(asset.type === 'video' || asset.type === 'hero_video') && (
                              <PlayCircle className="h-3 w-3 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                            )}
                            {asset.duration && (
                              <span className="text-xs text-gray-500">{asset.duration}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
            
            <Separator className="my-4" />
            
            <div className="text-center">
              <Button variant="outline" size="sm" className="w-full">
                <Bookmark className="h-4 w-4 mr-2" />
                Continuar donde lo dejaste
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

// Component principal
export default function AccountProductPremium() {
  const { id: productId } = useParams();
  const { user } = useAuthStore();
  const [activeSection, setActiveSection] = useState('Videos');
  const [selectedVideo, setSelectedVideo] = useState<ProductAsset | null>(null);
  const [showDocumentation, setShowDocumentation] = useState(false);
  const [activeDocSection, setActiveDocSection] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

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

  // Get product assets
  const { data: assets = [], isLoading: loadingAssets } = useQuery<ProductAsset[]>({
    queryKey: ['/api/products/private', productId],
    enabled: !!productId && !!purchaseCheck?.hasPurchased,
  });

  // Get structured content blocks
  const { data: blocks = [], isLoading: loadingBlocks } = useQuery<any[]>({
    queryKey: ['/api/products', productId, 'blocks'],
    enabled: !!productId,
  });

  if (checkingPurchase || loadingProduct || loadingAssets || loadingBlocks) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="container mx-auto px-4 py-8">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-gray-200 rounded w-64"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </AuthGuard>
    );
  }

  if (!purchaseCheck?.hasPurchased) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="container mx-auto px-4 py-8">
            <Card className="max-w-2xl mx-auto">
              <CardContent className="p-8 text-center">
                <Shield className="h-16 w-16 text-red-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-4">Acceso Denegado</h2>
                <p className="text-gray-600 mb-6">
                  No tienes acceso a este producto. Necesitas comprarlo primero.
                </p>
                <Link href={`/product/${productId}`}>
                  <Button>Ver Producto</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </AuthGuard>
    );
  }

  if (!product) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="container mx-auto px-4 py-8">
            <Card className="max-w-2xl mx-auto">
              <CardContent className="p-8 text-center">
                <h2 className="text-2xl font-bold mb-4">Producto no encontrado</h2>
                <Link href="/account">
                  <Button>Volver a Mi Cuenta</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </AuthGuard>
    );
  }

  const heroVideo = assets && Array.isArray(assets) ? assets.find(a => a.type === 'hero_video') : null;
  const filteredAssets = assets && Array.isArray(assets) ? assets.filter(a => a.type !== 'hero_video') : [];

  // Función para manejar descargas
  const handleDownload = async (assetId?: string, type: 'single' | 'all' = 'single') => {
    if (type === 'all') {
      setDownloading('all');
      try {
        // Crear un ZIP con todos los archivos descargables
        const downloadableAssets = filteredAssets.filter(a => ['repo', 'zip', 'doc'].includes(a.type));
        const response = await fetch(`/api/assets/download-all/${productId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ assetIds: downloadableAssets.map(a => a.id) })
        });
        
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${product?.title || 'product'}-complete.zip`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }
      } catch (error) {
        console.error('Error downloading all assets:', error);
      } finally {
        setDownloading(null);
      }
    } else if (assetId) {
      setDownloading(assetId);
      try {
        const response = await fetch(`/api/assets/download/${assetId}`);
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `asset-${assetId}.zip`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }
      } catch (error) {
        console.error('Error downloading asset:', error);
      } finally {
        setDownloading(null);
      }
    }
  };

  // Función para abrir documentación
  const handleViewDocumentation = () => {
    const docAssets = filteredAssets.filter(a => a.type === 'doc');
    if (docAssets.length > 0) {
      setActiveDocSection(docAssets[0].id);
    }
    setShowDocumentation(true);
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        
        {/* Breadcrumb */}
        <div className="bg-white border-b">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Link href="/account" className="text-blue-600 hover:text-blue-800">
                Mi Biblioteca
              </Link>
              <span className="text-gray-400">/</span>
              <span className="text-gray-600">{product.title}</span>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Hero Section Compacto */}
              <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-0">
                <CardContent className="p-6">
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0">
                      <div className="w-20 h-20 bg-white rounded-lg shadow-sm overflow-hidden">
                        {product.imageUrl ? (
                          <img 
                            src={product.imageUrl} 
                            alt={product.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <Package className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-2xl font-bold text-gray-900">{product.title}</h1>
                            <Badge className="bg-green-100 text-green-800 border-green-200">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Comprado
                            </Badge>
                          </div>
                          <p className="text-blue-600 font-medium text-sm mb-3">
                            Acceso completo otorgado – recursos ilimitados, actualizaciones incluidas
                          </p>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900">${product.price}</div>
                          <div className="text-sm text-gray-500">Precio pagado</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 mb-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="h-4 w-4" />
                          <span>Última actualización: Hace 2 días</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Award className="h-4 w-4" />
                          <span>Versión 2.1</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Timer className="h-4 w-4" />
                          <span>3h 45min de vídeos</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        {heroVideo ? (
                          <Button
                            size="lg"
                            onClick={() => setSelectedVideo(heroVideo)}
                            className="bg-blue-600 hover:bg-blue-700"
                            data-testid="button-start-now"
                          >
                            <Zap className="h-4 w-4 mr-2" />
                            Empezar Ahora
                          </Button>
                        ) : (
                          <Button 
                            size="lg" 
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={handleViewDocumentation}
                            data-testid="button-view-documentation"
                          >
                            <BookOpen className="h-4 w-4 mr-2" />
                            Ver Documentación
                          </Button>
                        )}
                        
                        <Button 
                          variant="outline" 
                          size="lg"
                          onClick={() => handleDownload(undefined, 'all')}
                          disabled={downloading === 'all'}
                          data-testid="button-download-all"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          {downloading === 'all' ? 'Descargando...' : 'Descargar Todo'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Soporte y Licencia */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2 text-sm">
                        <HelpCircle className="h-4 w-4 text-blue-500" />
                        <span>¿Problemas?</span>
                        <Button variant="link" size="sm" className="h-auto p-0 text-blue-600">
                          Ver guía
                        </Button>
                        <span className="text-gray-300">|</span>
                        <Button variant="link" size="sm" className="h-auto p-0 text-blue-600">
                          Contactar
                        </Button>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm">
                        <Shield className="h-4 w-4 text-green-500" />
                        <span>Licencia: Uso Comercial Completo</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Assets por Secciones */}
              <div className="space-y-6">
                {['Videos', 'Documentación', 'Código', 'Enlaces'].map(section => {
                  let sectionAssets: ProductAsset[] = [];
                  switch (section) {
                    case 'Videos':
                      sectionAssets = filteredAssets.filter(a => a.type === 'video');
                      break;
                    case 'Documentación':
                      sectionAssets = filteredAssets.filter(a => a.type === 'doc');
                      break;
                    case 'Código':
                      sectionAssets = filteredAssets.filter(a => ['repo', 'zip'].includes(a.type));
                      break;
                    case 'Enlaces':
                      sectionAssets = filteredAssets.filter(a => a.type === 'link');
                      break;
                  }
                  
                  if (sectionAssets.length === 0) return null;

                  return (
                    <Card key={section}>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span>{section}</span>
                          <Badge variant="secondary">{sectionAssets.length} elementos</Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {sectionAssets.map(asset => (
                          <AssetCard 
                            key={asset.id} 
                            asset={asset}
                            onPlay={() => asset.type === 'video' && setSelectedVideo(asset)}
                            onDownload={handleDownload}
                          />
                        ))}
                      </CardContent>
                    </Card>
                  );
                })}
                
                {/* New Structured Content Blocks */}
                {blocks && blocks.length > 0 && (
                  <div className="mt-8">
                    <h2 className="text-2xl font-bold mb-6">Contenido Adicional</h2>
                    <div className="space-y-6">
                      {blocks.map((block: any) => (
                        <ContentBlockCard key={block.id} block={block} onDownload={handleDownload} />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Changelog */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Novedades del Producto
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { version: '2.1', date: 'Hace 2 días', changes: ['Añadido módulo de autenticación avanzada', 'Mejorados los estilos CSS'] },
                      { version: '2.0', date: 'Hace 1 semana', changes: ['Nueva interfaz de usuario', 'Integración con API REST'] },
                      { version: '1.9', date: 'Hace 2 semanas', changes: ['Corrección de bugs menores', 'Documentación actualizada'] }
                    ].map((release, idx) => (
                      <div key={idx} className="flex gap-4">
                        <Badge variant="outline" className="min-w-fit">v{release.version}</Badge>
                        <div>
                          <div className="text-sm text-gray-500 mb-1">{release.date}</div>
                          <ul className="text-sm space-y-1">
                            {release.changes.map((change, changeIdx) => (
                              <li key={changeIdx} className="flex items-center gap-2">
                                <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                                {change}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Upsell Sutil */}
              <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-purple-600" />
                    Te puede interesar
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { title: 'Sistema de Pagos Avanzado', price: '$49', description: 'Stripe + PayPal + Criptomonedas' },
                      { title: 'Dashboard Analytics Pro', price: '$39', description: 'Gráficos y reportes en tiempo real' }
                    ].map((suggestion, idx) => (
                      <div key={idx} className="bg-white rounded-lg p-4 border">
                        <h4 className="font-semibold mb-1">{suggestion.title}</h4>
                        <p className="text-sm text-gray-600 mb-3">{suggestion.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-purple-600">{suggestion.price}</span>
                          <Button size="sm" variant="outline">Ver más</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar Pegajoso */}
            <div className="lg:col-span-1">
              <StickySidebar 
                assets={assets && Array.isArray(assets) ? assets : []}
                activeSection={activeSection}
                onSectionChange={setActiveSection}
                onVideoPlay={setSelectedVideo}
              />
            </div>
          </div>
        </div>

        <Footer />

        {/* Video Modal */}
        {selectedVideo && (
          <VideoModal
            asset={selectedVideo}
            isOpen={!!selectedVideo}
            onClose={() => setSelectedVideo(null)}
          />
        )}

        {/* Documentation Modal */}
        <Dialog open={showDocumentation} onOpenChange={setShowDocumentation}>
          <DialogContent className="max-w-6xl w-full h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Documentación - {product?.title}
              </DialogTitle>
            </DialogHeader>
            
            <div className="flex flex-1 overflow-hidden">
              {/* Sidebar de navegación */}
              <div className="w-1/4 border-r pr-4 overflow-y-auto">
                <div className="space-y-2">
                  {filteredAssets.filter(a => a.type === 'doc').map(doc => (
                    <Button
                      key={doc.id}
                      variant={activeDocSection === doc.id ? "default" : "ghost"}
                      className="w-full justify-start"
                      onClick={() => setActiveDocSection(doc.id)}
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      {doc.title}
                    </Button>
                  ))}
                </div>
                
                <Separator className="my-4" />
                
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-gray-600">Descargas Rápidas</h4>
                  {filteredAssets.filter(a => ['repo', 'zip'].includes(a.type)).map(asset => (
                    <Button
                      key={asset.id}
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => handleDownload(asset.id)}
                      disabled={downloading === asset.id}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      {downloading === asset.id ? 'Descargando...' : asset.title}
                    </Button>
                  ))}
                </div>
              </div>
              
              {/* Contenido principal */}
              <div className="flex-1 pl-6 overflow-y-auto">
                {activeDocSection ? (
                  <div className="prose max-w-none">
                    {(() => {
                      const activeDoc = filteredAssets.find(a => a.id === activeDocSection);
                      if (!activeDoc) return null;
                      
                      return (
                        <div>
                          <div className="flex items-center justify-between mb-6">
                            <h1 className="text-2xl font-bold">{activeDoc.title}</h1>
                            <Button
                              variant="outline"
                              onClick={() => handleDownload(activeDoc.id)}
                              disabled={downloading === activeDoc.id}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              {downloading === activeDoc.id ? 'Descargando...' : 'Descargar'}
                            </Button>
                          </div>
                          
                          <p className="text-gray-600 mb-6">{activeDoc.description}</p>
                          
                          {/* Contenido simulado de documentación */}
                          <div className="space-y-6">
                            <section>
                              <h2 className="text-xl font-semibold mb-3">Instalación</h2>
                              <div className="bg-gray-100 p-4 rounded-lg">
                                <code className="text-sm">
                                  npm install {product?.title?.toLowerCase().replace(/\s+/g, '-')}
                                  <br />
                                  cd {product?.title?.toLowerCase().replace(/\s+/g, '-')}
                                  <br />
                                  npm run dev
                                </code>
                              </div>
                            </section>
                            
                            <section>
                              <h2 className="text-xl font-semibold mb-3">Configuración</h2>
                              <p>Para configurar este módulo, sigue estos pasos:</p>
                              <ol className="list-decimal list-inside space-y-2 mt-3">
                                <li>Copia el archivo .env.example a .env</li>
                                <li>Configura las variables de entorno necesarias</li>
                                <li>Ejecuta las migraciones de base de datos</li>
                                <li>Inicia el servidor de desarrollo</li>
                              </ol>
                            </section>
                            
                            <section>
                              <h2 className="text-xl font-semibold mb-3">Uso Básico</h2>
                              <p>Ejemplo de uso básico del componente:</p>
                              <div className="bg-gray-100 p-4 rounded-lg mt-3">
                                <code className="text-sm">
                                  {`import { ${activeDoc.title.replace(/\s+/g, '')} } from './${activeDoc.title.toLowerCase()}';

function App() {
  return (
    <${activeDoc.title.replace(/\s+/g, '')} 
      config={{
        apiKey: 'your-api-key',
        theme: 'dark'
      }}
    />
  );
}`}
                                </code>
                              </div>
                            </section>
                            
                            <section>
                              <h2 className="text-xl font-semibold mb-3">API Reference</h2>
                              <div className="border rounded-lg overflow-hidden">
                                <table className="w-full">
                                  <thead className="bg-gray-50">
                                    <tr>
                                      <th className="text-left p-3 font-semibold">Método</th>
                                      <th className="text-left p-3 font-semibold">Descripción</th>
                                      <th className="text-left p-3 font-semibold">Parámetros</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y">
                                    <tr>
                                      <td className="p-3 font-mono text-sm">init()</td>
                                      <td className="p-3">Inicializa el componente</td>
                                      <td className="p-3">config: object</td>
                                    </tr>
                                    <tr>
                                      <td className="p-3 font-mono text-sm">destroy()</td>
                                      <td className="p-3">Destruye la instancia</td>
                                      <td className="p-3">-</td>
                                    </tr>
                                    <tr>
                                      <td className="p-3 font-mono text-sm">update()</td>
                                      <td className="p-3">Actualiza la configuración</td>
                                      <td className="p-3">newConfig: object</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </section>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Selecciona una sección de documentación del panel izquierdo</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}
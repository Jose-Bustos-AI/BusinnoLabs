import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  PlayCircle, 
  FileText, 
  Github, 
  Download, 
  ChevronDown, 
  ChevronRight,
  ArrowLeft,
  ExternalLink
} from "lucide-react";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import type { Product, ProductAsset } from "@shared/schema";

interface ProductWithAssets extends Product {
  assets: ProductAsset[];
  userHasAccess: boolean;
}

export default function ProductPrivatePage() {
  const [match, params] = useRoute("/account/product/:id");
  const [, setLocation] = useLocation();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    'getting-started': true,
    'videos': true,
    'docs': false,
    'repo': false,
    'downloads': false,
  });

  const { data: productData, isLoading, error } = useQuery<ProductWithAssets>({
    queryKey: ['/api/products/private', params?.id],
    enabled: !!params?.id,
  });

  // Redirect if user doesn't have access
  useEffect(() => {
    if (productData && !productData.userHasAccess) {
      setLocation(`/product/${productData.slug}`);
    }
  }, [productData, setLocation]);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const groupedAssets = productData?.assets ? {
    hero_video: productData.assets.filter(asset => asset.type === 'hero_video'),
    video: productData.assets.filter(asset => asset.type === 'video'),
    doc: productData.assets.filter(asset => asset.type === 'doc'), 
    repo: productData.assets.filter(asset => asset.type === 'repo'),
    zip: productData.assets.filter(asset => asset.type === 'zip'),
  } : {};

  const handleDownload = async (assetId: string, title: string) => {
    try {
      const response = await fetch(`/api/assets/download/${assetId}`);
      if (response.ok) {
        // For now, just redirect to the URL
        const data = await response.json();
        if (data.downloadUrl) {
          window.open(data.downloadUrl, '_blank');
        }
      }
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  if (!match) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/3 mb-4"></div>
            <div className="h-64 bg-gray-300 rounded mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <div className="lg:col-span-1">
                <div className="h-96 bg-gray-300 rounded"></div>
              </div>
              <div className="lg:col-span-3">
                <div className="h-48 bg-gray-300 rounded"></div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !productData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Producto no encontrado</h1>
          <p className="text-gray-600 mb-8">
            Este producto no existe o no tienes acceso a él.
          </p>
          <div className="space-y-4">
            <Button onClick={() => setLocation('/catalog')} data-testid="button-back-catalog">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al catálogo
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-product-title">
              {productData.title}
            </h1>
            <Badge variant="default" className="bg-green-100 text-green-800">
              Comprado
            </Badge>
          </div>
          <Button 
            variant="ghost" 
            onClick={() => setLocation('/dashboard')}
            className="text-gray-600 hover:text-gray-900"
            data-testid="button-back-dashboard"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Mi Biblioteca
          </Button>
        </div>

        {/* Hero Video */}
        {groupedAssets.hero_video?.[0] && (
          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="aspect-video rounded-lg overflow-hidden bg-gray-900">
                <iframe
                  src={groupedAssets.hero_video[0].url}
                  className="w-full h-full"
                  allowFullScreen
                  title={groupedAssets.hero_video[0].title}
                />
              </div>
              <h3 className="text-lg font-semibold mt-4" data-testid="text-hero-title">
                {groupedAssets.hero_video[0].title}
              </h3>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-4 sticky top-8">
              {/* Getting Started */}
              <Card>
                <Collapsible 
                  open={openSections['getting-started']}
                  onOpenChange={() => toggleSection('getting-started')}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-gray-50 pb-3">
                      <CardTitle className="flex items-center justify-between text-base">
                        Empieza aquí
                        {openSections['getting-started'] ? 
                          <ChevronDown className="h-4 w-4" /> : 
                          <ChevronRight className="h-4 w-4" />
                        }
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-2">
                          <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">1</span>
                          <span>Revisa la demostración en el video principal</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">2</span>
                          <span>Descarga el código fuente del repositorio</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">3</span>
                          <span>Sigue los videos de instalación paso a paso</span>
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>

              {/* Installation Videos */}
              {groupedAssets.video && groupedAssets.video.length > 0 && (
                <Card>
                  <Collapsible 
                    open={openSections.videos}
                    onOpenChange={() => toggleSection('videos')}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 pb-3">
                        <CardTitle className="flex items-center justify-between text-base">
                          <div className="flex items-center gap-2">
                            <PlayCircle className="h-4 w-4" />
                            Vídeos de instalación
                          </div>
                          {openSections.videos ? 
                            <ChevronDown className="h-4 w-4" /> : 
                            <ChevronRight className="h-4 w-4" />
                          }
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          {groupedAssets.video.map((asset) => (
                            <button
                              key={asset.id}
                              className="w-full text-left p-2 rounded hover:bg-gray-50 flex items-center gap-2"
                              onClick={() => window.open(asset.url, '_blank')}
                              data-testid={`button-video-${asset.id}`}
                            >
                              <PlayCircle className="h-4 w-4 text-blue-600" />
                              <span className="text-sm">{asset.title}</span>
                            </button>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              )}

              {/* Documentation */}
              {groupedAssets.doc && groupedAssets.doc.length > 0 && (
                <Card>
                  <Collapsible 
                    open={openSections.docs}
                    onOpenChange={() => toggleSection('docs')}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 pb-3">
                        <CardTitle className="flex items-center justify-between text-base">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Documentación
                          </div>
                          {openSections.docs ? 
                            <ChevronDown className="h-4 w-4" /> : 
                            <ChevronRight className="h-4 w-4" />
                          }
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          {groupedAssets.doc.map((asset) => (
                            <a
                              key={asset.id}
                              href={asset.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full text-left p-2 rounded hover:bg-gray-50 flex items-center gap-2"
                              data-testid={`link-doc-${asset.id}`}
                            >
                              <FileText className="h-4 w-4 text-green-600" />
                              <span className="text-sm flex-1">{asset.title}</span>
                              <ExternalLink className="h-3 w-3 text-gray-400" />
                            </a>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              )}

              {/* Repository */}
              {groupedAssets.repo && groupedAssets.repo.length > 0 && (
                <Card>
                  <Collapsible 
                    open={openSections.repo}
                    onOpenChange={() => toggleSection('repo')}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 pb-3">
                        <CardTitle className="flex items-center justify-between text-base">
                          <div className="flex items-center gap-2">
                            <Github className="h-4 w-4" />
                            Repositorio
                          </div>
                          {openSections.repo ? 
                            <ChevronDown className="h-4 w-4" /> : 
                            <ChevronRight className="h-4 w-4" />
                          }
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          {groupedAssets.repo.map((asset) => (
                            <a
                              key={asset.id}
                              href={asset.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                              data-testid={`link-repo-${asset.id}`}
                            >
                              <Button variant="outline" className="w-full justify-start">
                                <Github className="mr-2 h-4 w-4" />
                                Abrir GitHub
                              </Button>
                            </a>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              )}

              {/* Downloads */}
              {groupedAssets.zip && groupedAssets.zip.length > 0 && (
                <Card>
                  <Collapsible 
                    open={openSections.downloads}
                    onOpenChange={() => toggleSection('downloads')}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 pb-3">
                        <CardTitle className="flex items-center justify-between text-base">
                          <div className="flex items-center gap-2">
                            <Download className="h-4 w-4" />
                            Descargas
                          </div>
                          {openSections.downloads ? 
                            <ChevronDown className="h-4 w-4" /> : 
                            <ChevronRight className="h-4 w-4" />
                          }
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          {groupedAssets.zip.map((asset) => (
                            <Button
                              key={asset.id}
                              variant="outline"
                              className="w-full justify-start"
                              onClick={() => handleDownload(asset.id, asset.title)}
                              data-testid={`button-download-${asset.id}`}
                            >
                              <Download className="mr-2 h-4 w-4" />
                              {asset.title}
                            </Button>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Acerca de este producto</CardTitle>
              </CardHeader>
              <CardContent>
                <div 
                  className="prose max-w-none"
                  dangerouslySetInnerHTML={{ __html: productData.description }}
                />
                
                <Separator className="my-8" />
                
                {/* Upsell Section */}
                <div className="bg-blue-50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">
                    ¿Te gustó este producto?
                  </h3>
                  <p className="text-blue-800 mb-4">
                    Explora más microSaaS en nuestro catálogo y construye tu propia suite de herramientas.
                  </p>
                  <Button 
                    variant="outline" 
                    className="border-blue-300 text-blue-700 hover:bg-blue-100"
                    onClick={() => setLocation('/catalog')}
                    data-testid="button-browse-catalog"
                  >
                    Explorar catálogo
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
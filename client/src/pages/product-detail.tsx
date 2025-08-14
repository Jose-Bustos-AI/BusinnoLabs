import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Check, ShoppingCart, Heart, Play } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { useState } from "react";

interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  shortDescription: string;
  imageUrl?: string;
  price: string;
  rating: string;
  reviewCount: number;
  salesCount: number;
  updatedAt: string;
  tags?: string[];
  technologies?: string[];
  features?: string[];
}

interface PurchaseCheck {
  hasPurchased: boolean;
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { user } = useAuthStore();
  const [isWishlisted, setIsWishlisted] = useState(false);

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ["/api/products/slug", slug],
  });

  const { data: purchaseCheck } = useQuery<PurchaseCheck>({
    queryKey: ["/api/purchases/check", product?.id],
    enabled: !!user && !!product?.id,
  });

  // Get public content blocks
  const { data: blocks = [] } = useQuery<any[]>({
    queryKey: ['/api/products', product?.id, 'blocks'],
    enabled: !!product?.id,
  });

  const hasPurchased = purchaseCheck?.hasPurchased;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="bg-gray-200 h-8 w-1/3 rounded mb-4"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-gray-200 h-96 rounded-lg"></div>
              <div className="space-y-4">
                <div className="bg-gray-200 h-12 rounded"></div>
                <div className="bg-gray-200 h-6 rounded"></div>
                <div className="bg-gray-200 h-32 rounded"></div>
              </div>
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Producto no encontrado</h1>
            <Link href="/catalog">
              <Button>Volver al catálogo</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="mb-8" data-testid="breadcrumb">
          <Link href="/catalog" className="text-primary hover:text-blue-600">
            Catálogo
          </Link>
          <span className="mx-2 text-gray-500">/</span>
          <span className="text-gray-900">{product.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Product Media */}
          <div>
            <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center mb-4 relative overflow-hidden">
              {product.imageUrl ? (
                <img 
                  src={product.imageUrl} 
                  alt={product.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Play className="text-white text-6xl" />
              )}
              <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                <Button size="lg" className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white border-white">
                  <Play className="mr-2 h-5 w-5" />
                  Ver Demo
                </Button>
              </div>
            </div>
            
            <div className="text-center">
              <p className="text-gray-600 mb-6" data-testid="text-product-description">
                {product.description}
              </p>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <Check className="text-blue-600 mt-1 mr-3 flex-shrink-0" />
                  <div className="text-left">
                    <h4 className="font-medium text-blue-900 mb-1">¿Qué incluye?</h4>
                    <ul className="space-y-1 text-blue-700 text-sm">
                      {product.features?.map((feature: string, index: number) => (
                        <li key={index} className="flex items-center">
                          <Check className="text-green-500 mr-2 h-4 w-4 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Product Info */}
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-product-title">
                  {product.title}
                </h1>
                <div className="flex items-center space-x-4 mb-4">
                  <div className="flex items-center">
                    <Star className="h-5 w-5 text-yellow-400 fill-current" />
                    <span className="ml-1 text-gray-700 font-medium" data-testid="text-product-rating">
                      {product.rating}
                    </span>
                    <span className="ml-1 text-gray-500" data-testid="text-review-count">
                      ({product.reviewCount} reviews)
                    </span>
                  </div>
                  <span className="text-gray-500" data-testid="text-sales-count">
                    {product.salesCount} ventas
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsWishlisted(!isWishlisted)}
                data-testid="button-wishlist"
              >
                <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current text-red-500' : 'text-gray-400'}`} />
              </Button>
            </div>

            <p className="text-gray-600 mb-6" data-testid="text-short-description">
              {product.shortDescription}
            </p>
            
            {/* Tags and Technologies */}
            <div className="mb-6">
              <div className="mb-3">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Categorías:</h3>
                <div className="flex flex-wrap gap-2">
                  {product.tags?.map((tag: string) => (
                    <Badge key={tag} variant="secondary" data-testid={`tag-${tag}`}>
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Tecnologías:</h3>
                <div className="flex flex-wrap gap-2">
                  {product.technologies?.map((tech: string) => (
                    <Badge key={tech} variant="outline" data-testid={`tech-${tech}`}>
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Purchase Card */}
            <Card>
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <div className="text-4xl font-bold text-primary mb-2" data-testid="text-product-price">
                    ${product.price}
                  </div>
                  <div className="text-gray-600">Pago único • Licencia completa</div>
                </div>
                
                {hasPurchased ? (
                  <div className="space-y-3">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                      <Check className="h-6 w-6 text-green-600 mx-auto mb-2" />
                      <p className="text-green-800 font-medium">Ya tienes este producto</p>
                    </div>
                    <Link href={`/account/product/${product.id}`}>
                      <Button className="w-full" data-testid="button-access-product">
                        Acceder al Producto
                      </Button>
                    </Link>
                    <Link href="/dashboard">
                      <Button variant="outline" className="w-full" data-testid="button-go-to-dashboard">
                        Ver en Dashboard
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {user ? (
                      user.emailVerified ? (
                        <Link href={`/checkout/${product.id}`}>
                          <Button className="w-full" size="lg" data-testid="button-buy-now">
                            <ShoppingCart className="mr-2 h-5 w-5" />
                            Comprar Ahora
                          </Button>
                        </Link>
                      ) : (
                        // Skip email verification check in development
                        import.meta.env.DEV ? (
                          <Link href={`/checkout/${product.slug}`}>
                            <Button className="w-full" size="lg" data-testid="button-buy-now-dev">
                              Comprar Ahora - ${product.price}
                            </Button>
                          </Link>
                        ) : (
                          <Link href="/auth/verify-required">
                            <Button className="w-full" size="lg" variant="outline" data-testid="button-verify-email">
                              Verificar Email para Comprar
                            </Button>
                          </Link>
                        )
                      )
                    ) : (
                      <Link href="/login">
                        <Button className="w-full" size="lg" data-testid="button-login-to-buy">
                          Iniciar Sesión para Comprar
                        </Button>
                      </Link>
                    )}
                  </div>
                )}
                
                <div className="space-y-2 text-sm text-gray-600 mt-4">
                  <div className="flex justify-between">
                    <span>Última actualización:</span>
                    <span data-testid="text-last-updated">
                      {new Date(product.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Licencia:</span>
                    <span>Uso comercial incluido</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Content Blocks Section */}
      {blocks && blocks.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Vista Previa del Contenido</h2>
          <div className="grid gap-6">
            {blocks.map((block: any) => (
              <ContentPreviewCard key={block.id} block={block} />
            ))}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

// Component for public content preview
function ContentPreviewCard({ block }: { block: any }) {
  const renderBlock = () => {
    switch (block.kind) {
      case 'text':
        return (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Star className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2">{block.title}</h3>
                  {block.subtitle && <p className="text-gray-600 mb-3">{block.subtitle}</p>}
                  <div className="prose max-w-none text-gray-700">
                    {block.body_md && (
                      <div dangerouslySetInnerHTML={{ __html: block.body_md.replace(/\n/g, '<br>') }} />
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'video':
        const isEmbeddable = block.meta_json?.embed && block.url;
        return (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-red-100 rounded-lg">
                  <Play className="h-5 w-5 text-red-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-semibold">{block.title}</h3>
                    {block.meta_json?.duration_min && (
                      <Badge variant="secondary">{block.meta_json.duration_min} min</Badge>
                    )}
                  </div>
                  {block.subtitle && <p className="text-gray-600 mb-4">{block.subtitle}</p>}
                  <p className="text-gray-700 mb-4">{block.body_md}</p>
                  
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
                    <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                      {block.meta_json?.thumbnail && (
                        <img 
                          src={block.meta_json.thumbnail} 
                          alt={block.title}
                          className="w-24 h-16 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">{block.title}</p>
                        <p className="text-sm text-gray-500">
                          Duración: {block.meta_json?.duration_min || 0} minutos
                        </p>
                      </div>
                      <Button onClick={() => window.open(block.url, '_blank')}>
                        <Play className="h-4 w-4 mr-2" />
                        Ver Video
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'requirements':
        return (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Check className="h-5 w-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2">{block.title}</h3>
                  {block.subtitle && <p className="text-gray-600 mb-3">{block.subtitle}</p>}
                  <ul className="space-y-2">
                    {(block.meta_json?.items || []).map((item: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'faq':
        return (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Star className="h-5 w-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2">{block.title}</h3>
                  {block.subtitle && <p className="text-gray-600 mb-4">{block.subtitle}</p>}
                  <div className="space-y-4">
                    {(block.meta_json?.qa || []).slice(0, 3).map((qa: any, idx: number) => (
                      <div key={idx} className="border-l-4 border-purple-200 pl-4">
                        <h4 className="font-semibold mb-1">{qa.question}</h4>
                        <p className="text-gray-600">{qa.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return renderBlock();
}

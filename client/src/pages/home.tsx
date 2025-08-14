import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import ProductCard from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Star } from "lucide-react";
import type { Product } from "@shared/schema";

export default function Home() {
  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const featuredProducts = products.slice(0, 3);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-purple-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-white mb-6">
              Encuentra el microSaaS perfecto<br />
              <span className="text-yellow-300">listo para implementar</span>
            </h1>
            <p className="text-xl text-gray-200 mb-8 max-w-3xl mx-auto">
              Explora nuestra colección de microSaaS completos con código fuente, documentación y guías de instalación. 
              Modelo Show & Sell: compralo, descárgalo, implementalo.
            </p>
            <div className="flex justify-center space-x-4">
              <Link href="/catalog">
                <Button 
                  size="lg" 
                  className="bg-white text-primary px-8 py-4 text-lg font-semibold hover:bg-gray-100"
                  data-testid="button-explore-catalog"
                >
                  Explorar Catálogo
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-2 border-white text-white px-8 py-4 text-lg font-semibold hover:bg-white hover:text-primary"
                data-testid="button-see-demo"
              >
                Ver Demo
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-primary mb-2" data-testid="text-total-products">150+</div>
              <div className="text-gray-600">microSaaS Disponibles</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-purple-600 mb-2" data-testid="text-total-developers">5,000+</div>
              <div className="text-gray-600">Desarrolladores</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-green-600 mb-2" data-testid="text-satisfaction">98%</div>
              <div className="text-gray-600">Satisfacción</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2" data-testid="text-delivery-time">24h</div>
              <div className="text-gray-600">Tiempo de Entrega</div>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Products */}
      <div className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Productos Destacados</h2>
            <p className="text-xl text-gray-600">Los microSaaS más populares de nuestra plataforma</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="text-center mt-12">
            <Link href="/catalog">
              <Button 
                variant="outline" 
                size="lg" 
                className="border-2 border-primary text-primary px-8 py-3 font-semibold hover:bg-primary hover:text-white"
                data-testid="button-view-all-products"
              >
                Ver Todos los Productos
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* User Benefits */}
      <div className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Tu Biblioteca Personal</h2>
            <p className="text-xl text-gray-600">Accede a todos tus productos comprados en cualquier momento</p>
          </div>
          
          <div className="bg-gray-50 rounded-xl p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Star className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Código Fuente Completo</h3>
                <p className="text-gray-600">Acceso inmediato al código fuente completo y documentación detallada</p>
              </div>
              
              <div className="text-center">
                <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Star className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Implementación Rápida</h3>
                <p className="text-gray-600">Guías paso a paso y videos tutoriales para implementar en minutos</p>
              </div>
              
              <div className="text-center">
                <div className="bg-purple-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Star className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Soporte Incluido</h3>
                <p className="text-gray-600">30 días de soporte técnico incluido con cada compra</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

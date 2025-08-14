import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Heart } from "lucide-react";
import type { Product } from "@shared/schema";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
  };

  // Determine if this is a "bestseller" based on sales count
  const isBestseller = product.salesCount > 100;
  const isNew = new Date().getTime() - new Date(product.id).getTime() < 30 * 24 * 60 * 60 * 1000; // Rough approximation

  return (
    <Card className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow group">
      <div className="relative">
        <img
          src={product.imageUrl ?? "https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400"}
          alt={product.title}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        />
        
        {/* Badges */}
        <div className="absolute top-4 left-4">
          {isBestseller && (
            <Badge className="bg-green-600 hover:bg-green-700 text-white">
              Bestseller
            </Badge>
          )}
          {isNew && !isBestseller && (
            <Badge className="bg-purple-600 hover:bg-purple-700 text-white">
              Nuevo
            </Badge>
          )}
        </div>
        
        {/* Wishlist Button */}
        <div className="absolute top-4 right-4">
          <button
            onClick={handleWishlistToggle}
            className="bg-white bg-opacity-80 hover:bg-opacity-100 rounded-full p-2 transition-all"
            data-testid={`button-wishlist-${product.id}`}
          >
            <Heart
              className={`h-4 w-4 ${
                isWishlisted ? "fill-current text-red-500" : "text-gray-600"
              }`}
            />
          </button>
        </div>
      </div>
      
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-3">
          <h3 
            className="text-xl font-semibold text-gray-900 line-clamp-1"
            data-testid={`text-product-title-${product.id}`}
          >
            {product.title}
          </h3>
          <span 
            className="text-2xl font-bold text-primary flex-shrink-0"
            data-testid={`text-product-price-${product.id}`}
          >
            ${product.price}
          </span>
        </div>
        
        <p 
          className="text-gray-600 mb-4 line-clamp-2"
          data-testid={`text-product-description-${product.id}`}
        >
          {product.shortDescription}
        </p>
        
        {/* Technologies */}
        <div className="flex flex-wrap gap-2 mb-4">
          {product.technologies?.slice(0, 3).map((tech) => (
            <Badge
              key={tech}
              variant="secondary"
              className="text-xs"
              data-testid={`tag-tech-${tech.toLowerCase().replace(/\s+/g, '-')}-${product.id}`}
            >
              {tech}
            </Badge>
          )) ?? []}
        </div>
        
        {/* Rating and Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center text-sm text-gray-500">
            <Star className="h-4 w-4 text-yellow-400 fill-current mr-1" />
            <span data-testid={`text-rating-${product.id}`}>
              {product.rating}
            </span>
            <span className="mx-1">
              ({product.reviewCount} reviews)
            </span>
          </div>
          
          <Link href={`/product/${product.slug}`}>
            <Button
              size="sm"
              className="bg-primary hover:bg-blue-600 text-white"
              data-testid={`button-view-product-${product.id}`}
            >
              Ver Producto
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

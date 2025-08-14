import { 
  type User, 
  type InsertUser, 
  type Product, 
  type InsertProduct,
  type Purchase,
  type InsertPurchase,
  type ProductAsset,
  type InsertProductAsset,
  type Review,
  type InsertReview,
  users,
  products,
  purchases,
  productAssets,
  reviews
} from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq, ilike, and, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserStripeCustomerId(id: string, stripeCustomerId: string): Promise<User>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductBySlug(slug: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  searchProducts(query: string): Promise<Product[]>;

  // Purchases
  createPurchase(purchase: InsertPurchase): Promise<Purchase>;
  getUserPurchases(userId: string): Promise<Purchase[]>;
  checkUserPurchase(userId: string, productId: string): Promise<boolean>;
  getPurchaseStats(): Promise<{ totalSales: number; totalRevenue: string }>;

  // Product Assets
  getProductAssets(productId: string): Promise<ProductAsset[]>;
  createProductAsset(asset: InsertProductAsset): Promise<ProductAsset>;
  deleteProductAsset(id: string): Promise<void>;

  // Reviews
  getProductReviews(productId: string): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private products: Map<string, Product>;
  private purchases: Map<string, Purchase>;
  private productAssets: Map<string, ProductAsset>;
  private reviews: Map<string, Review>;

  constructor() {
    this.users = new Map();
    this.products = new Map();
    this.purchases = new Map();
    this.productAssets = new Map();
    this.reviews = new Map();
    
    // Initialize with sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Sample products
    const sampleProducts: Product[] = [
      {
        id: "1",
        slug: "analytics-dashboard-saas",
        title: "Analytics Dashboard SaaS",
        description: "Dashboard completo con métricas en tiempo real, charts interactivos, sistema de reportes avanzado y panel de administración. Incluye autenticación, gestión de usuarios y API REST completa.",
        shortDescription: "Dashboard completo con métricas en tiempo real, charts interactivos y sistema de reportes.",
        videoUrl: "https://example.com/video1.mp4",
        imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        price: "199.00",
        tags: ["analytics", "dashboard", "saas"],
        technologies: ["React", "Node.js", "PostgreSQL"],
        features: ["Código fuente completo", "Documentación de instalación", "Videos tutoriales", "Base de datos configurada", "30 días de soporte"],
        isActive: true,
        rating: "4.9",
        reviewCount: 127,
        salesCount: 127,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "2",
        slug: "ecommerce-starter",
        title: "E-commerce Starter",
        description: "Plataforma de e-commerce completa con carrito, pagos, gestión de inventario y panel admin. Incluye integración con Stripe, gestión de productos, sistema de órdenes y más.",
        shortDescription: "Plataforma de e-commerce completa con carrito, pagos, gestión de inventario y panel admin.",
        videoUrl: "https://example.com/video2.mp4",
        imageUrl: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        price: "299.00",
        tags: ["ecommerce", "shop", "payments"],
        technologies: ["Next.js", "Stripe", "MongoDB"],
        features: ["Carrito de compras", "Integración Stripe", "Panel de administración", "Gestión de inventario", "Sistema de órdenes"],
        isActive: true,
        rating: "4.8",
        reviewCount: 89,
        salesCount: 89,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "3",
        slug: "task-manager-pro",
        title: "Task Manager Pro",
        description: "Gestor de tareas y proyectos con colaboración en equipo, timetracking y reportes. Incluye asignación de tareas, seguimiento de tiempo, reportes de productividad y más.",
        shortDescription: "Gestor de tareas y proyectos con colaboración en equipo, timetracking y reportes.",
        videoUrl: "https://example.com/video3.mp4",
        imageUrl: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        price: "149.00",
        tags: ["productivity", "tasks", "team"],
        technologies: ["Vue.js", "Express", "Redis"],
        features: ["Gestión de tareas", "Colaboración en equipo", "Time tracking", "Reportes", "Notificaciones"],
        isActive: true,
        rating: "4.7",
        reviewCount: 203,
        salesCount: 203,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ];

    sampleProducts.forEach(product => {
      this.products.set(product.id, product);
    });
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      stripeCustomerId: null,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserStripeCustomerId(id: string, stripeCustomerId: string): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    
    const updatedUser = { ...user, stripeCustomerId };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values()).filter(p => p.isActive);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    return Array.from(this.products.values()).find(p => p.slug === slug);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = {
      ...insertProduct,
      id,
      videoUrl: insertProduct.videoUrl ?? null,
      imageUrl: insertProduct.imageUrl ?? null,
      tags: insertProduct.tags ?? null,
      technologies: insertProduct.technologies ?? null,
      features: insertProduct.features ?? null,
      isActive: insertProduct.isActive ?? true,
      rating: "0",
      reviewCount: 0,
      salesCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product> {
    const product = this.products.get(id);
    if (!product) throw new Error("Product not found");
    
    const updatedProduct = { 
      ...product, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<void> {
    this.products.delete(id);
  }

  async searchProducts(query: string): Promise<Product[]> {
    const lowercaseQuery = query.toLowerCase();
    return Array.from(this.products.values()).filter(product => 
      product.isActive && (
        product.title.toLowerCase().includes(lowercaseQuery) ||
        product.description.toLowerCase().includes(lowercaseQuery) ||
        (product.tags && product.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery))) ||
        (product.technologies && product.technologies.some(tech => tech.toLowerCase().includes(lowercaseQuery)))
      )
    );
  }

  // Purchases
  async createPurchase(insertPurchase: InsertPurchase): Promise<Purchase> {
    const id = randomUUID();
    const purchase: Purchase = {
      ...insertPurchase,
      id,
      stripePaymentIntentId: insertPurchase.stripePaymentIntentId ?? null,
      createdAt: new Date(),
    };
    this.purchases.set(id, purchase);
    
    // Update product sales count
    const product = this.products.get(insertPurchase.productId);
    if (product) {
      const updatedProduct = { 
        ...product, 
        salesCount: product.salesCount + 1,
        updatedAt: new Date()
      };
      this.products.set(product.id, updatedProduct);
    }
    
    return purchase;
  }

  async getUserPurchases(userId: string): Promise<Purchase[]> {
    return Array.from(this.purchases.values()).filter(p => p.userId === userId);
  }

  async checkUserPurchase(userId: string, productId: string): Promise<boolean> {
    return Array.from(this.purchases.values()).some(
      p => p.userId === userId && p.productId === productId
    );
  }

  async getPurchaseStats(): Promise<{ totalSales: number; totalRevenue: string }> {
    const purchases = Array.from(this.purchases.values());
    const totalSales = purchases.length;
    const totalRevenue = purchases.reduce((sum, purchase) => 
      sum + parseFloat(purchase.amount), 0
    ).toFixed(2);
    
    return { totalSales, totalRevenue };
  }

  // Product Assets
  async getProductAssets(productId: string): Promise<ProductAsset[]> {
    return Array.from(this.productAssets.values())
      .filter(asset => asset.productId === productId)
      .sort((a, b) => a.order - b.order);
  }

  async createProductAsset(insertAsset: InsertProductAsset): Promise<ProductAsset> {
    const id = randomUUID();
    const asset: ProductAsset = {
      ...insertAsset,
      id,
      order: insertAsset.order ?? 0,
      createdAt: new Date(),
    };
    this.productAssets.set(id, asset);
    return asset;
  }

  async deleteProductAsset(id: string): Promise<void> {
    this.productAssets.delete(id);
  }

  // Reviews
  async getProductReviews(productId: string): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(r => r.productId === productId);
  }

  async createReview(insertReview: InsertReview): Promise<Review> {
    const id = randomUUID();
    const review: Review = {
      ...insertReview,
      id,
      comment: insertReview.comment ?? null,
      createdAt: new Date(),
    };
    this.reviews.set(id, review);
    
    // Update product rating and review count
    const product = this.products.get(insertReview.productId);
    if (product) {
      const reviews = await this.getProductReviews(insertReview.productId);
      const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
      
      const updatedProduct = {
        ...product,
        rating: avgRating.toFixed(1),
        reviewCount: reviews.length,
        updatedAt: new Date()
      };
      this.products.set(product.id, updatedProduct);
    }
    
    return review;
  }
}

// Database Storage Implementation
class DbStorage implements IStorage {
  private db: ReturnType<typeof drizzle>;

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is required");
    }
    const client = postgres(process.env.DATABASE_URL);
    this.db = drizzle(client);
    this.initializeDatabase();
  }

  private async initializeDatabase() {
    try {
      // Test connection and create sample data if tables are empty
      const existingProducts = await this.db.select().from(products).limit(1);
      
      if (existingProducts.length === 0) {
        await this.createSampleData();
      }
    } catch (error) {
      console.error("Database initialization error:", error);
    }
  }

  private async createSampleData() {
    const sampleProducts = [
      {
        slug: "analytics-dashboard-saas",
        title: "Analytics Dashboard SaaS",
        description: "Dashboard completo con métricas en tiempo real, charts interactivos, sistema de reportes avanzado y panel de administración. Incluye autenticación, gestión de usuarios y API REST completa.",
        shortDescription: "Dashboard completo con métricas en tiempo real, charts interactivos y sistema de reportes.",
        videoUrl: "https://example.com/video1.mp4",
        imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        price: "199.00",
        tags: ["analytics", "dashboard", "saas"],
        technologies: ["React", "Node.js", "PostgreSQL"],
        features: ["Código fuente completo", "Documentación de instalación", "Videos tutoriales", "Base de datos configurada", "30 días de soporte"],
        rating: "4.9",
        reviewCount: 127,
        salesCount: 127,
      },
      {
        slug: "ecommerce-starter",
        title: "E-commerce Starter",
        description: "Plataforma de e-commerce completa con carrito, pagos, gestión de inventario y panel admin. Incluye integración con Stripe, gestión de productos, sistema de órdenes y más.",
        shortDescription: "Plataforma de e-commerce completa con carrito, pagos, gestión de inventario y panel admin.",
        videoUrl: "https://example.com/video2.mp4",
        imageUrl: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        price: "299.00",
        tags: ["ecommerce", "shop", "payments"],
        technologies: ["Next.js", "Stripe", "MongoDB"],
        features: ["Carrito de compras", "Integración Stripe", "Panel de administración", "Gestión de inventario", "Sistema de órdenes"],
        rating: "4.8",
        reviewCount: 89,
        salesCount: 89,
      },
      {
        slug: "task-manager-pro",
        title: "Task Manager Pro",
        description: "Gestor de tareas y proyectos con colaboración en equipo, timetracking y reportes. Incluye asignación de tareas, seguimiento de tiempo, reportes de productividad y más.",
        shortDescription: "Gestor de tareas y proyectos con colaboración en equipo, timetracking y reportes.",
        videoUrl: "https://example.com/video3.mp4",
        imageUrl: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400",
        price: "149.00",
        tags: ["productivity", "tasks", "team"],
        technologies: ["Vue.js", "Express", "Redis"],
        features: ["Gestión de tareas", "Colaboración en equipo", "Time tracking", "Reportes", "Notificaciones"],
        rating: "4.7",
        reviewCount: 203,
        salesCount: 203,
      }
    ];

    await this.db.insert(products).values(sampleProducts);
    console.log("Sample products created successfully");
    
    // Create sample product assets
    await this.createSampleAssets();
  }

  private async createSampleAssets() {
    try {
      // Get all products to create assets for them
      const allProducts = await this.db.select().from(products);
      
      for (const product of allProducts) {
        const sampleAssets: InsertProductAsset[] = [
          {
            productId: product.id,
            type: "video",
            title: "Video de Instalación Paso a Paso",
            url: `https://example.com/install-video-${product.slug}.mp4`,
            order: 1,
          },
          {
            productId: product.id,
            type: "doc",
            title: "Documentación Completa",
            url: `https://example.com/docs-${product.slug}.pdf`,
            order: 2,
          },
          {
            productId: product.id,
            type: "zip",
            title: "Código Fuente Completo",
            url: `https://github.com/businnovalabs/${product.slug}/archive/main.zip`,
            order: 3,
          },
          {
            productId: product.id,
            type: "template",
            title: "Plantillas y Configuraciones",
            url: `https://example.com/templates-${product.slug}.zip`,
            order: 4,
          },
          {
            productId: product.id,
            type: "repository",
            title: "Repositorio en GitHub",
            url: `https://github.com/businnovalabs/${product.slug}`,
            order: 5,
          }
        ];
        
        await this.db.insert(productAssets).values(sampleAssets);
      }
      
      console.log("Sample product assets created successfully");
    } catch (error) {
      console.error("Error creating sample assets:", error);
    }
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUserStripeCustomerId(id: string, stripeCustomerId: string): Promise<User> {
    const result = await this.db
      .update(users)
      .set({ stripeCustomerId })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await this.db.select().from(products).where(eq(products.isActive, true)).orderBy(desc(products.createdAt));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const result = await this.db.select().from(products).where(eq(products.id, id)).limit(1);
    return result[0];
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const result = await this.db.select().from(products).where(eq(products.slug, slug)).limit(1);
    return result[0];
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const result = await this.db.insert(products).values(product).returning();
    return result[0];
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product> {
    const result = await this.db
      .update(products)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return result[0];
  }

  async deleteProduct(id: string): Promise<void> {
    await this.db.delete(products).where(eq(products.id, id));
  }

  async searchProducts(query: string): Promise<Product[]> {
    return await this.db
      .select()
      .from(products)
      .where(
        and(
          eq(products.isActive, true),
          ilike(products.title, `%${query}%`)
        )
      )
      .orderBy(desc(products.createdAt));
  }

  // Purchases
  async createPurchase(purchase: InsertPurchase): Promise<Purchase> {
    const result = await this.db.insert(purchases).values(purchase).returning();
    
    // Update product sales count
    const product = await this.getProduct(purchase.productId);
    if (product) {
      await this.db
        .update(products)
        .set({ salesCount: product.salesCount + 1 })
        .where(eq(products.id, purchase.productId));
    }
    
    return result[0];
  }

  async getUserPurchases(userId: string): Promise<Purchase[]> {
    return await this.db.select().from(purchases).where(eq(purchases.userId, userId)).orderBy(desc(purchases.createdAt));
  }

  async checkUserPurchase(userId: string, productId: string): Promise<boolean> {
    const result = await this.db
      .select()
      .from(purchases)
      .where(and(eq(purchases.userId, userId), eq(purchases.productId, productId)))
      .limit(1);
    return result.length > 0;
  }

  async getPurchaseStats(): Promise<{ totalSales: number; totalRevenue: string }> {
    // This would need a more complex query in real implementation
    const allPurchases = await this.db.select().from(purchases);
    const totalSales = allPurchases.length;
    const totalRevenue = allPurchases
      .reduce((sum, purchase) => sum + parseFloat(purchase.amount), 0)
      .toFixed(2);
    return { totalSales, totalRevenue };
  }

  // Product Assets
  async getProductAssets(productId: string): Promise<ProductAsset[]> {
    return await this.db
      .select()
      .from(productAssets)
      .where(eq(productAssets.productId, productId))
      .orderBy(productAssets.order);
  }

  async createProductAsset(asset: InsertProductAsset): Promise<ProductAsset> {
    const result = await this.db.insert(productAssets).values(asset).returning();
    return result[0];
  }

  async deleteProductAsset(id: string): Promise<void> {
    await this.db.delete(productAssets).where(eq(productAssets.id, id));
  }

  // Reviews
  async getProductReviews(productId: string): Promise<Review[]> {
    return await this.db
      .select()
      .from(reviews)
      .where(eq(reviews.productId, productId))
      .orderBy(desc(reviews.createdAt));
  }

  async createReview(review: InsertReview): Promise<Review> {
    const result = await this.db.insert(reviews).values(review).returning();
    
    // Update product rating and review count
    const productReviews = await this.getProductReviews(review.productId);
    const avgRating = productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length;
    
    await this.db
      .update(products)
      .set({
        rating: avgRating.toFixed(1),
        reviewCount: productReviews.length,
        updatedAt: new Date()
      })
      .where(eq(products.id, review.productId));
    
    return result[0];
  }
}

// Create a hybrid storage that tries DB first, falls back to memory
class HybridStorage implements IStorage {
  private dbStorage: DbStorage | null = null;
  private memStorage: MemStorage;

  constructor() {
    this.memStorage = new MemStorage();
    
    try {
      this.dbStorage = new DbStorage();
    } catch (error) {
      console.log("Database connection failed, using memory storage:", error);
      this.dbStorage = null;
    }
  }

  private getStorage(): IStorage {
    return this.dbStorage || this.memStorage;
  }

  // Delegate all methods to the active storage
  async getUser(id: string): Promise<User | undefined> {
    return this.getStorage().getUser(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return this.getStorage().getUserByEmail(email);
  }

  async createUser(user: InsertUser): Promise<User> {
    return this.getStorage().createUser(user);
  }

  async updateUserStripeCustomerId(id: string, stripeCustomerId: string): Promise<User> {
    return this.getStorage().updateUserStripeCustomerId(id, stripeCustomerId);
  }

  async getProducts(): Promise<Product[]> {
    return this.getStorage().getProducts();
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.getStorage().getProduct(id);
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    return this.getStorage().getProductBySlug(slug);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    return this.getStorage().createProduct(product);
  }

  async updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product> {
    return this.getStorage().updateProduct(id, product);
  }

  async deleteProduct(id: string): Promise<void> {
    return this.getStorage().deleteProduct(id);
  }

  async searchProducts(query: string): Promise<Product[]> {
    return this.getStorage().searchProducts(query);
  }

  async createPurchase(purchase: InsertPurchase): Promise<Purchase> {
    return this.getStorage().createPurchase(purchase);
  }

  async getUserPurchases(userId: string): Promise<Purchase[]> {
    return this.getStorage().getUserPurchases(userId);
  }

  async checkUserPurchase(userId: string, productId: string): Promise<boolean> {
    return this.getStorage().checkUserPurchase(userId, productId);
  }

  async getPurchaseStats(): Promise<{ totalSales: number; totalRevenue: string }> {
    return this.getStorage().getPurchaseStats();
  }

  async getProductAssets(productId: string): Promise<ProductAsset[]> {
    return this.getStorage().getProductAssets(productId);
  }

  async createProductAsset(asset: InsertProductAsset): Promise<ProductAsset> {
    return this.getStorage().createProductAsset(asset);
  }

  async deleteProductAsset(id: string): Promise<void> {
    return this.getStorage().deleteProductAsset(id);
  }

  async getProductReviews(productId: string): Promise<Review[]> {
    return this.getStorage().getProductReviews(productId);
  }

  async createReview(review: InsertReview): Promise<Review> {
    return this.getStorage().createReview(review);
  }
}

export const storage = new HybridStorage();

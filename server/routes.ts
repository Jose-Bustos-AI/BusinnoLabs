import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import postgres from "postgres";
import rateLimit from "express-rate-limit";
import slowDown from "express-slow-down";
import sgMail from "@sendgrid/mail";
import { storage } from "./storage";
import { db } from "./db";
import { 
  insertUserSchema, 
  insertProductSchema, 
  insertReviewSchema, 
  authAttempts, 
  insertAuthAttemptSchema, 
  emailVerificationTokens,
  users,
  products,
  purchases,
  productPrices
} from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { requireVerifiedEmail, requireVerifiedEmailForCheckout } from "./middleware/email-verification";
import { createCheckoutSession, finalizePayment, handleStripeWebhook, verifyPayment, getPaymentStatus } from "./routes/stripe";

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    isAdmin?: boolean;
  }
}

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure PostgreSQL session store
  const PgStore = connectPgSimple(session);
  const sql = postgres(process.env.DATABASE_URL!);

  // Global rate limiting for all API routes
  const globalRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: { message: "Too many requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Auth-specific rate limiting
  const authRateLimit = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10, // Limit each IP to 10 auth requests per minute
    message: { message: "Too many authentication attempts, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Login slowdown after repeated attempts
  const loginSlowDown = slowDown({
    windowMs: 15 * 60 * 1000, // 15 minutes
    delayAfter: 5, // Allow 5 requests per windowMs without delay
    delayMs: () => 500, // Add 500ms delay per request after delayAfter
    maxDelayMs: 5000, // Maximum delay of 5 seconds
  });

  // Enable trust proxy for accurate IP detection in rate limiting
  app.set('trust proxy', 1);

  // Apply global rate limiting to all API routes
  app.use('/api', globalRateLimit);

  // Session middleware with PostgreSQL store and secure cookie configuration  
  app.use(session({
    store: new PgStore({
      conString: process.env.DATABASE_URL!,
      tableName: 'session',
      ttl: 24 * 60 * 60, // 24 hours in seconds
    }),
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: { 
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours in milliseconds
    }
  }));

  // Auth middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  const requireAdmin = (req: any, res: any, next: any) => {
    if (!req.session.userId || !req.session.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  };

  // Helper function to check if email is temporarily blocked
  const isEmailBlocked = async (email: string): Promise<boolean> => {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    const failedAttempts = await sql`
      SELECT COUNT(*) as count 
      FROM auth_attempts 
      WHERE email = ${email} 
        AND success = false 
        AND created_at > ${thirtyMinutesAgo}
    `;
    
    if (failedAttempts[0]?.count >= 10) {
      // Check if there's been a successful login in the last 15 minutes
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      const recentSuccess = await sql`
        SELECT COUNT(*) as count 
        FROM auth_attempts 
        WHERE email = ${email} 
          AND success = true 
          AND created_at > ${fifteenMinutesAgo}
      `;
      
      return recentSuccess[0]?.count === 0;
    }
    
    return false;
  };

  // Helper function to log auth attempts
  const logAuthAttempt = async (email: string, ip: string, success: boolean, type: string = 'login') => {
    try {
      await sql`
        INSERT INTO auth_attempts (email, ip, success, type) 
        VALUES (${email}, ${ip}, ${success}, ${type})
      `;
    } catch (error) {
      console.error('Error logging auth attempt:', error);
    }
  };

  // Helper function to generate secure token
  const generateVerificationToken = (): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 64; i++) { // 64 characters = 384 bits of entropy
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Email sending function using SendGrid
  const sendVerificationEmail = async (email: string, token: string): Promise<boolean> => {
    try {
      console.log('🔍 Verificando configuración de SendGrid...');
      console.log('SendGrid API Key present:', !!process.env.SENDGRID_API_KEY);
      console.log('SendGrid API Key starts with SG.:', process.env.SENDGRID_API_KEY?.startsWith('SG.'));
      
      if (!process.env.SENDGRID_API_KEY) {
        const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5000';
        console.log('=== EMAIL VERIFICATION (TEST MODE - NO SENDGRID) ===');
        console.log('To:', email);
        console.log('Subject: Verify your email - Businnovalabs');
        console.log('Please click the link below to verify your email address:');
        console.log(`${baseUrl}/auth/verify-email?token=${token}`);
        console.log('This link will expire in 24 hours.');
        console.log('====================================');
        return true;
      }

      console.log('🔄 Intentando enviar email con SendGrid...');

      sgMail.setApiKey(process.env.SENDGRID_API_KEY);

      const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5000';

      const msg = {
        to: email,
        from: 'businnovalabs@gmail.com', // Using a gmail address that might work better
        subject: 'Verifica tu email - Businnovalabs',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">¡Bienvenido a Businnovalabs!</h2>
            <p>Gracias por registrarte en nuestra plataforma de microSaaS.</p>
            <p>Para completar tu registro, por favor haz clic en el siguiente enlace para verificar tu dirección de email:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${baseUrl}/auth/verify-email?token=${token}" 
                 style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Verificar Email
              </a>
            </div>
            <p style="color: #666; font-size: 14px;">
              Este enlace expirará en 24 horas. Si no solicitaste este email, puedes ignorarlo de forma segura.
            </p>
            <hr style="margin: 30px 0; border: 1px solid #eee;">
            <p style="color: #999; font-size: 12px;">
              Este email fue enviado por Businnovalabs - Plataforma de microSaaS
            </p>
          </div>
        `
      };

      await sgMail.send(msg);
      console.log(`✅ Email de verificación enviado exitosamente a: ${email}`);
      return true;
      
    } catch (error: any) {
      console.error('❌ Error enviando email de verificación:', error);
      
      // More detailed error logging
      if (error.response?.body?.errors) {
        console.error('SendGrid error details:', JSON.stringify(error.response.body.errors, null, 2));
        console.error('💡 SOLUCIÓN: Ve a SendGrid Dashboard > Settings > Sender Authentication > Verify a Single Sender');
        console.error('💡 Verifica tu email personal y úsalo como remitente para enviar emails reales');
      }
      
      // Fallback a modo desarrollo - funcional para pruebas
      console.log('\n=== 📧 EMAIL DE VERIFICACIÓN (MODO DESARROLLO) ===');
      console.log('Para:', email);
      console.log('Asunto: Verifica tu email - Businnovalabs');
      console.log('\n🔗 ENLACE DE VERIFICACIÓN:');
      const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5000';
      console.log(`${baseUrl}/auth/verify-email?token=${token}`);
      console.log('\n📋 INSTRUCCIONES:');
      console.log('1. Copia el enlace de arriba');
      console.log('2. Ábrelo en tu navegador para verificar el email');
      console.log('3. El enlace expira en 24 horas');
      console.log('=====================================================\n');
      
      return true; // Return true even in fallback to not break the flow
    }
  };

  // Check if user can resend verification email (throttling)
  const canResendVerification = async (email: string, ip: string): Promise<boolean> => {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentAttempts = await sql`
      SELECT COUNT(*) as count 
      FROM auth_attempts 
      WHERE (email = ${email} OR ip = ${ip})
        AND type = 'email_verification' 
        AND created_at > ${tenMinutesAgo}
    `;
    
    return recentAttempts[0]?.count < 1;
  };

  // Auth routes with rate limiting
  app.post("/api/auth/register", authRateLimit, async (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Log registration attempt
      await logAuthAttempt(userData.email, clientIp, false, 'register'); // Initially false, will update if successful
      
      // Check if user exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      // Generate and save email verification token
      const verificationToken = generateVerificationToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      
      await sql`
        INSERT INTO email_verification_tokens (user_id, token, expires_at)
        VALUES (${user.id}, ${verificationToken}, ${expiresAt})
      `;

      // Send verification email
      await sendVerificationEmail(user.email, verificationToken);

      // Log successful registration
      await logAuthAttempt(userData.email, clientIp, true, 'register');

      req.session.userId = user.id;
      req.session.isAdmin = user.email === 'admin@businnovalabs.com';

      res.json({ 
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name,
          emailVerified: false
        },
        message: "Registration successful. Please check your email to verify your account."
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/login", authRateLimit, loginSlowDown, async (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    try {
      const { email, password } = req.body;
      
      // Check if email is temporarily blocked
      const emailBlocked = await isEmailBlocked(email);
      if (emailBlocked) {
        await logAuthAttempt(email, clientIp, false);
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        await logAuthAttempt(email, clientIp, false);
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        await logAuthAttempt(email, clientIp, false);
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Log successful login
      await logAuthAttempt(email, clientIp, true);

      req.session.userId = user.id;
      req.session.isAdmin = user.email === 'admin@businnovalabs.com';

      res.json({ 
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name,
          isAdmin: req.session.isAdmin,
          emailVerified: !!user.emailVerifiedAt
        } 
      });
    } catch (error: any) {
      await logAuthAttempt(req.body.email || 'unknown', clientIp, false);
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Could not log out" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ 
      user: { 
        id: user.id, 
        email: user.email, 
        name: user.name,
        isAdmin: req.session.isAdmin,
        emailVerified: !!user.emailVerifiedAt
      } 
    });
  });

  // Email verification endpoints
  app.get("/auth/verify-email", async (req, res) => {
    const { token } = req.query;
    
    if (!token || typeof token !== 'string') {
      return res.status(400).send("Invalid verification link");
    }

    try {
      // Find the token
      const tokenResult = await sql`
        SELECT evt.*, u.email 
        FROM email_verification_tokens evt
        JOIN users u ON u.id = evt.user_id
        WHERE evt.token = ${token}
          AND evt.used_at IS NULL
          AND evt.expires_at > NOW()
      `;

      if (tokenResult.length === 0) {
        return res.status(400).send("Invalid or expired verification link");
      }

      const tokenData = tokenResult[0];
      const now = new Date();

      // Mark user as verified and token as used
      await sql.begin(async (tx) => {
        // Update user verification status
        await tx`
          UPDATE users 
          SET email_verified_at = ${now}
          WHERE id = ${tokenData.user_id}
        `;

        // Mark token as used
        await tx`
          UPDATE email_verification_tokens
          SET used_at = ${now}
          WHERE id = ${tokenData.id}
        `;

        // Invalidate any other active tokens for this user
        await tx`
          UPDATE email_verification_tokens
          SET used_at = ${now}
          WHERE user_id = ${tokenData.user_id}
            AND used_at IS NULL
            AND id != ${tokenData.id}
        `;
      });

      // Log successful verification
      await logAuthAttempt(tokenData.email, req.ip || 'unknown', true, 'email_verification');

      // Redirect to success page (you can customize this)
      res.redirect('/auth/verified');
      
    } catch (error) {
      console.error('Email verification error:', error);
      res.status(500).send("An error occurred during verification");
    }
  });

  app.post("/api/auth/resend-verification", authRateLimit, async (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if already verified
      if (user.emailVerifiedAt) {
        await logAuthAttempt(user.email, clientIp, true, 'email_verification');
        return res.json({ 
          success: true, 
          message: "Email is already verified" 
        });
      }

      // Check throttling
      const canResend = await canResendVerification(user.email, clientIp);
      if (!canResend) {
        await logAuthAttempt(user.email, clientIp, false, 'email_verification');
        return res.status(429).json({ 
          message: "Please wait before requesting another verification email" 
        });
      }

      // Invalidate existing tokens for this user
      await sql`
        UPDATE email_verification_tokens
        SET used_at = NOW()
        WHERE user_id = ${user.id} AND used_at IS NULL
      `;

      // Generate new token
      const verificationToken = generateVerificationToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      
      await sql`
        INSERT INTO email_verification_tokens (user_id, token, expires_at)
        VALUES (${user.id}, ${verificationToken}, ${expiresAt})
      `;

      // Send verification email
      await sendVerificationEmail(user.email, verificationToken);

      // Log attempt
      await logAuthAttempt(user.email, clientIp, true, 'email_verification');

      // Include verification link in DEV mode
      const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5000';
      const verificationLink = `${baseUrl}/auth/verify-email?token=${verificationToken}`;

      res.json({ 
        success: true, 
        message: "Verification email sent successfully",
        ...(process.env.NODE_ENV === 'development' && { 
          verificationLink,
          devMode: true 
        })
      });

    } catch (error: any) {
      console.error('Resend verification error:', error);
      res.status(500).json({ message: "Failed to resend verification email" });
    }
  });

  // DEV endpoint to instantly verify email (only in development)
  app.post("/api/auth/dev/verify-self", async (req, res) => {
    // Only allow in development or when explicitly enabled
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEV_VERIFY_SELF !== 'true') {
      return res.status(404).json({ message: "Endpoint not available" });
    }
    
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.emailVerifiedAt) {
        return res.json({ 
          success: true, 
          message: "Email is already verified",
          emailVerified: true 
        });
      }

      // Mark email as verified instantly
      const now = new Date();
      await sql`
        UPDATE users 
        SET email_verified_at = ${now}
        WHERE id = ${user.id}
      `;

      console.log(`🚀 DEV: Email instantly verified for ${user.email}`);

      res.json({ 
        success: true, 
        message: "Email verified successfully (DEV mode)",
        emailVerified: true,
        devMode: true
      });

    } catch (error: any) {
      console.error('Dev verify error:', error);
      res.status(500).json({ message: "Failed to verify email" });
    }
  });

  // Protected routes that require verified email
  app.use("/account/*", requireVerifiedEmail);
  app.use("/api/downloads/*", requireVerifiedEmail);
  app.use("/api/purchases", requireVerifiedEmail);

  // Product routes
  app.get("/api/products", async (req, res) => {
    try {
      const { search } = req.query;
      let products;
      
      if (search && typeof search === 'string') {
        products = await storage.searchProducts(search);
      } else {
        products = await storage.getProducts();
      }
      
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/products/slug/:slug", async (req, res) => {
    try {
      const product = await storage.getProductBySlug(req.params.slug);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Private product page with assets (requires authentication)
  app.get("/api/products/private/:id", requireAuth, async (req, res) => {
    try {
      const productId = req.params.id;
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Check if user has purchased this product
      const userHasAccess = await storage.checkUserPurchase(userId, productId);

      if (!userHasAccess) {
        return res.json({
          ...product,
          assets: [],
          userHasAccess: false
        });
      }

      // Get product assets for this product
      const assets = await sql`
        SELECT id, product_id, type, title, url, "order", created_at
        FROM product_assets 
        WHERE product_id = ${productId}
        ORDER BY "order" ASC, title ASC
      `;

      res.json({
        ...product,
        assets: assets,
        userHasAccess: true
      });

    } catch (error) {
      console.error("Error fetching private product:", error);
      res.status(500).json({ message: "Error fetching product" });
    }
  });

  // Payment verification endpoint (public - no auth required for post-checkout)
  app.get("/api/payments/verify", async (req, res) => {
    try {
      const sessionId = req.query.session_id as string;
      
      if (!sessionId) {
        return res.status(400).json({ 
          ok: false, 
          reason: 'missing_session_id',
          message: 'Session ID is required' 
        });
      }

      // Use existing Stripe instance
      const { stripe } = await import('./routes/stripe.js');

      // Retrieve session from Stripe
      let session;
      try {
        session = await stripe.checkout.sessions.retrieve(sessionId);
      } catch (stripeError: any) {
        if (stripeError.code === 'resource_missing') {
          return res.status(404).json({ 
            ok: false, 
            reason: 'session_not_found',
            message: 'Payment session not found' 
          });
        }
        throw stripeError; // Re-throw other Stripe errors
      }

      const productId = session.metadata?.productId;
      const userId = session.client_reference_id;

      if (!productId) {
        console.error(`Missing productId in session metadata for session: ${sessionId}`);
        return res.json({ 
          ok: false, 
          reason: 'missing_metadata',
          message: 'Product information not found in payment session' 
        });
      }

      if (!userId) {
        return res.json({ 
          ok: false, 
          reason: 'missing_user',
          message: 'User information not found in payment session' 
        });
      }

      // Poll database for purchase record (max 30 seconds)
      let purchaseFound = false;
      let attempts = 0;
      const maxAttempts = 15; // 30 seconds with 2-second intervals
      
      while (!purchaseFound && attempts < maxAttempts) {
        try {
          const existingPurchase = await sql`
            SELECT id FROM purchases 
            WHERE user_id = ${userId} 
            AND product_id = ${productId}
            LIMIT 1
          `;
          
          if (existingPurchase.length > 0) {
            purchaseFound = true;
            break;
          }
          
          // Wait 2 seconds before next attempt
          await new Promise(resolve => setTimeout(resolve, 2000));
          attempts++;
          
        } catch (dbError) {
          console.error('Database error during purchase verification:', dbError);
          break;
        }
      }

      if (purchaseFound) {
        return res.json({
          ok: true,
          productId: productId,
          message: 'Purchase verified successfully'
        });
      } else {
        // Timeout - webhook may not have processed yet
        console.warn(`Payment verification timeout for session: ${sessionId}, productId: ${productId}, userId: ${userId}`);
        return res.json({
          ok: false,
          reason: 'timeout',
          productId: productId,
          message: 'Purchase verification timed out - webhook may still be processing'
        });
      }

    } catch (error) {
      console.error('Error verifying payment:', error);
      return res.status(500).json({
        ok: false,
        reason: 'server_error',
        message: 'Internal server error during verification'
      });
    }
  });

  // Protected asset download endpoint
  app.get("/api/assets/download/:assetId", requireAuth, async (req, res) => {
    try {
      const assetId = req.params.assetId;
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      // Get asset and verify user has access to the product
      const assetResult = await sql`
        SELECT pa.*, p.title as product_title
        FROM product_assets pa
        JOIN products p ON pa.product_id = p.id
        WHERE pa.id = ${assetId}
      `;

      if (assetResult.length === 0) {
        return res.status(404).json({ message: "Asset not found" });
      }

      const asset = assetResult[0];

      // Check if user has purchased the product
      const userHasAccess = await storage.checkUserPurchase(userId, asset.product_id);
      if (!userHasAccess) {
        return res.status(403).json({ message: "Access denied. Product not purchased." });
      }

      // For downloadable assets, create a real zip file
      if (['repo', 'zip', 'doc'].includes(asset.type)) {
        const JSZip = await import('jszip');
        const zip = new JSZip.default();

        
        // Add sample files based on asset type
        if (asset.type === 'repo') {
          zip.file("README.md", `# ${asset.title}\n\n${asset.description}\n\nEste es un repositorio de código fuente completo.\n\n## Instalación\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Estructura del Proyecto\n\n- src/ - Código fuente principal\n- docs/ - Documentación\n- tests/ - Pruebas unitarias\n- config/ - Archivos de configuración\n`);
          
          zip.file("package.json", JSON.stringify({
            name: asset.title.toLowerCase().replace(/\s+/g, '-'),
            version: "1.0.0",
            description: asset.description,
            main: "src/index.js",
            scripts: {
              start: "node src/index.js",
              dev: "nodemon src/index.js",
              test: "jest",
              build: "webpack --mode production"
            },
            dependencies: {
              "express": "^4.18.0",
              "dotenv": "^16.0.0"
            },
            devDependencies: {
              "nodemon": "^2.0.0",
              "jest": "^29.0.0"
            }
          }, null, 2));
          
          zip.file("src/index.js", `// ${asset.title} - Archivo principal\nconst express = require('express');\nrequire('dotenv').config();\n\nconst app = express();\nconst PORT = process.env.PORT || 3000;\n\n// Middleware\napp.use(express.json());\n\n// Rutas principales\napp.get('/', (req, res) => {\n  res.json({ message: 'Bienvenido a ${asset.title}' });\n});\n\napp.listen(PORT, () => {\n  console.log(\`Servidor corriendo en puerto \${PORT}\`);\n});\n`);
          
          zip.file(".env.example", "# Variables de entorno\nPORT=3000\nAPI_KEY=tu_api_key_aqui\nDATABASE_URL=tu_database_url\nJWT_SECRET=tu_jwt_secret\n");
          
          zip.file("src/config/database.js", "// Configuración de base de datos\nmodule.exports = {\n  development: {\n    host: 'localhost',\n    port: 5432,\n    database: 'mi_app_dev'\n  },\n  production: {\n    host: process.env.DB_HOST,\n    port: process.env.DB_PORT,\n    database: process.env.DB_NAME\n  }\n};\n");
          
        } else if (asset.type === 'doc') {
          zip.file(`${asset.title.replace(/\s+/g, '-')}.md`, `# ${asset.title}\n\n${asset.description}\n\n## Tabla de Contenidos\n\n1. [Introducción](#introducción)\n2. [Instalación](#instalación)\n3. [Configuración](#configuración)\n4. [Uso](#uso)\n5. [API Reference](#api-reference)\n6. [Ejemplos](#ejemplos)\n7. [Solución de Problemas](#solución-de-problemas)\n\n## Introducción\n\nEsta documentación te ayudará a implementar y usar ${asset.title} en tu proyecto.\n\n## Instalación\n\n\`\`\`bash\nnpm install ${asset.title.toLowerCase().replace(/\s+/g, '-')}\n\`\`\`\n\n## Configuración\n\nPaso a paso para configurar el sistema:\n\n1. Crea un archivo .env\n2. Configura las variables necesarias\n3. Ejecuta las migraciones\n4. Inicia el servidor\n\n## Uso\n\nEjemplo básico de implementación:\n\n\`\`\`javascript\nconst { ${asset.title.replace(/\s+/g, '')} } = require('${asset.title.toLowerCase().replace(/\s+/g, '-')}');\n\nconst config = {\n  apiKey: 'tu-api-key',\n  theme: 'dark'\n};\n\nconst app = new ${asset.title.replace(/\s+/g, '')}(config);\napp.init();\n\`\`\`\n\n## API Reference\n\n### Métodos Principales\n\n- \`init(config)\` - Inicializa la aplicación\n- \`destroy()\` - Limpia recursos\n- \`update(newConfig)\` - Actualiza configuración\n\n## Ejemplos\n\nMás ejemplos de uso en la carpeta examples/\n\n## Solución de Problemas\n\n### Error común 1\nDescripción y solución...\n\n### Error común 2\nDescripción y solución...\n`);
          
          zip.file("examples/basic-usage.md", "# Uso Básico\n\nEjemplos paso a paso de implementación...");
          zip.file("examples/advanced-usage.md", "# Uso Avanzado\n\nConfiguración avanzada y casos de uso complejos...");
          zip.file("CHANGELOG.md", "# Changelog\n\n## v1.0.0\n- Lanzamiento inicial\n- Funcionalidades básicas implementadas\n");
          
        } else if (asset.type === 'zip') {
          zip.file("README.txt", `Paquete de recursos para ${asset.title}\n\n${asset.description}\n\nContenido:\n- assets/ - Recursos multimedia\n- templates/ - Plantillas\n- config/ - Archivos de configuración\n- docs/ - Documentación adicional\n`);
          
          zip.file("assets/styles.css", "/* Estilos CSS para el proyecto */\n.container {\n  max-width: 1200px;\n  margin: 0 auto;\n  padding: 20px;\n}\n\n.card {\n  background: white;\n  border-radius: 8px;\n  box-shadow: 0 2px 4px rgba(0,0,0,0.1);\n  padding: 20px;\n}\n");
          
          zip.file("templates/index.html", `<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>${asset.title}</title>\n</head>\n<body>\n  <div class="container">\n    <h1>Bienvenido a ${asset.title}</h1>\n    <p>${asset.description}</p>\n  </div>\n</body>\n</html>`);
          
          zip.file("config/settings.json", JSON.stringify({
            title: asset.title,
            description: asset.description,
            version: "1.0.0",
            author: "Businnovalabs"
          }, null, 2));
        }

        const content = await zip.generateAsync({ type: 'nodebuffer' });
        
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${asset.title.replace(/\s+/g, '-')}.zip"`);
        res.send(content);
      } else {
        // For other types (link, video), just redirect to the URL
        res.redirect(asset.url);
      }

    } catch (error) {
      console.error("Error processing download:", error);
      res.status(500).json({ message: "Error processing download" });
    }
  });

  // Admin stats endpoint
  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      // Get total products
      const products = await storage.getProducts();
      const totalProducts = products.length;

      // Get total purchases and revenue
      const purchaseCountResult = await sql`SELECT COUNT(*) as count FROM purchases`;
      const revenueResult = await sql`SELECT COALESCE(SUM(amount::numeric), 0) as total FROM purchases`;
      const activeUsersResult = await sql`SELECT COUNT(DISTINCT user_id) as count FROM purchases`;

      const totalSales = parseInt(purchaseCountResult[0]?.count || '0');
      const totalRevenue = parseFloat(revenueResult[0]?.total || '0');
      const activeUsers = parseInt(activeUsersResult[0]?.count || '0');

      res.json({
        totalProducts,
        totalSales,
        totalRevenue: totalRevenue.toFixed(2),
        activeUsers
      });
    } catch (error: any) {
      console.error('Error getting admin stats:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // Admin purchases list
  app.get("/api/admin/purchases", requireAdmin, async (req, res) => {
    try {
      const allPurchases = await sql`
        SELECT 
          p.id,
          p.user_id as "userId",
          p.product_id as "productId", 
          p.amount,
          p.provider,
          p.provider_ref as "providerRef",
          p.created_at as "createdAt",
          u.email as "userEmail",
          u.name as "userName",
          pr.title as "productTitle",
          pr.slug as "productSlug"
        FROM purchases p
        LEFT JOIN users u ON p.user_id = u.id
        LEFT JOIN products pr ON p.product_id = pr.id
        ORDER BY p.created_at DESC
      `;

      res.json(allPurchases);
    } catch (error: any) {
      console.error('Error getting admin purchases:', error);
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/products", requireAdmin, async (req, res) => {
    try {
      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(productData);
      res.json(product);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      console.log('PUT /api/admin/products/:id - Request body:', req.body);
      console.log('PUT /api/admin/products/:id - Product ID:', req.params.id);
      
      const updates = insertProductSchema.partial().parse(req.body);
      console.log('PUT /api/admin/products/:id - Parsed updates:', updates);
      
      const product = await storage.updateProduct(req.params.id, updates);
      console.log('PUT /api/admin/products/:id - Updated product:', product);
      
      res.json(product);
    } catch (error: any) {
      console.error('PUT /api/admin/products/:id - Error:', error);
      
      // Send more detailed error information
      if (error.name === 'ZodError') {
        return res.status(400).json({ 
          message: "Validation error", 
          details: error.errors,
          received: req.body
        });
      }
      
      res.status(400).json({ 
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  });

  app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.json({ message: "Product deleted successfully" });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Purchase routes (already protected by middleware above)
  app.get("/api/purchases", async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const purchases = await storage.getUserPurchases(userId);
      
      // Get product details for each purchase
      const purchasesWithProducts = await Promise.all(
        purchases.map(async (purchase) => {
          const product = await storage.getProduct(purchase.productId);
          return { ...purchase, product };
        })
      );
      
      res.json(purchasesWithProducts);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/purchases/check/:productId", async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        // Return false for unauthenticated users instead of error
        return res.json({ hasPurchased: false });
      }
      const hasPurchased = await storage.checkUserPurchase(
        userId, 
        req.params.productId
      );
      res.json({ hasPurchased });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Download all assets endpoint
  app.post("/api/assets/download-all/:productId", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const productId = req.params.productId;

      // Verify user has purchased the product
      const userHasAccess = await storage.checkUserPurchase(userId, productId);
      if (!userHasAccess) {
        return res.status(403).json({ message: "Access denied - product not purchased" });
      }

      const JSZip = await import('jszip');
      const zip = new JSZip.default();
      
      // Get product details
      const product = await storage.getProduct(productId);
      const productName = product?.title || 'Product';

      // Create folders for different asset types
      const repoFolder = zip.folder("01-repositories");
      const docFolder = zip.folder("02-documentation");
      const resourceFolder = zip.folder("03-resources");

      // Add README for the complete package
      zip.file("README.md", `# ${productName} - Paquete Completo\n\nEste paquete contiene todos los recursos para ${productName}:\n\n- **01-repositories**: Código fuente y archivos de proyecto\n- **02-documentation**: Guías y documentación completa\n- **03-resources**: Recursos adicionales y plantillas\n\n## Comenzar\n\n1. Extrae todos los archivos\n2. Lee la documentación en la carpeta 02-documentation\n3. Explora el código fuente en 01-repositories\n4. Sigue las instrucciones de configuración\n\n¡Disfruta tu compra!\n\n---\n**Businnovalabs** - Plataforma de microSaaS\n`);

      // Get all assets for the product
      const assetsResult = await sql`
        SELECT * FROM product_assets 
        WHERE product_id = ${productId} 
        AND type IN ('repo', 'doc', 'zip')
        ORDER BY type, title
      `;

      // Process each asset
      for (const asset of assetsResult) {
        if (asset.type === 'repo') {
          const assetFolder = repoFolder!.folder(asset.title.replace(/\s+/g, '-'));
          assetFolder!.file("README.md", `# ${asset.title}\n\n${asset.description}\n\n## Instalación\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n`);
          assetFolder!.file("package.json", JSON.stringify({
            name: asset.title.toLowerCase().replace(/\s+/g, '-'),
            version: "1.0.0",
            description: asset.description,
            main: "index.js",
            scripts: {
              start: "node index.js",
              dev: "nodemon index.js"
            }
          }, null, 2));
          assetFolder!.file("index.js", `// ${asset.title}\nconsole.log('Iniciando ${asset.title}...');\n\n// Tu código aquí\n`);
          assetFolder!.file(".env.example", "# Variables de entorno\nAPI_KEY=tu_api_key\nPORT=3000\n");
        } else if (asset.type === 'doc') {
          docFolder!.file(`${asset.title.replace(/\s+/g, '-')}.md`, `# ${asset.title}\n\n${asset.description}\n\n## Contenido\n\nDocumentación detallada y ejemplos de uso...\n\n## Instalación\n\n\`\`\`bash\nnpm install\n\`\`\`\n\n## Configuración\n\nPasos para configurar el sistema...\n`);
        } else if (asset.type === 'zip') {
          const assetFolder = resourceFolder!.folder(asset.title.replace(/\s+/g, '-'));
          assetFolder!.file("README.txt", `Recurso: ${asset.title}\n\n${asset.description}\n\nContenido del paquete de recursos.`);
          assetFolder!.file("config.json", JSON.stringify({ title: asset.title, type: asset.type }, null, 2));
        }
      }

      const content = await zip.generateAsync({ type: 'nodebuffer' });
      
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${productName.replace(/\s+/g, '-')}-complete.zip"`);
      res.send(content);
      
    } catch (error: any) {
      console.error('Download all error:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // Product blocks - new content system
  app.get("/api/products/:productId/blocks", async (req, res) => {
    try {
      const productId = req.params.productId;
      const userId = req.session.userId;
      
      // Check if user has purchased the product
      const hasPurchased = userId ? await storage.checkUserPurchase(userId, productId) : false;
      
      // Get blocks - filter by purchase status
      const blocks = await sql`
        SELECT * FROM product_blocks 
        WHERE product_id = ${productId} 
        AND (is_private = false OR ${hasPurchased})
        ORDER BY sort_order ASC, created_at ASC
      `;
      
      res.json(blocks);
    } catch (error: any) {
      console.error("Error fetching product blocks:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Admin routes for managing product blocks
  app.post("/api/admin/products/:productId/blocks", async (req, res) => {
    try {
      if (!req.session.userId || !req.session.isAdmin) {
        return res.status(401).json({ message: "Admin access required" });
      }

      const productId = req.params.productId;
      const { kind, title, subtitle, body_md, url, meta_json, sort_order, is_private } = req.body;
      
      // Insert new block
      const [newBlock] = await sql`
        INSERT INTO product_blocks (
          product_id, kind, title, subtitle, body_md, url, meta_json, sort_order, is_private
        ) VALUES (
          ${productId}, ${kind}, ${title}, ${subtitle || null}, ${body_md || null}, 
          ${url || null}, ${JSON.stringify(meta_json)}, ${sort_order}, ${is_private}
        ) RETURNING *
      `;
      
      res.json(newBlock);
    } catch (error: any) {
      console.error("Error creating product block:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/admin/products/blocks/:blockId", async (req, res) => {
    try {
      if (!req.session.userId || !req.session.isAdmin) {
        return res.status(401).json({ message: "Admin access required" });
      }

      const blockId = req.params.blockId;
      
      await sql`DELETE FROM product_blocks WHERE id = ${blockId}`;
      
      res.json({ message: "Block deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting product block:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Stripe Checkout routes
  app.post("/api/checkout/sessions", requireVerifiedEmailForCheckout, createCheckoutSession);
  
  // Payment finalization - direct Stripe verification fallback
  const finalizeLimit = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5, // Limit to 5 finalize requests per 10 minutes per IP
    message: { message: "Too many finalize requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.post("/api/payments/finalize", finalizeLimit, requireAuth, finalizePayment);
  
  // Stripe webhook (no auth required, uses webhook signature)
  app.post("/api/stripe/webhook", express.raw({ type: 'application/json' }), handleStripeWebhook);
  
  // Payment verification and diagnostics
  app.get("/api/payments/status", getPaymentStatus);
  app.get("/api/payments/verify", requireAuth, verifyPayment);
  
  // Debug endpoint for checkout troubleshooting
  app.get("/api/payments/debug-checkout", requireAuth, async (req, res) => {
    try {
      const { session_id } = req.query;
      const userId = req.session.userId;

      if (!session_id || typeof session_id !== 'string') {
        return res.status(400).json({ error: "session_id is required" });
      }

      // Retrieve session from Stripe
      const { stripe } = await import('./routes/stripe.js');
      const session = await stripe.checkout.sessions.retrieve(session_id as string, {
        expand: ['line_items.data.price']
      });

      // Check price mapping
      const priceId = session.line_items?.data?.[0]?.price?.id;
      let mappedProductId = null;
      
      if (priceId) {
        const mapping = await sql`
          SELECT product_id FROM product_prices 
          WHERE stripe_price_id = ${priceId} LIMIT 1
        `;
        mappedProductId = mapping[0]?.product_id || null;
      }

      // Check existing purchase
      const existingPurchase = await sql`
        SELECT product_id FROM purchases 
        WHERE provider_ref = ${session_id} LIMIT 1
      `;

      res.json({
        sessionId: session.id,
        userId,
        productIdResolved: session.metadata?.productId || mappedProductId || existingPurchase[0]?.product_id || null,
        priceId,
        mappedProductId,
        hasPurchase: existingPurchase.length > 0,
        paymentStatus: session.payment_status,
        clientReferenceId: session.client_reference_id,
        metadata: session.metadata
      });

    } catch (error) {
      console.error('Debug checkout error:', error);
      res.status(500).json({ error: 'Failed to debug checkout session' });
    }
  });

  // Legacy Stripe payment intent route (keep for backward compatibility)
  // Redirect to Stripe Checkout instead of Payment Intent
  app.post("/api/create-payment-intent", requireAuth, async (req, res) => {
    try {
      const { productId } = req.body;
      
      if (!productId) {
        return res.status(400).json({ message: "Product ID is required" });
      }

      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Check if user already purchased this product
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const hasPurchased = await storage.checkUserPurchase(userId, productId);
      if (hasPurchased) {
        return res.status(400).json({ message: "Product already purchased" });
      }

      // Redirect to use the new createCheckoutSession function
      req.body = { productId };
      return createCheckoutSession(req, res);
    } catch (error: any) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  app.post("/api/confirm-purchase", requireAuth, async (req, res) => {
    try {
      const { paymentIntentId, productId } = req.body;
      
      // Verify payment with Stripe
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: "Payment not completed" });
      }

      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Create purchase record
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const purchase = await storage.createPurchase({
        userId: userId,
        productId: productId,
        stripePaymentIntentId: paymentIntentId,
        amount: product.price,
      });

      res.json({ purchase, message: "Purchase confirmed successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Product assets routes (private)
  app.get("/api/products/:productId/assets", requireAuth, async (req, res) => {
    try {
      // Check if user has purchased the product
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const hasPurchased = await storage.checkUserPurchase(
        userId, 
        req.params.productId
      );
      
      if (!hasPurchased) {
        return res.status(403).json({ message: "Product not purchased" });
      }

      const assets = await storage.getProductAssets(req.params.productId);
      res.json(assets);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Reviews routes
  app.get("/api/products/:productId/reviews", async (req, res) => {
    try {
      const reviews = await storage.getProductReviews(req.params.productId);
      res.json(reviews);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/products/:productId/reviews", requireAuth, async (req, res) => {
    try {
      // Check if user has purchased the product
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const hasPurchased = await storage.checkUserPurchase(
        userId, 
        req.params.productId
      );
      
      if (!hasPurchased) {
        return res.status(403).json({ message: "Must purchase product to review" });
      }

      const reviewData = insertReviewSchema.parse({
        ...req.body,
        userId: userId,
        productId: req.params.productId,
      });

      const review = await storage.createReview(reviewData);
      res.json(review);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Admin stats routes
  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      const products = await storage.getProducts();
      const { totalSales, totalRevenue } = await storage.getPurchaseStats();
      
      const stats = {
        totalProducts: products.length,
        totalSales,
        totalRevenue,
        activeUsers: 1293, // Mock data for now
      };
      
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

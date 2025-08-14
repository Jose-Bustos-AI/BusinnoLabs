import { Request, Response } from "express";
import Stripe from "stripe";
import { storage } from "../storage";
import { db } from "../db";
import { purchases, authAttempts, productPrices } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import config from "../config";

const STRIPE_WEBHOOK_SECRET = config.STRIPE_WEBHOOK_SECRET;

export const stripe = new Stripe(config.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});

// Utility function to build base URL from APP_BASE_URL or request headers
const getBaseUrl = (req: Request): string => {
  // Primary: Use APP_BASE_URL environment variable (remove trailing slash if present)
  if (config.APP_BASE_URL) {
    return config.APP_BASE_URL.replace(/\/$/, '');
  }

  // Fallback: Build dynamically from request headers
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  
  if (host) {
    return `${proto}://${host}`;
  }

  // Error: Cannot determine base URL
  throw new Error('Cannot determine base URL: APP_BASE_URL not set and no host headers available');
};

// Utility function to get key prefix
const getKeyPrefix = (key: string | undefined): 'sk_test' | 'sk_live' | 'pk_test' | 'pk_live' | 'missing' => {
  if (!key) return 'missing';
  if (key.startsWith('sk_test_')) return 'sk_test';
  if (key.startsWith('sk_live_')) return 'sk_live';
  if (key.startsWith('pk_test_')) return 'pk_test';
  if (key.startsWith('pk_live_')) return 'pk_live';
  return 'missing';
};

// Create Checkout Session
export const createCheckoutSession = async (req: Request, res: Response) => {
  try {
    const { productId } = req.body;
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!productId) {
      return res.status(400).json({ message: "Product ID is required" });
    }

    // Check if checkout is enabled
    if (process.env.ENABLE_CHECKOUT === "false") {
      return res.status(503).json({ 
        message: "Checkout is temporarily disabled. Please try again later." 
      });
    }

    // Validate product exists and is active
    const product = await storage.getProduct(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if user already owns this product
    const existingPurchase = await db
      .select()
      .from(purchases)
      .where(and(
        eq(purchases.userId, userId),
        eq(purchases.productId, productId)
      ))
      .limit(1);

    if (existingPurchase.length > 0) {
      return res.status(400).json({ 
        message: "You already own this product",
        redirectTo: `/account/product/${productId}`
      });
    }

    // Convert price to cents (Stripe expects amount in smallest currency unit)
    const priceInCents = Math.round(parseFloat(product.price) * 100);

    // Get base URL for redirections (remove product_id from URL - use metadata instead)
    const baseUrl = getBaseUrl(req);
    const successUrl = `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${baseUrl}/checkout/cancel`;

    // Create Stripe Checkout session
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: product.title,
              description: product.description,
              images: product.imageUrl ? [product.imageUrl] : [],
            },
            unit_amount: priceInCents,
          },
          quantity: 1,
        },
      ],
      client_reference_id: userId,
      metadata: {
        productId: productId,
        userId: userId,
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
      automatic_tax: { enabled: false },
    });

    // Log the URLs for verification (development only)
    if (process.env.NODE_ENV === 'development') {
      console.log(`✅ Stripe checkout URLs:`)
      console.log(`   Success: ${successUrl}`)
      console.log(`   Cancel:  ${cancelUrl}`)
      console.log(`   Base URL source: ${process.env.APP_BASE_URL ? 'APP_BASE_URL' : 'Request headers'}`)
    }

    res.json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    console.error("Error details:", error instanceof Error ? error.message : error);
    res.status(500).json({ message: "No se pudo inicializar el pago. Por favor, inténtalo más tarde." });
  }
};



// Finalize payment - robust productId resolution without loops
export const finalizePayment = async (req: Request, res: Response) => {
  try {
    const { session_id } = req.body;
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ ok: false, reason: "not_authenticated" });
    }

    if (!session_id) {
      return res.status(400).json({ ok: false, reason: "missing_session_id" });
    }

    // Retrieve session from Stripe with expanded line items
    const session = await stripe.checkout.sessions.retrieve(session_id, {
      expand: ['line_items.data.price']
    });

    // Verify payment is completed
    if (session.payment_status !== 'paid' && session.status !== 'complete') {
      console.log(`Finalize: Session ${session_id} not paid. Status: ${session.payment_status}, Session status: ${session.status}`);
      return res.status(400).json({ 
        ok: false, 
        reason: "not_paid",
        message: "Payment not completed yet"
      });
    }

    // Verify user matches (security check)
    if (session.client_reference_id !== userId) {
      console.log(`Finalize: User mismatch. Session user: ${session.client_reference_id}, Request user: ${userId}`);
      return res.status(403).json({ 
        ok: false, 
        reason: "user_mismatch",
        message: "Session does not belong to authenticated user"
      });
    }

    // ROBUST PRODUCT ID RESOLUTION (priority order)
    let productId: string | null = null;

    // 1. Try metadata first (preferred)
    if (session.metadata?.productId) {
      productId = session.metadata.productId;
      console.log(`📝 Product ID from metadata: ${productId}`);
    }
    
    // 2. Try price mapping fallback
    if (!productId && session.line_items?.data?.[0]?.price?.id) {
      const stripePriceId = session.line_items.data[0].price.id;
      console.log(`💰 Looking up price ID: ${stripePriceId}`);
      
      const priceMapping = await db.select()
        .from(productPrices)
        .where(eq(productPrices.stripePriceId, stripePriceId))
        .limit(1);

      if (priceMapping.length > 0) {
        productId = priceMapping[0].productId;
        console.log(`🔗 Product ID from price mapping: ${productId}`);
      }
    }

    // 3. Final fallback: existing purchase by session
    if (!productId) {
      console.log(`🔍 Searching existing purchase for session: ${session_id}`);
      const existingPurchase = await db.select()
        .from(purchases)
        .where(eq(purchases.providerRef, session_id))
        .limit(1);

      if (existingPurchase.length > 0) {
        productId = existingPurchase[0].productId;
        console.log(`📁 Product ID from existing purchase: ${productId}`);
      }
    }

    // If still no productId, this is an error
    if (!productId) {
      console.error(`❌ Could not resolve productId for session ${session_id}`);
      return res.status(400).json({ 
        ok: false, 
        reason: "missing_product_id",
        message: "Could not determine product from session"
      });
    }

    // Verify product exists
    const product = await storage.getProduct(productId);
    if (!product) {
      return res.status(404).json({ 
        ok: false, 
        reason: "product_not_found",
        message: "Product no longer exists"
      });
    }

    // Upsert purchase record (idempotent)
    await db.insert(purchases).values({
      userId: userId,
      productId: productId,
      provider: 'stripe',
      providerRef: session.id,
      amount: product.price
    }).onConflictDoNothing();

    console.log(`✅ Finalize: Purchase confirmed for user ${userId}, product ${productId}, session ${session_id}`);

    // Log successful finalization
    await db
      .insert(authAttempts)
      .values({
        email: session.customer_details?.email || 'finalize-success',
        ip: req.ip || 'unknown',
        success: true,
        type: 'payment_finalized',
      })
      .catch(err => console.error('Failed to log finalize event:', err));

    return res.json({ 
      ok: true, 
      productId,
      message: "Payment confirmed and access granted"
    });

  } catch (error) {
    console.error('Finalize payment error:', error);
    return res.status(500).json({ 
      ok: false, 
      reason: "server_error",
      message: "Failed to verify payment"
    });
  }
};

// Webhook handler for Stripe events
export const handleStripeWebhook = async (req: Request, res: Response) => {
  let event: Stripe.Event;

  try {
    if (!STRIPE_WEBHOOK_SECRET) {
      console.error('STRIPE_WEBHOOK_SECRET not configured');
      return res.status(500).json({ message: 'Webhook secret not configured' });
    }
    const signature = req.headers['stripe-signature'] as string;
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      STRIPE_WEBHOOK_SECRET
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
      break;
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
};

// Handle successful checkout completion
const handleCheckoutCompleted = async (session: Stripe.Checkout.Session) => {
  try {
    const userId = session.client_reference_id;
    const productId = session.metadata?.productId;

    if (!userId || !productId) {
      console.error('Missing userId or productId in session metadata');
      return;
    }

    // Get product details for amount
    const product = await storage.getProduct(productId);
    if (!product) {
      console.error(`Product not found: ${productId}`);
      return;
    }

    // Create purchase record with upsert behavior (idempotent)
    try {
      await db
        .insert(purchases)
        .values({
          userId: userId,
          productId: productId,
          provider: "stripe",
          providerRef: session.id,
          amount: product.price,
        })
        .onConflictDoNothing(); // Handles the unique constraint gracefully

      console.log(`Purchase recorded successfully: User ${userId}, Product ${productId}, Session ${session.id}`);

      // Log successful payment event
      await db
        .insert(authAttempts)
        .values({
          email: session.customer_details?.email || 'unknown',
          ip: 'webhook',
          success: true,
          type: 'payment_success',
        })
        .catch(err => console.error('Failed to log payment event:', err));

    } catch (error: any) {
      // If it's a unique constraint violation, that's okay (idempotent)
      if (error.code === '23505') { // PostgreSQL unique violation code
        console.log(`Purchase already exists: User ${userId}, Product ${productId}`);
      } else {
        console.error('Error creating purchase record:', error);
        throw error;
      }
    }

  } catch (error) {
    console.error('Error handling checkout completion:', error);
    // Don't throw here - we don't want to cause webhook retries for business logic errors
  }
};

// Verify payment completion for frontend
export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const { session_id } = req.query;
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!session_id || typeof session_id !== 'string') {
      return res.status(400).json({ message: "Session ID is required" });
    }

    // Check if purchase exists with this session ID
    const purchase = await db
      .select({
        id: purchases.id,
        productId: purchases.productId,
        createdAt: purchases.createdAt,
      })
      .from(purchases)
      .where(and(
        eq(purchases.userId, userId),
        eq(purchases.providerRef, session_id)
      ))
      .limit(1);

    if (purchase.length === 0) {
      return res.json({ 
        processed: false,
        message: "Purchase record not found, webhook may still be processing" 
      });
    }

    const purchaseRecord = purchase[0];
    
    // Get product details
    const product = await storage.getProduct(purchaseRecord.productId);
    
    res.json({
      processed: true,
      purchase: purchaseRecord,
      product: {
        title: product?.title || '',
        shortDescription: product?.shortDescription || '',
        price: product?.price || '0'
      },
      redirectTo: `/account/product/${purchaseRecord.productId}`
    });

  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ message: "Failed to verify payment" });
  }
};

// Payment status diagnostic endpoint
export const getPaymentStatus = async (req: Request, res: Response) => {
  try {
    const nodeEnv = process.env.NODE_ENV || 'development';
    const backendKey = process.env.STRIPE_SECRET_KEY;
    const frontendKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    
    const backendKeyPrefix = getKeyPrefix(backendKey);
    const frontendKeyPrefix = getKeyPrefix(frontendKey);
    const webhookConfigured = !!process.env.STRIPE_WEBHOOK_SECRET;
    
    // Determine overall mode - if ANY key is live, then mode is 'live'
    let stripeMode: 'test' | 'live' = 'test';
    if (backendKeyPrefix === 'sk_live' || frontendKeyPrefix === 'pk_live') {
      stripeMode = 'live';
    }
    
    const status = {
      nodeEnv,
      backendKeyPrefix,
      frontendKeyPrefix,
      webhookConfigured,
      stripeMode,
      timestamp: new Date().toISOString(),
    };
    
    res.json(status);
  } catch (error) {
    console.error('Error getting payment status:', error);
    res.status(500).json({ message: 'Failed to get payment status' });
  }
};
import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { sql } from "drizzle-orm";

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    isAdmin?: boolean;
  }
}

interface AuthenticatedRequest extends Request {
  user?: any;
}

// Log email verification requirement events
const logEmailVerificationRequired = async (email: string, ip: string, route: string) => {
  try {
    await db.execute(sql`
      INSERT INTO auth_attempts (email, ip, success, type) 
      VALUES (${email}, ${ip}, ${false}, ${'email_verification_required'})
    `);
    console.log(`Email verification required for ${email} accessing ${route} from ${ip}`);
  } catch (error) {
    console.error('Error logging email verification requirement:', error);
  }
};

// Middleware to require verified email for protected routes
export const requireVerifiedEmail = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  // Skip all email verification in development
  if (process.env.NODE_ENV === 'development') {
    return next();
  }
  
  const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
  
  // Check if user is authenticated
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  try {
    // Get user with email verification status
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if email is verified
    if (!user.emailVerifiedAt) {
      // Log the verification requirement
      await logEmailVerificationRequired(user.email, clientIp, req.originalUrl);
      
      // For API routes, return JSON error
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(403).json({ 
          code: 'EMAIL_NOT_VERIFIED',
          message: 'Email verification required to access this resource'
        });
      }
      
      // For page routes, redirect to verification required page
      const nextUrl = encodeURIComponent(req.originalUrl);
      return res.redirect(`/auth/verify-required?next=${nextUrl}`);
    }

    // Email is verified, allow access
    req.user = user;
    next();
  } catch (error) {
    console.error('Email verification middleware error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Middleware specifically for checkout protection
export const requireVerifiedEmailForCheckout = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  // Skip all email verification in development
  if (process.env.NODE_ENV === 'development') {
    return next();
  }
  
  const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
  
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  try {
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.emailVerifiedAt) {
      await logEmailVerificationRequired(user.email, clientIp, 'checkout_attempt');
      
      return res.status(403).json({ 
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before making a purchase',
        action: 'verify_email'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Checkout email verification error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};
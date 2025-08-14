import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Environment validation schema
const envSchema = z.object({
  // App Configuration
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_BASE_URL: z.string().url(),
  PORT: z.string().transform(Number).default('5000'),

  // Database - Support both single URL and component format
  DATABASE_URL: z.string().url().optional(),
  PGHOST: z.string().optional(),
  PGPORT: z.string().transform(Number).optional(),
  PGUSER: z.string().optional(),
  PGPASSWORD: z.string().optional(),
  PGDATABASE: z.string().optional(),

  // Stripe
  STRIPE_SECRET_KEY: z.string().startsWith('sk_'),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_'),
  VITE_STRIPE_PUBLIC_KEY: z.string().startsWith('pk_'),

  // Email (optional)
  SENDGRID_API_KEY: z.string().startsWith('SG.').optional(),

  // Security
  SESSION_SECRET: z.string().min(32),

  // Auth flags (development)
  ENABLE_EMAIL_VERIFICATION: z.string().transform(val => val === 'true').default('false'),
  ALLOW_DEV_VERIFY_SELF: z.string().transform(val => val === 'true').default('true'),

  // Admin defaults (development)
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().optional(),
});

// Validate environment variables
function validateEnv() {
  try {
    const env = envSchema.parse(process.env);
    
    // Construct DATABASE_URL if not provided
    if (!env.DATABASE_URL) {
      if (!env.PGHOST || !env.PGPORT || !env.PGUSER || !env.PGPASSWORD || !env.PGDATABASE) {
        throw new Error('Either DATABASE_URL or all PG* components (PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE) must be provided');
      }
      env.DATABASE_URL = `postgres://${env.PGUSER}:${env.PGPASSWORD}@${env.PGHOST}:${env.PGPORT}/${env.PGDATABASE}`;
    }

    // Production-specific validations
    if (env.NODE_ENV === 'production') {
      const requiredInProd = [
        'APP_BASE_URL',
        'DATABASE_URL',
        'STRIPE_SECRET_KEY', 
        'STRIPE_WEBHOOK_SECRET',
        'SESSION_SECRET'
      ];

      const missing = requiredInProd.filter(key => !process.env[key]);
      if (missing.length > 0) {
        throw new Error(`Missing required environment variables in production: ${missing.join(', ')}`);
      }

      // Prevent live keys in development
      if (env.STRIPE_SECRET_KEY.startsWith('sk_live_') || env.VITE_STRIPE_PUBLIC_KEY.startsWith('pk_live_')) {
        console.warn('⚠️  WARNING: Using Stripe LIVE keys in production environment');
      }
    } else {
      // Development warnings for optional variables
      const optionalVars = [
        'SENDGRID_API_KEY',
        'ADMIN_EMAIL',
        'ADMIN_PASSWORD'
      ];

      const missingOptional = optionalVars.filter(key => !process.env[key]);
      if (missingOptional.length > 0) {
        console.warn(`⚠️  Optional environment variables not set: ${missingOptional.join(', ')}`);
        console.warn('Some features may not work fully. Check .env.example for reference.');
      }

      // Prevent live keys in development
      if (env.STRIPE_SECRET_KEY.startsWith('sk_live_') || env.VITE_STRIPE_PUBLIC_KEY.startsWith('pk_live_')) {
        throw new Error('🚨 ABORT: Live Stripe keys detected in development mode! Use test keys only.');
      }
    }

    return env;
  } catch (error) {
    console.error('❌ Environment validation failed:');
    console.error((error as Error).message);
    console.error('\n💡 Tips:');
    console.error('1. Copy .env.example to .env and fill in real values');
    console.error('2. Run "npm run env:check" to validate configuration');
    console.error('3. Check docs/ENV_VARS.md for detailed documentation');
    process.exit(1);
  }
}

// Export validated config
export const config = validateEnv();

export default config;
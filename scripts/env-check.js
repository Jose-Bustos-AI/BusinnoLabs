#!/usr/bin/env node

/**
 * Environment Variables Validation Script
 * 
 * Validates that all required environment variables are set
 * and provides helpful feedback for missing optional variables.
 */

import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

console.log(`🔍 Checking environment variables (${NODE_ENV} mode)...`);

// Define required and optional variables
const requiredVars = [
  { name: 'NODE_ENV', description: 'Environment mode' },
  { name: 'APP_BASE_URL', description: 'Public base URL for the application' },
  { name: 'STRIPE_SECRET_KEY', description: 'Stripe secret key for payments' },
  { name: 'STRIPE_WEBHOOK_SECRET', description: 'Stripe webhook secret for verification' },
  { name: 'VITE_STRIPE_PUBLIC_KEY', description: 'Stripe public key for frontend' },
  { name: 'SESSION_SECRET', description: 'Secret key for session signing' },
];

// Database can be either single URL or components
const databaseVars = {
  single: 'DATABASE_URL',
  components: ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD', 'PGDATABASE']
};

const optionalVars = [
  { name: 'SENDGRID_API_KEY', description: 'SendGrid API key for email sending' },
  { name: 'ENABLE_EMAIL_VERIFICATION', description: 'Enable/disable email verification' },
  { name: 'ALLOW_DEV_VERIFY_SELF', description: 'Allow self-verification in development' },
  { name: 'ADMIN_EMAIL', description: 'Default admin email' },
  { name: 'ADMIN_PASSWORD', description: 'Default admin password' },
  { name: 'PORT', description: 'Server port' },
];

let hasErrors = false;
let hasWarnings = false;

// Check required variables
console.log('\n✅ Required Variables:');
requiredVars.forEach(({ name, description }) => {
  const value = process.env[name];
  if (!value) {
    console.error(`❌ ${name}: MISSING - ${description}`);
    hasErrors = true;
  } else {
    // Validate specific formats
    if (name === 'STRIPE_SECRET_KEY' && !value.startsWith('sk_')) {
      console.error(`❌ ${name}: Invalid format (should start with 'sk_')`);
      hasErrors = true;
    } else if (name === 'STRIPE_WEBHOOK_SECRET' && !value.startsWith('whsec_')) {
      console.error(`❌ ${name}: Invalid format (should start with 'whsec_')`);
      hasErrors = true;
    } else if (name === 'VITE_STRIPE_PUBLIC_KEY' && !value.startsWith('pk_')) {
      console.error(`❌ ${name}: Invalid format (should start with 'pk_')`);
      hasErrors = true;
    } else if (name === 'SESSION_SECRET' && value.length < 32) {
      console.error(`❌ ${name}: Too short (minimum 32 characters)`);
      hasErrors = true;
    } else {
      console.log(`✅ ${name}: Set`);
    }
  }
});

// Check database configuration
console.log('\n🗄️  Database Configuration:');
const hasDatabaseUrl = !!process.env[databaseVars.single];
const hasAllComponents = databaseVars.components.every(name => !!process.env[name]);

if (hasDatabaseUrl) {
  console.log('✅ DATABASE_URL: Set (using single URL format)');
  if (hasAllComponents) {
    console.log('ℹ️  PG* components also set but will be ignored in favor of DATABASE_URL');
  }
} else if (hasAllComponents) {
  console.log('✅ Database: Using component format (PGHOST, PGPORT, etc.)');
} else {
  console.error('❌ Database: Missing configuration');
  console.error('   Either set DATABASE_URL or all of: PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE');
  hasErrors = true;
}

// Check optional variables
console.log('\n⚠️  Optional Variables:');
optionalVars.forEach(({ name, description }) => {
  const value = process.env[name];
  if (!value) {
    console.warn(`⚠️  ${name}: Not set - ${description}`);
    hasWarnings = true;
  } else {
    console.log(`✅ ${name}: Set`);
  }
});

// Security checks
console.log('\n🔒 Security Checks:');

// Check for live keys in development
if (!isProduction) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const stripePublic = process.env.VITE_STRIPE_PUBLIC_KEY;
  
  if (stripeSecret && stripeSecret.startsWith('sk_live_')) {
    console.error('❌ SECURITY: Live Stripe secret key detected in development!');
    console.error('   Use test keys (sk_test_...) for development');
    hasErrors = true;
  }
  
  if (stripePublic && stripePublic.startsWith('pk_live_')) {
    console.error('❌ SECURITY: Live Stripe public key detected in development!');
    console.error('   Use test keys (pk_test_...) for development');
    hasErrors = true;
  }
  
  if (!hasErrors) {
    console.log('✅ Using test Stripe keys (safe for development)');
  }
} else {
  console.log('ℹ️  Production mode: Stripe key validation skipped');
}

// Check .env file exists
const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.warn('\n⚠️  .env file not found');
  console.warn('   Copy .env.example to .env and configure your values');
  hasWarnings = true;
} else {
  console.log('\n✅ .env file found');
}

// Check .gitignore
const gitignorePath = path.join(process.cwd(), '.gitignore');
if (fs.existsSync(gitignorePath)) {
  const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
  if (!gitignoreContent.includes('.env')) {
    console.error('\n❌ SECURITY: .env not found in .gitignore!');
    console.error('   Add ".env" to .gitignore to prevent committing secrets');
    hasErrors = true;
  } else {
    console.log('\n✅ .env properly ignored in .gitignore');
  }
}

// Summary
console.log('\n📋 Summary:');
if (hasErrors) {
  console.error('❌ Environment check FAILED');
  console.error('   Fix the errors above before starting the application');
  process.exit(1);
} else if (hasWarnings) {
  console.warn('⚠️  Environment check PASSED with warnings');
  console.warn('   Some optional features may not work fully');
  process.exit(0);
} else {
  console.log('✅ Environment check PASSED');
  console.log('   All required variables are properly configured');
  process.exit(0);
}
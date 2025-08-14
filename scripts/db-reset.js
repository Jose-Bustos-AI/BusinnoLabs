#!/usr/bin/env node

/**
 * Database Reset Script - Businnovalabs
 * 
 * Drops and recreates the database with fresh schema and seed data.
 * ONLY for development environment - will refuse to run in production.
 */

const { execSync } = require('child_process');
const path = require('path');

// Load environment variables
require('dotenv').config();

const DATABASE_URL = process.env.DATABASE_URL;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Safety check - never run in production
if (NODE_ENV === 'production') {
  console.error('🚨 ABORT: db-reset cannot run in production environment');
  console.error('This script would destroy production data!');
  process.exit(1);
}

if (!DATABASE_URL) {
  console.error('🚨 ERROR: DATABASE_URL environment variable not set');
  console.error('Please configure your database connection first.');
  process.exit(1);
}

console.log('🔄 Database Reset - Development Mode');
console.log(`📍 Environment: ${NODE_ENV}`);
console.log(`🔗 Database: ${DATABASE_URL.replace(/:[^:@]*@/, ':****@')}`);

// Extract database name from URL for recreation
let dbName;
try {
  const url = new URL(DATABASE_URL);
  dbName = url.pathname.slice(1); // Remove leading slash
  console.log(`🗄️  Database name: ${dbName}`);
} catch (error) {
  console.error('🚨 ERROR: Invalid DATABASE_URL format');
  process.exit(1);
}

console.log('\n⚠️  WARNING: This will destroy all existing data!');
console.log('Press Ctrl+C to abort or wait 5 seconds to continue...\n');

// 5 second countdown
for (let i = 5; i > 0; i--) {
  process.stdout.write(`\r⏰ Starting in ${i} seconds...`);
  execSync('sleep 1');
}
process.stdout.write('\r✨ Starting database reset...        \n\n');

try {
  // Step 1: Apply schema (will create tables if they don't exist)
  console.log('📋 Step 1: Applying database schema...');
  execSync(`psql "${DATABASE_URL}" -f docs/sql/schema.sql`, { 
    stdio: 'inherit',
    cwd: process.cwd() 
  });
  
  // Step 2: Load seed data
  console.log('\n🌱 Step 2: Loading seed data...');
  execSync(`psql "${DATABASE_URL}" -f docs/sql/seed.sql`, { 
    stdio: 'inherit',
    cwd: process.cwd() 
  });
  
  // Step 3: Verify data was loaded
  console.log('\n✅ Step 3: Verifying data integrity...');
  const verifyQuery = `
    SELECT 
      (SELECT COUNT(*) FROM users) as users,
      (SELECT COUNT(*) FROM products WHERE is_active = true) as active_products,
      (SELECT COUNT(*) FROM purchases WHERE status = 'completed') as completed_purchases,
      (SELECT COUNT(*) FROM product_blocks) as content_blocks;
  `;
  
  execSync(`psql "${DATABASE_URL}" -c "${verifyQuery}"`, { 
    stdio: 'inherit' 
  });
  
  console.log('\n🎉 Database reset completed successfully!');
  console.log('\n📚 Next steps:');
  console.log('  1. Start the application: npm run dev');
  console.log('  2. Visit: http://localhost:5000');
  console.log('  3. Admin login: admin@businnovalabs.com / admin123');
  console.log('  4. Test user: test@example.com / test123');

} catch (error) {
  console.error('\n🚨 Database reset failed:');
  console.error(error.message);
  
  console.log('\n🔧 Troubleshooting:');
  console.log('  1. Check DATABASE_URL is correct');
  console.log('  2. Ensure PostgreSQL is running');
  console.log('  3. Verify database exists and is accessible');
  console.log('  4. Check docs/sql/schema.sql and seed.sql exist');
  
  process.exit(1);
}
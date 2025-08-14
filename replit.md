# Businnovalabs - microSaaS Marketplace Platform

## Overview

Businnovalabs is a "Show & Sell" marketplace platform for selling ready-to-implement microSaaS products. It operates on a catalog model, allowing customers to browse, purchase, and then access private zones containing installation videos, documentation, source code, and templates. The core business vision is a "buy it, download it, implement it" model, differentiating it from traditional SaaS platforms that offer live demos.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React with Vite
- **Routing**: Wouter
- **Styling**: TailwindCSS with shadcn/ui
- **State Management**: Zustand (primarily for authentication)
- **Data Fetching**: TanStack React Query
- **Forms**: React Hook Form with Zod validation

### Backend
- **Runtime**: Node.js with Express.js
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Session-based authentication using express-session and bcryptjs
- **File Storage**: In-memory storage with an interface for future database integration
- **API Design**: RESTful API with middleware for error handling and protection

### Database Schema
Core entities include Users, Products, Purchases, Product Assets, and Reviews. It supports user authentication, product catalog management, purchase tracking, secure access to private assets, and customer feedback.

### Authentication and Authorization
- **Session Management**: Secure session management via express-session with PostgreSQL store.
- **Password Security**: bcryptjs for hashing.
- **Route Protection**: Middleware-based authentication guards.
- **Access Control**: Role-based access for administration.
- **Email Verification**: Mandatory email verification for accessing protected routes and checkout.

### Payment Processing
- **Gateway**: Stripe integration for secure payments.
- **Checkout Flow**: Stripe Checkout for PCI compliance.
- **Webhooks**: Stripe webhooks for order fulfillment.
- **Customer Management**: Automatic Stripe customer creation.

### File and Asset Management
- **Media Storage**: Uses URL-based references to external media.
- **Private Content**: Protected delivery system for purchased content with secure access control.

### UI/UX Decisions
The platform uses TailwindCSS and shadcn/ui for a consistent and modern design. It prioritizes a clear and intuitive user experience for browsing products, managing purchases, and accessing content.

## External Dependencies

### Payment Services
- **Stripe**: For all payment processing, including Checkout, webhooks, and customer management.

### Database and Infrastructure
- **PostgreSQL**: The primary relational database.
- **Drizzle ORM**: For type-safe database interactions.
- **Neon Database**: Serverless PostgreSQL provider used for deployment.

### Deployment and Development Tools
- **Replit**: Primary development and deployment platform.
- **Vite**: Build tool for React development.
- **TypeScript**: For type safety across the entire codebase.

### UI and Component Libraries
- **Radix UI**: Accessible component primitives.
- **shadcn/ui**: Component library built on Radix UI.
- **Lucide React**: Icon library.
- **TailwindCSS**: Utility-first CSS framework.

### Utility Libraries
- **Zod**: Runtime type validation.
- **date-fns**: Date manipulation.
- **clsx**: Conditional className utility.
- **nanoid**: Unique ID generation.

### Security
- **express-session**: Session management.
- **connect-pg-simple**: PostgreSQL session store.
- **bcryptjs**: Password hashing.
- **SendGrid**: For sending transactional emails, primarily email verification.
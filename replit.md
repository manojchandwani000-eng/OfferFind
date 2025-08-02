# Overview

BADAoffer is a mobile-first React web application that aggregates bank credit/debit card offers from various merchants. Users can browse offers by category (Food, Travel, Shopping, etc.), filter by bank (HDFC, ICICI, SBI, etc.), bookmark favorite offers, and discover nearby deals. The app features a clean, card-based interface optimized for mobile devices with bottom navigation and uses shadcn/ui components for consistent styling.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and caching
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Build Tool**: Vite for fast development and optimized production builds

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **API Design**: RESTful JSON APIs with centralized error handling
- **Data Layer**: In-memory storage with interface-based design for easy database migration
- **Development Setup**: Hot reloading with Vite middleware integration
- **Request Logging**: Custom middleware for API request/response logging

## Database Schema
- **ORM**: Drizzle ORM with PostgreSQL dialect configuration
- **Tables**: Categories, Banks, Offers, Banner Offers, and Bookmarks
- **Data Types**: UUID primary keys, text fields, arrays for terms/conditions
- **Relationships**: Foreign key references between offers, banks, and categories

## Mobile-First Design
- **Layout**: Maximum width container (max-w-md) centered for mobile optimization
- **Navigation**: Fixed bottom navigation bar with four main sections
- **Components**: Touch-friendly buttons, swipeable banner slider, responsive grids
- **Performance**: Infinite stale time for static data, optimized image loading

## Data Flow
- **Query Management**: Centralized API client using fetch with credential handling
- **Caching Strategy**: Aggressive caching for categories/banks, invalidation for bookmarks
- **Error Handling**: Toast notifications for user feedback, graceful fallbacks
- **Loading States**: Skeleton components during data fetching

# External Dependencies

## Core Runtime
- **@neondatabase/serverless**: PostgreSQL database adapter for serverless environments
- **drizzle-orm**: Type-safe database ORM with PostgreSQL support
- **express**: Web application framework for Node.js server
- **connect-pg-simple**: PostgreSQL session store connector

## UI and Styling
- **@radix-ui/react-***: Accessible component primitives (dialog, popover, select, etc.)
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **clsx**: Conditional className utility

## Development Tools
- **vite**: Build tool and development server
- **tsx**: TypeScript execution for Node.js
- **@replit/vite-plugin-***: Replit-specific development plugins
- **esbuild**: JavaScript bundler for production builds

## React Ecosystem
- **@tanstack/react-query**: Server state management and caching
- **react-hook-form**: Form handling with validation
- **@hookform/resolvers**: Form validation resolvers
- **wouter**: Lightweight React router

## Utilities
- **date-fns**: Date manipulation and formatting
- **nanoid**: URL-safe unique ID generator
- **zod**: Schema validation library
- **drizzle-zod**: Integration between Drizzle ORM and Zod validation
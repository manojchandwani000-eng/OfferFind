# Overview

BADAoffer.com is an advanced, location-based offer engine and discovery platform that provides real-time credit/debit card offers with smart location targeting. The platform combines web crawling, geolocation services, and personalized notifications to deliver Domino's-style location-based offer alerts. Users can discover nearby merchants, get instant notifications when near participating stores, manage their bank cards, and access a comprehensive admin dashboard for offer management.

# User Preferences

Preferred communication style: Simple, everyday language.
Technical Vision: Advanced location-based offer engine with real-time notifications (Domino's-style alerts)
Target Deployment: Hostinger hosting with complete full-stack implementation
Core Features: Auto-indexing crawler, GPS-based notifications, merchant integration, user authentication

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
- **Core Tables**: Categories, Banks, Offers, Banner Offers, Bookmarks
- **Location System**: Users, UserCards, Merchants, MerchantLocations, Notifications
- **Data Types**: UUID primary keys, text fields, arrays, decimal coordinates
- **Geolocation**: Precise latitude/longitude storage for merchant locations
- **Notification Engine**: Real-time location-based offer matching system

## Mobile-First Design
- **Layout**: Maximum width container (max-w-md) centered for mobile optimization
- **Navigation**: Fixed bottom navigation bar with four main sections
- **Components**: Touch-friendly buttons, swipeable banner slider, responsive grids
- **Performance**: Infinite stale time for static data, optimized image loading

## Data Flow
- **Query Management**: Centralized API client using fetch with credential handling
- **Caching Strategy**: Aggressive caching for categories/banks, location-based data refreshed every 2 minutes
- **Real-time Features**: Geolocation tracking, automatic offer matching, push notifications
- **Location Engine**: Haversine formula for distance calculations, 1km radius for notifications
- **Error Handling**: Toast notifications for user feedback, graceful location fallbacks
- **Notification System**: Automatic alerts when users approach participating merchants

# Recent Major Updates (August 2025)

## Complete Authentication System (August 2025)
- **JWT Authentication**: Secure login/signup with bcrypt password hashing and 7-day token expiration
- **User Registration**: Complete signup flow with customer/merchant role selection
- **Profile Management**: User preferences, location settings, notification controls
- **Password Security**: Bcrypt hashing with 12 salt rounds, secure password reset flow
- **Session Management**: JWT token storage with automatic expiration handling
- **Form Validation**: Comprehensive Zod validation for all authentication forms

## Real Data Integration & Web Crawler (August 2025)
- **Bank Offer Crawler**: Python-based ethical scraping for HDFC, ICICI, SBI, Axis Bank
- **Robots.txt Compliance**: Automatic permission checking before crawling
- **Live Data Extraction**: Real bank offers with discount parsing and validation
- **Admin Integration**: `/api/admin/crawl-offers` endpoint for manual trigger
- **Data Processing**: Automatic offer formatting and database integration
- **Crawler Management**: Node.js wrapper for Python crawler execution

## Advanced Notification System (August 2025)  
- **Firebase Integration**: Push notifications with FCM token management
- **OneSignal Support**: Dual notification provider for reliability
- **Location Monitoring**: Background service checking user proximity to merchants
- **Smart Throttling**: 2-minute intervals with distance-based triggers
- **Notification Types**: Location alerts, new offers, expiring deals, price drops
- **Real-time Processing**: Automatic offer matching based on user's saved cards

## Enhanced Database Architecture (August 2025)
- **User Preferences**: JSONB storage for notification settings and location data
- **Notification History**: Complete tracking of sent notifications and user interactions  
- **Crawled Offer Tracking**: Source URL, crawl timestamps, approval status
- **Location-based Indexing**: Geospatial data for merchant proximity calculations
- **Authentication Tables**: Secure user management with role-based permissions

## Push Notification System (August 2025)
- **Browser Notifications**: Complete permission management and native notification support
- **Smart Notification Bell**: Header notification center with unread count and categorized alerts
- **Real-time Location Alerts**: Domino's-style push notifications when approaching merchants
- **Notification Types**: New offers, location alerts, price drops, merchant updates
- **Intelligent Throttling**: 2-minute intervals and 100m movement thresholds to prevent spam
- **Toast Backup**: Fallback notification system for blocked browser notifications
- **Demo Mode**: Periodic offer simulation for testing and demonstration

## Merchant Authentication System
- **Complete Login/Signup**: Full merchant registration with business validation
- **User Authentication**: Customer login system with card management
- **Merchant Dashboard**: Professional interface with Overview, Offers, Locations, Analytics tabs
- **Real-time Controls**: Offer activation/deactivation and location management
- **Performance Analytics**: User tracking and engagement metrics for merchants

## Brand Identity Enhancement
- **BADAoffer Logo**: Professional gradient logo with percent icon and "Smart Offers" tagline
- **Header Redesigned**: Centered logo with balanced navigation and notification system
- **Visual Consistency**: Cohesive branding across all components and pages

## Location-Based Notification System
- **Real-time Geolocation**: HTML5 Geolocation API with position watching
- **Smart Notifications**: Domino's-style location alerts when users approach merchants
- **Distance Calculations**: Haversine formula for accurate distance measurements
- **Merchant Integration**: Location-based offers with precise coordinates

## Enhanced Database Architecture  
- **User Management**: Complete authentication system with user cards
- **Merchant System**: Merchants with multiple locations and geo-coordinates
- **Notification Engine**: Real-time location-based offer matching and alerting
- **Advanced Offers**: Location-aware offers with merchant and distance data

## Web Crawler Enhancement
- **Real Website Scraping**: Active crawling of Phase 1 targets (HDFC, SBI, ICICI, Amazon)
- **Robots.txt Compliance**: Ethical scraping with proper permission checking
- **Live Data Extraction**: 13+ real offers successfully extracted and imported
- **Admin Dashboard**: Complete offer review and approval system

## API Expansion
- **Authentication Routes**: User, merchant, and admin login/signup endpoints
- **Merchant Management**: `/api/merchant/offers`, `/api/merchant/locations` with real-time controls
- **Location Services**: `/api/nearby-offers`, `/api/nearby-merchants`
- **Notification Engine**: `/api/check-location-offers` for real-time matching
- **User Management**: User creation, card management, notification handling
- **Advanced Filtering**: Geolocation-based offer discovery and targeting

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
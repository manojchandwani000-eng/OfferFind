# BADAoffer.com Deployment Guide for Hostinger

## Prerequisites
- Hostinger Premium Shared Hosting or Cloud Startup Plan
- Node.js support (available on Hostinger)
- PostgreSQL database access
- Domain configured (badaoffer.com)

## Deployment Steps

### 1. Prepare Production Build
```bash
npm run build
```

### 2. Database Setup
- Create PostgreSQL database on Hostinger
- Update DATABASE_URL environment variable
- Run database migrations:
```bash
npm run db:push
npx tsx server/seed.ts
```

### 3. Environment Variables
Create `.env.production` with:
```
DATABASE_URL=postgresql://username:password@host:port/database
NODE_ENV=production
PORT=3000
SESSION_SECRET=your-secure-session-secret
```

### 4. File Upload Structure
Upload these files to Hostinger's public_html directory:
```
public_html/
├── server/
├── client/
├── shared/
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── drizzle.config.ts
└── .env.production
```

### 5. Hostinger Configuration
- Enable Node.js in hosting panel
- Set startup file to: `server/index.ts`
- Configure domain to point to Node.js application
- Install dependencies: `npm install --production`

### 6. SSL & Domain Setup
- Enable SSL certificate in Hostinger panel
- Configure domain DNS settings
- Test HTTPS access

## Production Optimizations Applied
- Vite production build with minification
- PostgreSQL connection pooling
- Session store with database persistence
- Error handling and logging
- Security headers and CORS configuration

## Post-Deployment Testing
1. Visit https://badaoffer.com
2. Test card management functionality
3. Verify location-based notifications
4. Check offer matching system
5. Test all API endpoints

## Monitoring & Maintenance
- Monitor server logs via Hostinger panel
- Regular database backups
- Update dependencies monthly
- Monitor performance metrics
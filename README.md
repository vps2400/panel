# ServerShield Panel - Backend API

Production-ready backend for ServerShield Control Panel built with Node.js, Express, and Prisma ORM.

## Setup Instructions

1. Install dependencies:
   `npm install`

2. Copy environmental config:
   `cp .env.example .env`

3. Database setup:
   `npx prisma migrate dev --name init`

4. Run the application:
   - Development: `npm run dev`
   - Production: `npm start`

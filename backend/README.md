# MediStore Backend API

Full-stack e-commerce platform for OTC medicines built with Node.js, Express, TypeScript, and PostgreSQL.

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** PostgreSQL (Neon)
- **ORM:** Prisma
- **Authentication:** Better Auth + JWT
- **Password Hashing:** bcryptjs

## 📦 Installation

```bash
# Install dependencies
npm install

# Setup environment variables
cp .env.example .env

# Generate Prisma Client
npm run prisma:generate

# Push schema to database
npm run prisma:push
```

## 🚀 Development

```bash
# Start development server with hot reload
npm run dev

# Open Prisma Studio to view data
npm run prisma:studio
```

## 📝 Database Migrations

```bash
# Create and run migration
npm run prisma:migrate

# Push schema changes (for development)
npm run prisma:push
```

## 🔑 Environment Variables

Create `.env` file with:

```env
DATABASE_URL=your_neon_database_url
BETTER_AUTH_SECRET=your_secret
PORT=3001
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

## 📂 Project Structure

```
src/
├── controllers/       # Request handlers
├── routes/           # API routes
├── middleware/       # Custom middleware
├── lib/             # Authentication setup
├── utils/           # Helper functions
└── index.ts         # Entry point

prisma/
├── schema.prisma    # Database schema
└── migrations/      # Migration files
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Medicines (Public)
- `GET /api/medicines` - Get all medicines with filters
- `GET /api/medicines/:id` - Get medicine details
- `GET /api/categories` - Get all categories

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders` - Get user's orders
- `GET /api/orders/:id` - Get order details

### Seller Management
- `POST /api/seller/medicines` - Add medicine
- `PUT /api/seller/medicines/:id` - Update medicine
- `DELETE /api/seller/medicines/:id` - Remove medicine
- `GET /api/seller/orders` - Get seller's orders
- `PATCH /api/seller/orders/:id` - Update order status

### Admin
- `GET /api/admin/users` - Get all users
- `PATCH /api/admin/users/:id` - Update user status

## 🎯 Features

- ✅ User authentication with Better Auth
- ✅ Role-based access control (Customer, Seller, Admin)
- ✅ Medicine inventory management
- ✅ Shopping cart & orders
- ✅ Order status tracking
- ✅ User reviews & ratings
- ✅ Admin dashboard

## 📄 License

MIT

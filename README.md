# DMS Backend

Document Management System Backend - Monolithic Node.js Application

## Project Structure

```
dms_backend/
├── config/
│   └── database.js          # Database configuration (Sequelize)
├── middleware/
│   ├── authMiddleware.js    # JWT authentication middleware
│   └── errorMiddleware.js   # Standard error handling middleware
├── models/
│   ├── User.js              # User model
│   ├── Invoice.js           # Invoice model
│   └── index.js             # Models index with associations
├── routes/
│   ├── authRoutes.js        # Authentication routes (register, login)
│   ├── userRoutes.js        # User routes (protected)
│   ├── invoiceRoutes.js     # Invoice routes (protected)
│   └── index.js             # Routes index
├── services/
│   ├── users/
│   │   └── userService.js   # User business logic
│   └── invoices/
│       └── invoiceService.js # Invoice business logic
├── index.js                 # Main server file
├── package.json
└── .env                     # Environment variables (create from .env.example)
```

## Features

- ✅ Monolithic module structure
- ✅ Standard error middleware
- ✅ JWT token authentication
- ✅ User registration and login APIs
- ✅ Separate service folders (users, invoices)
- ✅ Sequelize ORM with PostgreSQL
- ✅ Password hashing with bcrypt
- ✅ Rate limiting on auth routes
- ✅ CORS enabled

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Update `.env` with your database credentials and JWT secret.

4. Start the server:
```bash
npm start
```

## API Endpoints

### Authentication (Public)

- `POST /api/auth/register` - Register a new user
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe"
  }
  ```

- `POST /api/auth/login` - Login user
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```

### User (Protected - requires JWT token)

- `GET /api/users/me` - Get current user profile
  - Headers: `Authorization: Bearer <token>`

### Invoice (Protected - requires JWT token)

- `GET /api/invoices` - Get all invoices for current user
- `GET /api/invoices/:id` - Get invoice by ID

## Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Error Handling

The application uses a centralized error middleware that handles:
- Validation errors
- Database errors
- JWT errors
- Custom application errors

All errors return a consistent format:
```json
{
  "success": false,
  "error": "Error message"
}
```

## Environment Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)
- `DB_HOST` - Database host
- `DB_PORT` - Database port
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password
- `DB_DIALECT` - Database dialect (postgres/mysql/sqlite)
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRE` - JWT token expiration (default: 30d)

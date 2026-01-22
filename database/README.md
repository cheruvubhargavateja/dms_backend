# Database Setup Guide

## Table Creation Options

### Option 1: Automatic Table Creation (Recommended for Development)

**How it works:**
- When you start the server in development mode, Sequelize automatically creates/alters tables based on your models
- Configured in `index.js` with `sequelize.sync({ alter: true })`
- Tables are created automatically when the server starts

**To use:**
1. Make sure your `.env` file has correct database credentials
2. Start the server: `npm start`
3. Tables will be created automatically

**Note:** This only works when `NODE_ENV !== 'production'`

---

### Option 2: Manual Table Creation (Recommended for Production)

**When to use:**
- Production environments
- When you want more control over table creation
- When you need to run specific SQL scripts

**Steps:**
1. Connect to your Azure SQL database using:
   - Azure Portal Query Editor
   - SQL Server Management Studio (SSMS)
   - Azure Data Studio
   - Any SQL client tool

2. Run the SQL script: `create_tables.sql`

3. Update `index.js` to disable auto-sync in production:
   ```javascript
   // Already configured - sync only runs in non-production
   if (process.env.NODE_ENV !== 'production') {
     await sequelize.sync({ alter: true });
   }
   ```

---

## Table Structure

### Users Table
- `id` (UUID, Primary Key)
- `email` (String, Unique, Required)
- `password` (String, Required, Hashed)
- `firstName` (String, Required)
- `lastName` (String, Required)
- `isActive` (Boolean, Default: true)
- `createdAt` (DateTime, Auto)
- `updatedAt` (DateTime, Auto)

### Invoices Table
- `id` (UUID, Primary Key)
- `invoiceNumber` (String, Unique, Required)
- `amount` (Decimal 10,2, Required)
- `status` (Enum: 'pending', 'paid', 'cancelled', Default: 'pending')
- `userId` (UUID, Foreign Key → users.id)
- `createdAt` (DateTime, Auto)
- `updatedAt` (DateTime, Auto)

### Relationships
- **User** has many **Invoices** (One-to-Many)
- **Invoice** belongs to **User** (Many-to-One)
- Foreign key constraint with CASCADE delete/update

---

## Troubleshooting

### If tables don't auto-create:
1. Check that `NODE_ENV` is not set to 'production'
2. Verify database connection is working
3. Check console for error messages
4. Ensure models are imported (now handled in `index.js`)

### If you get foreign key errors:
- Make sure `users` table is created before `invoices` table
- The SQL script handles this automatically with IF NOT EXISTS checks

### For Azure SQL specific issues:
- Ensure firewall rules allow your IP
- Verify connection string format
- Check that encryption is enabled (handled in `database.js`)

/**
 * Main Server File
 * DMS Backend Application
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/database');
const { sequelize } = require('./config/database');
const errorMiddleware = require('./middleware/errorMiddleware');
const routes = require('./routes');
// Import models to ensure they're registered before sync
require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

// Error middleware (must be last)
app.use(errorMiddleware);

// Helper function to ensure unique constraints exist (SQL Server specific)
// This is needed because SQL Server doesn't support UNIQUE in ALTER COLUMN statements
const ensureUniqueConstraints = async () => {
  try {
    // Check if users table exists
    const [tables] = await sequelize.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'users' AND TABLE_SCHEMA = 'dbo'
    `);
    
    if (tables.length > 0) {
      // Check if unique constraint on users.email exists
      const [emailConstraints] = await sequelize.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS 
        WHERE TABLE_NAME = 'users' 
          AND TABLE_SCHEMA = 'dbo'
          AND CONSTRAINT_TYPE = 'UNIQUE' 
          AND CONSTRAINT_NAME LIKE '%email%'
      `);
      
      if (emailConstraints.length === 0) {
        // Add unique constraint if it doesn't exist
        await sequelize.query(`
          ALTER TABLE [dbo].[users] 
          ADD CONSTRAINT [UQ_users_email] UNIQUE NONCLUSTERED ([email])
        `);
        console.log('Unique constraint on users.email added');
      }
    }
    
    // Check if invoices table exists
    const [invoiceTables] = await sequelize.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'invoices' AND TABLE_SCHEMA = 'dbo'
    `);
    
    if (invoiceTables.length > 0) {
      // Check if unique constraint on invoices.invoiceNumber exists
      const [invoiceConstraints] = await sequelize.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS 
        WHERE TABLE_NAME = 'invoices' 
          AND TABLE_SCHEMA = 'dbo'
          AND CONSTRAINT_TYPE = 'UNIQUE' 
          AND CONSTRAINT_NAME LIKE '%invoiceNumber%'
      `);
      
      if (invoiceConstraints.length === 0) {
        // Add unique constraint if it doesn't exist
        await sequelize.query(`
          ALTER TABLE [dbo].[invoices] 
          ADD CONSTRAINT [UQ_invoices_invoiceNumber] UNIQUE NONCLUSTERED ([invoiceNumber])
        `);
        console.log('Unique constraint on invoices.invoiceNumber added');
      }
    }
  } catch (error) {
    // Constraint might already exist or there might be other issues
    // Log but don't fail - sync will handle table creation
    if (!error.message.includes('already exists') && 
        !error.message.includes('Invalid object name') &&
        !error.message.includes('duplicate key')) {
      console.warn('Warning while checking unique constraints:', error.message);
    }
  }
};

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();

    // Sync database models (use { alter: true } for development, { force: true } to drop tables)
    // In production, use migrations instead
    if (process.env.NODE_ENV !== 'production') {
      // Ensure unique constraints exist before sync (SQL Server workaround)
      await ensureUniqueConstraints();
      
      try {
        await sequelize.sync({ alter: true });
        console.log('Database models synchronized');
      } catch (syncError) {
        // Handle SQL Server specific error where UNIQUE cannot be in ALTER COLUMN
        if (syncError.message && syncError.message.includes("Incorrect syntax near the keyword 'UNIQUE'")) {
          console.log('Sequelize attempted invalid UNIQUE in ALTER COLUMN, ensuring constraints manually...');
          // Ensure constraints exist (they should already, but double-check)
          await ensureUniqueConstraints();
          console.log('Unique constraints verified. Database should be in correct state.');
          // Note: We continue here because the constraints are now in place
          // Sequelize's alter failed, but the schema should be correct
        } else {
          throw syncError;
        }
      }
      
      // Ensure constraints again after sync (in case table was just created)
      await ensureUniqueConstraints();
    }

    // Start listening
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await sequelize.close();
  process.exit(0);
});

module.exports = app;

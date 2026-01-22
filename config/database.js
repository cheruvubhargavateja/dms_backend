/**
 * Database Configuration
 * Sequelize connection setup for Azure SQL
 */

const { Sequelize } = require('sequelize');
require('dotenv').config();

// Azure SQL configuration
const sequelize = new Sequelize(
  process.env.DB_NAME || 'dms_db',
  process.env.DB_USER || '',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 1433,
    dialect: 'mssql',
    dialectOptions: {
      options: {
        encrypt: true, // Required for Azure SQL
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || false, // Set to true for local dev/testing
        enableArithAbort: true,
        requestTimeout: 30000
      }
    },
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Test connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
};

module.exports = { sequelize, testConnection };

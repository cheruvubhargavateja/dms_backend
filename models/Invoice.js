/**
 * Invoice Model
 * Placeholder for invoice service
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Invoice = sequelize.define('Invoice', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  invoiceNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  companyName: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  departingAddressJson: {
    // Stored as stringified JSON
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      isValidJson(value) {
        if (value == null) return;
        JSON.parse(value);
      }
    }
  },
  destinationAddressJson: {
    // Stored as stringified JSON
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      isValidJson(value) {
        if (value == null) return;
        JSON.parse(value);
      }
    }
  },
  itemsJson: {
    // Stored as stringified JSON array of objects
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      isValidItemsJson(value) {
        if (value == null) return;
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) {
          throw new Error('itemsJson must be a JSON array');
        }
      }
    }
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'paid', 'cancelled'),
    defaultValue: 'pending'
  },
  enteredAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  pickupAt: {
    type: DataTypes.DATE,
    allowNull: false,
    // SQL Server expression
    defaultValue: sequelize.literal('DATEADD(day, 1, GETDATE())')
  },
  expectedEmailAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  generationStatus: {
    type: DataTypes.ENUM('not_started', 'queued', 'generated', 'error'),
    allowNull: false,
    defaultValue: 'not_started'
  },
  emailStatus: {
    type: DataTypes.ENUM('not_scheduled', 'scheduled', 'sent', 'error'),
    allowNull: false,
    defaultValue: 'not_scheduled'
  },
  pdfBlobPath: {
    type: DataTypes.STRING(1024),
    allowNull: true
  },
  pdfGeneratedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  generationAttempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  generationLastError: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  emailTo: {
    type: DataTypes.STRING(320),
    allowNull: true
  },
  emailSentAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  emailAttempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  emailLastError: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  nextAttemptAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  lockedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  lockedBy: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  }
}, {
  tableName: 'invoices',
  timestamps: true
});

module.exports = Invoice;

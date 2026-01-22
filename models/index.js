/**
 * Models Index
 * Export all models and set up associations
 */

const User = require('./User');
const Invoice = require('./Invoice');

// Define associations
Invoice.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Invoice, { foreignKey: 'userId', as: 'invoices' });

module.exports = {
  User,
  Invoice
};

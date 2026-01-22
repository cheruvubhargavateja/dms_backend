/**
 * Invoice Service
 * Business logic for invoice operations
 * Placeholder for future implementation
 */

const { Op } = require('sequelize');
const { Invoice } = require('../../models');

const safeJsonParse = (value) => {
  if (value == null) return null;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const normalizeJsonString = (value) => {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
};

const normalizeItemsJsonString = (value) => {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) {
    const error = new Error('items must be an array');
    error.statusCode = 400;
    throw error;
  }
  return JSON.stringify(value);
};

const toInvoiceResponse = (invoice) => {
  if (!invoice) return invoice;
  const json = invoice.toJSON();
  return {
    ...json,
    departingAddress: safeJsonParse(json.departingAddressJson),
    destinationAddress: safeJsonParse(json.destinationAddressJson),
    items: safeJsonParse(json.itemsJson)
  };
};

/**
 * Get all invoices for a user
 */
const getUserInvoices = async (userId) => {
  const invoices = await Invoice.findAll({
    where: { userId },
    order: [['createdAt', 'DESC']]
  });

  return invoices.map(toInvoiceResponse);
};

/**
 * Get paginated invoices for a user with search support
 */
const getUserInvoicesPaginated = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 10,
    search = ''
  } = options;

  const offset = (page - 1) * limit;
  const whereClause = { userId };

  // Add search conditions if search term is provided
  if (search && search.trim()) {
    const searchTerm = `%${search.trim()}%`;
    whereClause[Op.or] = [
      { invoiceNumber: { [Op.like]: searchTerm } },
      { companyName: { [Op.like]: searchTerm } },
      { emailTo: { [Op.like]: searchTerm } }
    ];
  }

  const { count, rows } = await Invoice.findAndCountAll({
    where: whereClause,
    order: [['createdAt', 'DESC']],
    limit: parseInt(limit, 10),
    offset: parseInt(offset, 10),
    attributes: [
      'id',
      'invoiceNumber',
      'companyName',
      'amount',
      'status',
      'pickupAt',
      'expectedEmailAt',
      'generationStatus',
      'emailStatus',
      'pdfGeneratedAt',
      'emailSentAt',
      'emailTo',
      'createdAt',
      'updatedAt'
    ]
  });

  return {
    invoices: rows.map(toInvoiceResponse),
    pagination: {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      total: count,
      totalPages: Math.ceil(count / limit)
    }
  };
};

/**
 * Get invoice by ID
 */
const getInvoiceById = async (invoiceId, userId) => {
  const invoice = await Invoice.findOne({
    where: { id: invoiceId, userId }
  });

  if (!invoice) {
    const error = new Error('Invoice not found');
    error.statusCode = 404;
    throw error;
  }

  return toInvoiceResponse(invoice);
};

/**
 * Create invoice with shipment details and pipeline statuses.
 */
const createInvoice = async (userId, payload) => {
  const {
    invoiceNumber,
    amount,
    status,
    companyName,
    departingAddress,
    destinationAddress,
    items,
    enteredAt,
    pickupAt,
    expectedEmailAt,
    emailTo
  } = payload || {};

  if (!invoiceNumber) {
    const error = new Error('invoiceNumber is required');
    error.statusCode = 400;
    throw error;
  }
  if (amount == null) {
    const error = new Error('amount is required');
    error.statusCode = 400;
    throw error;
  }

  const created = await Invoice.create({
    userId,
    invoiceNumber,
    amount,
    status: status || undefined,
    companyName: companyName || null,
    departingAddressJson: normalizeJsonString(payload.departingAddressJson ?? departingAddress),
    destinationAddressJson: normalizeJsonString(payload.destinationAddressJson ?? destinationAddress),
    itemsJson: normalizeItemsJsonString(payload.itemsJson ?? items),
    enteredAt: enteredAt || undefined,
    pickupAt: pickupAt || undefined,
    expectedEmailAt: expectedEmailAt || undefined,
    emailTo: emailTo || null,
    // Pipeline defaults (single worker pipeline)
    generationStatus: 'queued',
    emailStatus: 'scheduled',
    nextAttemptAt: new Date()
  });

  // If expectedEmailAt wasn't provided, default it to pickupAt (or enteredAt) after creation.
  if (!created.expectedEmailAt) {
    await created.update({
      expectedEmailAt: created.pickupAt || created.enteredAt
    });
  }

  return toInvoiceResponse(created);
};

/**
 * Update invoice details (only if owned by user).
 * If core content changes, re-queue generation.
 */
const updateInvoice = async (invoiceId, userId, payload) => {
  const invoice = await Invoice.findOne({ where: { id: invoiceId, userId } });
  if (!invoice) {
    const error = new Error('Invoice not found');
    error.statusCode = 404;
    throw error;
  }

  const {
    amount,
    status,
    companyName,
    departingAddress,
    destinationAddress,
    items,
    pickupAt,
    expectedEmailAt,
    emailTo
  } = payload || {};

  const contentChanged =
    companyName != null ||
    departingAddress != null ||
    destinationAddress != null ||
    items != null ||
    payload?.departingAddressJson != null ||
    payload?.destinationAddressJson != null ||
    payload?.itemsJson != null;

  await invoice.update({
    amount: amount != null ? amount : invoice.amount,
    status: status || invoice.status,
    companyName: companyName != null ? companyName : invoice.companyName,
    departingAddressJson:
      payload?.departingAddressJson != null || departingAddress != null
        ? normalizeJsonString(payload.departingAddressJson ?? departingAddress)
        : invoice.departingAddressJson,
    destinationAddressJson:
      payload?.destinationAddressJson != null || destinationAddress != null
        ? normalizeJsonString(payload.destinationAddressJson ?? destinationAddress)
        : invoice.destinationAddressJson,
    itemsJson:
      payload?.itemsJson != null || items != null
        ? normalizeItemsJsonString(payload.itemsJson ?? items)
        : invoice.itemsJson,
    pickupAt: pickupAt || invoice.pickupAt,
    expectedEmailAt: expectedEmailAt || invoice.expectedEmailAt,
    emailTo: emailTo != null ? emailTo : invoice.emailTo,
    ...(contentChanged
      ? {
          generationStatus: 'queued',
          pdfBlobPath: null,
          pdfGeneratedAt: null,
          generationLastError: null,
          nextAttemptAt: new Date()
        }
      : {})
  });

  return toInvoiceResponse(invoice);
};

/**
 * Get minimal status fields (for tracking in UI).
 */
const getInvoiceStatus = async (invoiceId, userId) => {
  const invoice = await Invoice.findOne({
    where: { id: invoiceId, userId },
    attributes: [
      'id',
      'invoiceNumber',
      'status',
      'generationStatus',
      'emailStatus',
      'enteredAt',
      'pickupAt',
      'expectedEmailAt',
      'pdfBlobPath',
      'pdfGeneratedAt',
      'generationAttempts',
      'generationLastError',
      'emailSentAt',
      'emailAttempts',
      'emailLastError',
      'nextAttemptAt',
      'lockedAt',
      'lockedBy',
      'createdAt',
      'updatedAt'
    ]
  });

  if (!invoice) {
    const error = new Error('Invoice not found');
    error.statusCode = 404;
    throw error;
  }

  return invoice;
};

module.exports = {
  getUserInvoices,
  getUserInvoicesPaginated,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  getInvoiceStatus
};

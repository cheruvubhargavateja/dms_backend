/**
 * Invoice Routes
 * Protected invoice endpoints
 */

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getUserInvoices,
  getUserInvoicesPaginated,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  getInvoiceStatus
} = require('../services/invoices/invoiceService');

/**
 * @route   GET /api/invoices
 * @desc    Get all invoices for current user (with optional pagination)
 * @access  Private
 */
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { page, limit, search } = req.query;

    // If pagination params are provided, use paginated endpoint
    if (page || limit || search) {
      const result = await getUserInvoicesPaginated(req.user.id, {
        page: page || 1,
        limit: limit || 10,
        search: search || ''
      });

      return res.status(200).json({
        success: true,
        data: result.invoices,
        pagination: result.pagination
      });
    }

    // Otherwise, return all invoices (backward compatibility)
    const invoices = await getUserInvoices(req.user.id);

    res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/invoices
 * @desc    Create invoice with full details
 * @access  Private
 */
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const invoice = await createInvoice(req.user.id, req.body);

    res.status(201).json({
      success: true,
      data: invoice
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/invoices/:id
 * @desc    Get invoice by ID
 * @access  Private
 */
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const invoice = await getInvoiceById(req.params.id, req.user.id);

    res.status(200).json({
      success: true,
      data: invoice
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/invoices/:id/status
 * @desc    Get invoice processing/email status
 * @access  Private
 */
router.get('/:id/status', authMiddleware, async (req, res, next) => {
  try {
    const status = await getInvoiceStatus(req.params.id, req.user.id);

    res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/invoices/:id
 * @desc    Update invoice details (re-queues PDF generation when content changes)
 * @access  Private
 */
router.put('/:id', authMiddleware, async (req, res, next) => {
  try {
    const invoice = await updateInvoice(req.params.id, req.user.id, req.body);

    res.status(200).json({
      success: true,
      data: invoice
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const logger = require('../utils/logger');

// In-memory store; replace with DB model in production
const leads = new Map();

const leadValidation = [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('phone').optional().isMobilePhone(),
  body('message').optional().trim().isLength({ max: 1000 }),
  body('propertyId').optional().isUUID(),
  body('inquiryType')
    .isIn(['buy', 'rent', 'sell', 'valuation', 'general'])
    .withMessage('Invalid inquiry type'),
];

// Submit a lead (public)
router.post('/', leadValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const lead = {
      id: uuidv4(),
      ...req.body,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    leads.set(lead.id, lead);
    logger.info(`New lead submitted: ${lead.email} [${lead.inquiryType}]`);

    res.status(201).json({ message: 'Lead submitted successfully. An agent will contact you soon.', id: lead.id });
  } catch (err) {
    next(err);
  }
});

// Get all leads (agents/admin only)
router.get('/', authenticate, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const { status, inquiryType, page = 1, limit = 20 } = req.query;
    let results = [...leads.values()];

    if (status) results = results.filter(l => l.status === status);
    if (inquiryType) results = results.filter(l => l.inquiryType === inquiryType);

    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100);
    const total = results.length;
    const paginated = results.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.status(200).json({
      data: paginated,
      meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
});

// Update lead status (agents/admin only)
router.patch('/:id/status', authenticate, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['new', 'contacted', 'qualified', 'converted', 'closed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const lead = leads.get(req.params.id);
    if (!lead) return res.status(404).json({ error: 'Lead not found.' });

    lead.status = status;
    lead.updatedAt = new Date().toISOString();
    leads.set(lead.id, lead);

    res.status(200).json({ message: 'Lead status updated', data: lead });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

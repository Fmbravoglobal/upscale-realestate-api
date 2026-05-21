const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { authenticate, authorize } = require('../middleware/auth');

const propertyValidation = [
  body('title').trim().notEmpty().withMessage('Property title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('type')
    .isIn(['residential', 'commercial', 'industrial', 'land'])
    .withMessage('Invalid property type'),
  body('status')
    .isIn(['for_sale', 'for_rent', 'sold', 'rented'])
    .withMessage('Invalid property status'),
  body('price').isNumeric().withMessage('Price must be a number'),
  body('address.street').notEmpty().withMessage('Street address is required'),
  body('address.city').notEmpty().withMessage('City is required'),
  body('address.state').notEmpty().withMessage('State is required'),
  body('address.zipCode').notEmpty().withMessage('ZIP code is required'),
  body('bedrooms').optional().isInt({ min: 0 }),
  body('bathrooms').optional().isFloat({ min: 0 }),
  body('squareFeet').optional().isNumeric(),
];

// Public routes
router.get('/', propertyController.getAllProperties);
router.get('/:id', propertyController.getPropertyById);

// Protected routes
router.post(
  '/',
  authenticate,
  authorize('agent', 'admin', 'landlord'),
  propertyValidation,
  propertyController.createProperty
);

router.put(
  '/:id',
  authenticate,
  authorize('agent', 'admin', 'landlord'),
  propertyController.updateProperty
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('agent', 'admin'),
  propertyController.updatePropertyStatus
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  propertyController.deleteProperty
);

module.exports = router;

const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const logger = require('../utils/logger');

// In-memory store for demo; replace with DB model in production
const properties = new Map();

// Seed some demo data
const seedProperties = () => {
  const demos = [
    {
      id: uuidv4(), title: 'Luxury Downtown Condo', type: 'residential', status: 'for_sale',
      price: 850000, bedrooms: 3, bathrooms: 2, squareFeet: 1800,
      description: 'Stunning condo in the heart of downtown with panoramic city views.',
      address: { street: '100 Main St', city: 'Houston', state: 'TX', zipCode: '77002' },
      amenities: ['parking', 'gym', 'pool', 'concierge'],
      images: [], createdAt: new Date().toISOString(), agentId: 'demo-agent',
    },
    {
      id: uuidv4(), title: 'Modern Office Space', type: 'commercial', status: 'for_rent',
      price: 5500, bedrooms: 0, bathrooms: 2, squareFeet: 3200,
      description: 'Premium open-plan office space in a Class A building.',
      address: { street: '500 Commerce Blvd', city: 'Austin', state: 'TX', zipCode: '78701' },
      amenities: ['parking', 'elevator', '24h-access', 'fiber-internet'],
      images: [], createdAt: new Date().toISOString(), agentId: 'demo-agent',
    },
  ];
  demos.forEach(p => properties.set(p.id, p));
};
seedProperties();

/**
 * GET /api/v1/properties
 * Supports: ?type=residential&status=for_sale&minPrice=100000&maxPrice=1000000&city=Houston&page=1&limit=10
 */
const getAllProperties = async (req, res, next) => {
  try {
    const {
      type, status, minPrice, maxPrice, city, bedrooms,
      page = 1, limit = 10, sortBy = 'createdAt', order = 'desc',
    } = req.query;

    let results = [...properties.values()];

    // Filters
    if (type) results = results.filter(p => p.type === type);
    if (status) results = results.filter(p => p.status === status);
    if (city) results = results.filter(p => p.address.city.toLowerCase().includes(city.toLowerCase()));
    if (minPrice) results = results.filter(p => p.price >= parseFloat(minPrice));
    if (maxPrice) results = results.filter(p => p.price <= parseFloat(maxPrice));
    if (bedrooms) results = results.filter(p => p.bedrooms >= parseInt(bedrooms));

    // Sort
    results.sort((a, b) => {
      const valA = a[sortBy];
      const valB = b[sortBy];
      return order === 'desc'
        ? (valB > valA ? 1 : -1)
        : (valA > valB ? 1 : -1);
    });

    // Paginate
    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 50);
    const total = results.length;
    const paginated = results.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.status(200).json({
      data: paginated,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/properties/:id
 */
const getPropertyById = async (req, res, next) => {
  try {
    const property = properties.get(req.params.id);
    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }
    res.status(200).json({ data: property });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/properties
 */
const createProperty = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const property = {
      id: uuidv4(),
      ...req.body,
      agentId: req.user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    properties.set(property.id, property);
    logger.info(`Property created: ${property.id} by agent ${req.user.id}`);

    res.status(201).json({ message: 'Property created successfully', data: property });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/v1/properties/:id
 */
const updateProperty = async (req, res, next) => {
  try {
    const property = properties.get(req.params.id);
    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }

    // Only the listing agent or admin can update
    if (req.user.role !== 'admin' && property.agentId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this property.' });
    }

    const updated = {
      ...property,
      ...req.body,
      id: property.id,         // Prevent ID override
      agentId: property.agentId, // Prevent agent reassignment
      updatedAt: new Date().toISOString(),
    };

    properties.set(property.id, updated);
    res.status(200).json({ message: 'Property updated', data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/properties/:id/status
 */
const updatePropertyStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['for_sale', 'for_rent', 'sold', 'rented'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const property = properties.get(req.params.id);
    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }

    property.status = status;
    property.updatedAt = new Date().toISOString();
    properties.set(property.id, property);

    res.status(200).json({ message: 'Status updated', data: property });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/v1/properties/:id
 */
const deleteProperty = async (req, res, next) => {
  try {
    const property = properties.get(req.params.id);
    if (!property) {
      return res.status(404).json({ error: 'Property not found.' });
    }

    properties.delete(req.params.id);
    logger.info(`Property deleted: ${req.params.id} by admin ${req.user.id}`);

    res.status(200).json({ message: 'Property deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllProperties,
  getPropertyById,
  createProperty,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
};

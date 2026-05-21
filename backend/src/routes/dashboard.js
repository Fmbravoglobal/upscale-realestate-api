const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/v1/dashboard/stats (Admin only)
router.get('/stats', authenticate, authorize('admin', 'agent'), async (req, res, next) => {
  try {
    // In production, aggregate from DB. For demo, return mock analytics.
    const stats = {
      properties: {
        total: 248,
        forSale: 112,
        forRent: 87,
        sold: 34,
        rented: 15,
      },
      leads: {
        total: 1423,
        new: 87,
        contacted: 312,
        qualified: 198,
        converted: 826,
      },
      revenue: {
        totalCommissions: 2847500,
        thisMonth: 245000,
        lastMonth: 198500,
        growth: '+23.4%',
      },
      topProperties: [
        { id: '1', title: 'Luxury Downtown Condo', views: 1247, leads: 23 },
        { id: '2', title: 'Modern Office Space', views: 892, leads: 15 },
        { id: '3', title: 'Suburban Family Home', views: 734, leads: 19 },
      ],
      recentActivity: [
        { type: 'lead', message: 'New lead: John Smith interested in condo', time: '2 min ago' },
        { type: 'property', message: 'Property #142 marked as sold', time: '15 min ago' },
        { type: 'user', message: 'New agent registered: Sarah Johnson', time: '1 hour ago' },
      ],
      timestamp: new Date().toISOString(),
    };

    res.status(200).json({ data: stats });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

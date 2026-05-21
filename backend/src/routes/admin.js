const express = require('express');
const router = express.Router();
const { query, get } = require('../db');
const { requireAuth, requireRole } = require('../middleware');

router.get('/campaigns', requireAuth, requireRole('admin'), (req, res) => {
  const campaigns = query('SELECT * FROM campaigns ORDER BY created_at DESC');
  const enriched = campaigns.map(c => {
    const enrollments = query(
      `SELECT e.id, e.driver_id, e.enrolled_at, u.name as driver_name
       FROM enrollments e JOIN users u ON u.id = e.driver_id
       WHERE e.campaign_id = ?`,
      [c.id]
    );
    const advertiser = get('SELECT name FROM users WHERE id = ?', [c.advertiser_id]);
    return {
      id: c.id,
      name: c.name,
      budget: c.budget,
      startDate: c.start_date,
      endDate: c.end_date,
      status: c.status,
      createdAt: c.created_at,
      advertiserId: c.advertiser_id,
      advertiserName: advertiser?.name || 'Unknown',
      enrollmentCount: enrollments.length,
      enrollments,
    };
  });
  res.json({ campaigns: enriched });
});

router.get('/users', requireAuth, requireRole('admin'), (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const users = query('SELECT * FROM users ORDER BY role');
  const enriched = users.map(u => {
    let extra = {};
    if (u.role === 'driver') {
      const active = get(
        `SELECT e.campaign_id, c.name as campaign_name, c.end_date
         FROM enrollments e JOIN campaigns c ON c.id = e.campaign_id
         WHERE e.driver_id = ? AND c.end_date >= ?`,
        [u.id, today]
      );
      extra.activeCampaign = active || null;
    }
    if (u.role === 'advertiser') {
      const row = get('SELECT COUNT(*) as cnt FROM campaigns WHERE advertiser_id = ?', [u.id]);
      extra.campaignCount = row?.cnt || 0;
    }
    return { ...u, ...extra };
  });
  res.json({ users: enriched });
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query, run, get } = require('../db');
const { requireAuth, requireRole } = require('../middleware');

function formatCampaign(c) {
  return {
    id: c.id,
    advertiserId: c.advertiser_id,
    name: c.name,
    budget: c.budget,
    startDate: c.start_date,
    endDate: c.end_date,
    status: c.status,
    createdAt: c.created_at,
    geofenceLat: c.geofence_lat ?? null,
    geofenceLng: c.geofence_lng ?? null,
    geofenceRadius: c.geofence_radius ?? 1000,
  };
}

// POST /api/campaigns
router.post('/', requireAuth, requireRole('advertiser'), (req, res) => {
  const { name, budget, startDate, endDate } = req.body;
  if (!name || !budget || !startDate || !endDate)
    return res.status(400).json({ error: 'name, budget, startDate, endDate are required' });
  if (isNaN(Number(budget)) || Number(budget) <= 0)
    return res.status(400).json({ error: 'budget must be a positive number' });
  if (new Date(endDate) <= new Date(startDate))
    return res.status(400).json({ error: 'endDate must be after startDate' });

  const id = uuidv4();
  run(
    `INSERT INTO campaigns (id, advertiser_id, name, budget, start_date, end_date, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'active', datetime('now'))`,
    [id, req.user.id, name, Number(budget), startDate, endDate]
  );
  const campaign = get('SELECT * FROM campaigns WHERE id = ?', [id]);
  res.status(201).json(formatCampaign(campaign));
});

// GET /api/campaigns
router.get('/', requireAuth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  let campaigns;

  if (req.user.role === 'admin') {
    campaigns = query('SELECT * FROM campaigns ORDER BY created_at DESC');
  } else if (req.user.role === 'advertiser') {
    campaigns = query('SELECT * FROM campaigns WHERE advertiser_id = ? ORDER BY created_at DESC', [req.user.id]);
  } else {
    campaigns = query(
      `SELECT * FROM campaigns WHERE status = 'active' AND end_date >= ? ORDER BY start_date ASC`,
      [today]
    );
  }

  if (req.user.role === 'driver') {
    const enrolled = get(
      `SELECT e.campaign_id FROM enrollments e
       JOIN campaigns c ON c.id = e.campaign_id
       WHERE e.driver_id = ? AND c.end_date >= ?`,
      [req.user.id, today]
    );
    return res.json({ campaigns: campaigns.map(formatCampaign), enrolledCampaignId: enrolled?.campaign_id || null });
  }

  res.json({ campaigns: campaigns.map(formatCampaign) });
});

// GET /api/campaigns/:id
router.get('/:id', requireAuth, (req, res) => {
  const campaign = get('SELECT * FROM campaigns WHERE id = ?', [req.params.id]);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (req.user.role === 'advertiser' && campaign.advertiser_id !== req.user.id)
    return res.status(403).json({ error: 'Not your campaign' });

  const enrollments = query(
    `SELECT e.id, e.driver_id, e.enrolled_at, u.name as driver_name
     FROM enrollments e JOIN users u ON u.id = e.driver_id
     WHERE e.campaign_id = ?`,
    [req.params.id]
  );
  res.json({ ...formatCampaign(campaign), enrollments });
});

// POST /api/campaigns/:id/enroll
router.post('/:id/enroll', requireAuth, requireRole('driver'), (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const campaign = get('SELECT * FROM campaigns WHERE id = ?', [req.params.id]);

  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (campaign.status !== 'active') return res.status(400).json({ error: 'Campaign is not active' });
  if (campaign.end_date < today) return res.status(400).json({ error: 'Campaign has already ended' });
  if (campaign.start_date > today) return res.status(400).json({ error: 'Campaign has not started yet' });

  const existing = get('SELECT * FROM enrollments WHERE driver_id = ? AND campaign_id = ?', [req.user.id, req.params.id]);
  if (existing) return res.status(409).json({ error: 'Already enrolled in this campaign' });

  const activeEnrollment = get(
    `SELECT e.*, c.name as campaign_name, c.end_date
     FROM enrollments e JOIN campaigns c ON c.id = e.campaign_id
     WHERE e.driver_id = ? AND c.end_date >= ?`,
    [req.user.id, today]
  );
  if (activeEnrollment) {
    return res.status(409).json({
      error: `Already enrolled in an active campaign: "${activeEnrollment.campaign_name}" (ends ${activeEnrollment.end_date})`
    });
  }

  run('INSERT INTO enrollments (id, driver_id, campaign_id, enrolled_at) VALUES (?, ?, ?, datetime(\'now\'))',
    [uuidv4(), req.user.id, req.params.id]);
  res.status(201).json({ message: 'Successfully enrolled', campaignId: req.params.id });
});

// PATCH /api/campaigns/:id
router.patch('/:id', requireAuth, (req, res) => {
  const campaign = get('SELECT * FROM campaigns WHERE id = ?', [req.params.id]);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (req.user.role === 'driver') return res.status(403).json({ error: 'Drivers cannot edit campaigns' });
  if (req.user.role === 'advertiser' && campaign.advertiser_id !== req.user.id)
    return res.status(403).json({ error: 'Not your campaign' });

  const { name, budget, startDate, endDate, status, geofenceLat, geofenceLng, geofenceRadius } = req.body;
  const updates = {};

  if (name !== undefined) updates.name = name;
  if (budget !== undefined) {
    if (isNaN(Number(budget)) || Number(budget) <= 0)
      return res.status(400).json({ error: 'budget must be a positive number' });
    updates.budget = Number(budget);
  }
  if (startDate !== undefined) updates.start_date = startDate;
  if (endDate !== undefined) updates.end_date = endDate;
  if (status !== undefined) updates.status = status;
  if (geofenceLat !== undefined) updates.geofence_lat = geofenceLat !== null ? Number(geofenceLat) : null;
  if (geofenceLng !== undefined) updates.geofence_lng = geofenceLng !== null ? Number(geofenceLng) : null;
  if (geofenceRadius !== undefined) updates.geofence_radius = geofenceRadius !== null ? Number(geofenceRadius) : null;

  const effectiveStart = updates.start_date || campaign.start_date;
  const effectiveEnd = updates.end_date || campaign.end_date;
  if (new Date(effectiveEnd) <= new Date(effectiveStart))
    return res.status(400).json({ error: 'endDate must be after startDate' });

  if (Object.keys(updates).length > 0) {
    const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    run(`UPDATE campaigns SET ${setClauses} WHERE id = ?`, [...Object.values(updates), req.params.id]);
  }

  const updated = get('SELECT * FROM campaigns WHERE id = ?', [req.params.id]);
  res.json(formatCampaign(updated));
});

// DELETE /api/campaigns/:id/enroll
router.delete('/:id/enroll', requireAuth, requireRole('driver'), (req, res) => {
  const enrollment = get('SELECT * FROM enrollments WHERE driver_id = ? AND campaign_id = ?', [req.user.id, req.params.id]);
  if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });
  run('DELETE FROM enrollments WHERE id = ?', [enrollment.id]);
  res.json({ message: 'Successfully unenrolled' });
});

module.exports = router;

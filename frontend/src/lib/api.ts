const BASE = '/api';

export type Role = 'advertiser' | 'driver' | 'admin';

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface Campaign {
  id: string;
  advertiserId: string;
  name: string;
  budget: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'paused' | 'completed';
  createdAt: string;
  geofenceLat: number | null;
  geofenceLng: number | null;
  geofenceRadius: number;
  enrollments?: Enrollment[];
  advertiserName?: string;
  enrollmentCount?: number;
}

export interface Enrollment {
  id: string;
  driver_id: string;
  driver_name: string;
  enrolled_at: string;
}

async function apiFetch(path: string, userId: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': userId,
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  getCampaigns: (userId: string) => apiFetch('/campaigns', userId),
  getCampaign: (userId: string, id: string) => apiFetch(`/campaigns/${id}`, userId),
  createCampaign: (userId: string, body: { name: string; budget: number; startDate: string; endDate: string }) =>
    apiFetch('/campaigns', userId, { method: 'POST', body: JSON.stringify(body) }),
  enroll: (userId: string, campaignId: string) =>
    apiFetch(`/campaigns/${campaignId}/enroll`, userId, { method: 'POST' }),
  unenroll: (userId: string, campaignId: string) =>
    apiFetch(`/campaigns/${campaignId}/enroll`, userId, { method: 'DELETE' }),
  updateCampaign: (userId: string, id: string, body: Partial<{
    name: string; budget: number; startDate: string; endDate: string;
    status: string; geofenceLat: number | null; geofenceLng: number | null; geofenceRadius: number;
  }>) => apiFetch(`/campaigns/${id}`, userId, { method: 'PATCH', body: JSON.stringify(body) }),
  adminGetCampaigns: (userId: string) => apiFetch('/admin/campaigns', userId),
  adminGetUsers: (userId: string) => apiFetch('/admin/users', userId),
};

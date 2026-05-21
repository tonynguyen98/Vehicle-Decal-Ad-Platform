'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, Campaign } from '@/lib/api';
import Nav from '@/components/Nav';
import styles from './page.module.css';

interface AdminUser {
  id: string; name: string; role: string;
  activeCampaign?: { campaign_id: string; campaign_name: string; end_date: string } | null;
  campaignCount?: number;
}

export default function AdminPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tab, setTab] = useState<'campaigns' | 'users'>('campaigns');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const uid = localStorage.getItem('userId') || '';
    const role = localStorage.getItem('userRole') || '';
    if (!uid || role !== 'admin') { router.push('/'); return; }
    Promise.all([api.adminGetCampaigns(uid), api.adminGetUsers(uid)])
      .then(([cData, uData]) => { setCampaigns(cData.campaigns); setUsers(uData.users); })
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const stats = {
    total: campaigns.length,
    active: campaigns.filter(c => c.status === 'active' && (c.endDate ?? '') >= today).length,
    drivers: users.filter(u => u.role === 'driver').length,
    advertisers: users.filter(u => u.role === 'advertiser').length,
    enrollments: campaigns.reduce((s, c) => s + (c.enrollmentCount || 0), 0),
  };

  return (
    <>
      <Nav />
      <div className={styles.page}>
        <h1>Admin Dashboard</h1>
        <div className={styles.stats}>
          {[
            { label: 'Total Campaigns', val: stats.total },
            { label: 'Active Now', val: stats.active, accent: 'green' },
            { label: 'Advertisers', val: stats.advertisers, accent: 'purple' },
            { label: 'Drivers', val: stats.drivers, accent: 'green' },
            { label: 'Total Enrollments', val: stats.enrollments, accent: 'yellow' },
          ].map(s => (
            <div key={s.label} className={styles.stat} data-accent={s.accent}>
              <div className={styles.statVal}>{s.val}</div>
              <div className={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>

        <div className={styles.tabs}>
          <button className={tab === 'campaigns' ? styles.active : ''} onClick={() => setTab('campaigns')}>Campaigns</button>
          <button className={tab === 'users' ? styles.active : ''} onClick={() => setTab('users')}>Users</button>
        </div>

        {loading ? <div className={styles.loading}>Loading…</div> : (
          <div className={styles.table}>
            {tab === 'campaigns' ? (
              <>
                <div className={styles.theadCamp}>
                  <span>Name</span><span>Advertiser</span><span>Budget</span><span>Dates</span><span>Status</span><span>Drivers</span>
                </div>
                {campaigns.map(c => {
                  const st = (c.endDate ?? '') < today ? 'expired' : c.status;
                  return (
                    <div key={c.id} className={styles.trowCamp} onClick={() => router.push(`/campaigns/${c.id}`)}>
                      <span className={styles.campName}>{c.name}</span>
                      <span className={styles.mono}>{(c as any).advertiserName}</span>
                      <span>${c.budget?.toLocaleString()}</span>
                      <span className={styles.mono}>{c.startDate} → {c.endDate}</span>
                      <span><span className={`${styles.badge} ${styles[st]}`}>{st}</span></span>
                      <span className={styles.count}>{c.enrollmentCount}</span>
                    </div>
                  );
                })}
              </>
            ) : (
              <>
                <div className={styles.theadUser}>
                  <span>Name</span><span>ID</span><span>Role</span><span>Details</span>
                </div>
                {users.map(u => (
                  <div key={u.id} className={styles.trowUser}>
                    <span className={styles.campName}>{u.name}</span>
                    <span className={styles.mono}>{u.id}</span>
                    <span><span className={`${styles.badge} ${styles[u.role]}`}>{u.role}</span></span>
                    <span className={styles.mono}>
                      {u.role === 'driver'
                        ? u.activeCampaign ? `📢 ${u.activeCampaign.campaign_name}` : '— no active campaign'
                        : u.role === 'advertiser' ? `${u.campaignCount} campaign(s)` : '—'}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

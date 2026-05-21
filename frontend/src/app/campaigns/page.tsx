'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, Campaign } from '@/lib/api';
import Nav from '@/components/Nav';
import styles from './page.module.css';

export default function CampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [enrolledId, setEnrolledId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    const uid = localStorage.getItem('userId') || '';
    const r = localStorage.getItem('userRole') || '';
    if (!uid) { router.push('/'); return; }
    setUserId(uid);
    setRole(r);
    load(uid);
  }, []);

  async function load(uid: string) {
    try {
      setLoading(true);
      const data = await api.getCampaigns(uid);
      setCampaigns(data.campaigns);
      setEnrolledId(data.enrolledCampaignId || null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleEnroll(campaignId: string) {
    try {
      setActionMsg('');
      await api.enroll(userId, campaignId);
      setActionMsg('✓ Enrolled successfully!');
      load(userId);
    } catch (e: any) {
      setActionMsg(`✗ ${e.message}`);
    }
  }

  async function handleUnenroll(campaignId: string) {
    try {
      setActionMsg('');
      await api.unenroll(userId, campaignId);
      setActionMsg('✓ Unenrolled.');
      load(userId);
    } catch (e: any) {
      setActionMsg(`✗ ${e.message}`);
    }
  }

  function statusColor(c: Campaign) {
    const today = new Date().toISOString().split('T')[0];
    if (c.endDate < today) return 'expired';
    if (c.status === 'active') return 'active';
    return c.status;
  }

  return (
    <>
      <Nav />
      <div className={styles.page}>
        <div className={styles.header}>
          <div>
            <h1>{role === 'advertiser' ? 'My Campaigns' : 'Browse Campaigns'}</h1>
            <p className={styles.sub}>
              {role === 'driver'
                ? enrolledId
                  ? '🟢 You are enrolled in an active campaign'
                  : '⚪ You are not enrolled in any campaign'
                : `${campaigns.length} campaign${campaigns.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          {role === 'advertiser' && (
            <button className={styles.newBtn} onClick={() => router.push('/campaigns/new')}>
              + New Campaign
            </button>
          )}
        </div>

        {actionMsg && (
          <div className={`${styles.toast} ${actionMsg.startsWith('✗') ? styles.error : styles.success}`}>
            {actionMsg}
          </div>
        )}

        {loading ? (
          <div className={styles.loading}>Loading campaigns…</div>
        ) : error ? (
          <div className={styles.errorMsg}>{error}</div>
        ) : campaigns.length === 0 ? (
          <div className={styles.empty}>
            {role === 'advertiser' ? 'No campaigns yet. Create your first one!' : 'No active campaigns available.'}
          </div>
        ) : (
          <div className={styles.grid}>
            {campaigns.map(c => {
              const isEnrolled = c.id === enrolledId;
              const st = statusColor(c);
              return (
                <div
                  key={c.id}
                  className={`${styles.card} ${isEnrolled ? styles.enrolled : ''}`}
                  onClick={() => router.push(`/campaigns/${c.id}`)}
                >
                  <div className={styles.cardTop}>
                    <span className={`${styles.status} ${styles[st]}`}>{st}</span>
                    {isEnrolled && <span className={styles.enrolledBadge}>YOUR CAMPAIGN</span>}
                  </div>
                  <h2 className={styles.cardTitle}>{c.name}</h2>
                  <div className={styles.cardMeta}>
                    <div className={styles.metaItem}>
                      <span className={styles.metaLabel}>Budget</span>
                      <span className={styles.metaValue}>${c.budget.toLocaleString()}</span>
                    </div>
                    <div className={styles.metaItem}>
                      <span className={styles.metaLabel}>Start</span>
                      <span className={styles.metaValue}>{c.startDate}</span>
                    </div>
                    <div className={styles.metaItem}>
                      <span className={styles.metaLabel}>End</span>
                      <span className={styles.metaValue}>{c.endDate}</span>
                    </div>
                  </div>

                  {role === 'driver' && (
                    <div className={styles.cardAction} onClick={e => e.stopPropagation()}>
                      {isEnrolled ? (
                        <button className={styles.unenrollBtn} onClick={() => handleUnenroll(c.id)}>
                          Leave Campaign
                        </button>
                      ) : (
                        <button
                          className={styles.enrollBtn}
                          onClick={() => handleEnroll(c.id)}
                          disabled={!!enrolledId && !isEnrolled}
                        >
                          {enrolledId && !isEnrolled ? 'Already in a campaign' : 'Join Campaign'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Nav from '@/components/Nav';
import styles from './page.module.css';

export default function NewCampaign() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [form, setForm] = useState({ name: '', budget: '', startDate: '', endDate: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const uid = localStorage.getItem('userId') || '';
    const role = localStorage.getItem('userRole') || '';
    if (!uid || role !== 'advertiser') { router.push('/'); return; }
    setUserId(uid);
    // Default dates
    const today = new Date().toISOString().split('T')[0];
    const future = new Date(Date.now() + 30 * 864e5).toISOString().split('T')[0];
    setForm(f => ({ ...f, startDate: today, endDate: future }));
  }, []);

  async function submit() {
    if (!form.name || !form.budget || !form.startDate || !form.endDate) {
      setError('All fields are required'); return;
    }
    try {
      setLoading(true);
      setError('');
      const c = await api.createCampaign(userId, {
        name: form.name,
        budget: Number(form.budget),
        startDate: form.startDate,
        endDate: form.endDate,
      });
      router.push(`/campaigns/${c.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Nav />
      <div className={styles.page}>
        <button className={styles.back} onClick={() => router.back()}>← Back</button>
        <h1>New Campaign</h1>
        <p className={styles.sub}>Fill in the details to launch a new ad campaign.</p>

        <div className={styles.form}>
          <div className={styles.field}>
            <label>Campaign Name</label>
            <input
              placeholder="e.g. Summer Road Trip Campaign"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className={styles.field}>
            <label>Budget ($)</label>
            <input
              type="number"
              placeholder="e.g. 5000"
              value={form.budget}
              onChange={e => setForm({ ...form, budget: e.target.value })}
            />
          </div>
          <div className={styles.row}>
            <div className={styles.field}>
              <label>Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={e => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label>End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={e => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button className={styles.submit} onClick={submit} disabled={loading}>
            {loading ? 'Creating…' : 'Create Campaign'}
          </button>
        </div>
      </div>
    </>
  );
}

'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { api, Campaign } from '@/lib/api';
import Nav from '@/components/Nav';
import styles from './page.module.css';

const GeofenceMap = dynamic(() => import('@/components/GeofenceMap'), { ssr: false });

const HERO_KEY = (id: string) => `campaign_hero_${id}`;

interface EditForm {
  name: string;
  budget: string;
  startDate: string;
  endDate: string;
  status: string;
  geofenceLat: number | null;
  geofenceLng: number | null;
  geofenceRadius: string;
}

export default function CampaignDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('');

  // Hero image
  const [heroUrl, setHeroUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    const uid = localStorage.getItem('userId') || '';
    const r = localStorage.getItem('userRole') || '';
    if (!uid) { router.push('/'); return; }
    setUserId(uid);
    setRole(r);
    api.getCampaign(uid, id)
      .then(c => {
        setCampaign(c);
        setHeroUrl(localStorage.getItem(HERO_KEY(id)));
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  function startEdit() {
    if (!campaign) return;
    setEditForm({
      name: campaign.name,
      budget: String(campaign.budget),
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      status: campaign.status,
      geofenceLat: campaign.geofenceLat,
      geofenceLng: campaign.geofenceLng,
      geofenceRadius: String(+(campaign.geofenceRadius / 1609.344).toFixed(2)),
    });
    setSaveError('');
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setEditForm(null);
    setSaveError('');
  }

  async function saveEdit() {
    if (!editForm || !campaign) return;
    setSaving(true);
    setSaveError('');
    try {
      const updated = await api.updateCampaign(userId, campaign.id, {
        name: editForm.name,
        budget: Number(editForm.budget),
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        status: editForm.status,
        geofenceLat: editForm.geofenceLat,
        geofenceLng: editForm.geofenceLng,
        geofenceRadius: Math.round(Number(editForm.geofenceRadius) * 1609.344),
      });
      setCampaign(updated);
      setEditing(false);
      setEditForm(null);
    } catch (e: any) {
      setSaveError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function handleHeroUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string;
      localStorage.setItem(HERO_KEY(id), dataUrl);
      setHeroUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function removeHero() {
    localStorage.removeItem(HERO_KEY(id));
    setHeroUrl(null);
  }

  if (loading) return <><Nav /><div className={styles.center}>Loading…</div></>;
  if (error) return <><Nav /><div className={styles.center} style={{ color: 'var(--accent2)' }}>{error}</div></>;
  if (!campaign) return null;

  const today = new Date().toISOString().split('T')[0];
  const isExpired = campaign.endDate < today;
  const canEdit = role === 'admin' || role === 'advertiser';

  const geo = editing && editForm
    ? { lat: editForm.geofenceLat, lng: editForm.geofenceLng, radius: Math.round((Number(editForm.geofenceRadius) || 1) * 1609.344) }
    : { lat: campaign.geofenceLat, lng: campaign.geofenceLng, radius: campaign.geofenceRadius };

  return (
    <>
      <Nav />
      <div className={styles.page}>
        <div className={styles.topBar}>
          <button className={styles.back} onClick={() => router.back()}>← Back</button>
          {canEdit && !editing && (
            <button className={styles.editBtn} onClick={startEdit}>Edit Campaign</button>
          )}
          {editing && (
            <div className={styles.editActions}>
              <button className={styles.cancelBtn} onClick={cancelEdit} disabled={saving}>Cancel</button>
              <button className={styles.saveBtn} onClick={saveEdit} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>

        {/* Hero Image */}
        <div className={styles.heroSection}>
          {heroUrl ? (
            <div className={styles.heroWrap}>
              <img src={heroUrl} alt="Campaign hero" className={styles.heroImg} />
              {canEdit && (
                <div className={styles.heroOverlay}>
                  <button className={styles.heroBtn} onClick={() => fileRef.current?.click()}>Replace</button>
                  <button className={styles.heroBtn} onClick={removeHero}>Remove</button>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.heroEmpty}>
              <p>No hero image</p>
              {canEdit && (
                <button className={styles.uploadBtn} onClick={() => fileRef.current?.click()}>
                  Upload Hero Image
                </button>
              )}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleHeroUpload}
          />
        </div>

        {/* Header */}
        <div className={styles.header}>
          <div>
            <span className={`${styles.status} ${styles[isExpired ? 'expired' : campaign.status]}`}>
              {isExpired ? 'expired' : campaign.status}
            </span>
            {editing && editForm ? (
              <input
                className={styles.editTitle}
                value={editForm.name}
                onChange={e => setEditForm({ ...editForm, name: e.target.value })}
              />
            ) : (
              <h1>{campaign.name}</h1>
            )}
            <p className={styles.id}>ID: {campaign.id}</p>
          </div>
          <div className={styles.budgetBlock}>
            {editing && editForm ? (
              <div className={styles.budgetEdit}>
                <span className={styles.budgetSymbol}>$</span>
                <input
                  type="number"
                  className={styles.budgetInput}
                  value={editForm.budget}
                  onChange={e => setEditForm({ ...editForm, budget: e.target.value })}
                />
              </div>
            ) : (
              <div className={styles.budget}>${campaign.budget.toLocaleString()}</div>
            )}
          </div>
        </div>

        {/* Meta */}
        <div className={styles.meta}>
          <div className={styles.metaCard}>
            <span className={styles.metaLabel}>Start Date</span>
            {editing && editForm ? (
              <input type="date" className={styles.metaInput} value={editForm.startDate}
                onChange={e => setEditForm({ ...editForm, startDate: e.target.value })} />
            ) : (
              <span className={styles.metaVal}>{campaign.startDate}</span>
            )}
          </div>
          <div className={styles.metaCard}>
            <span className={styles.metaLabel}>End Date</span>
            {editing && editForm ? (
              <input type="date" className={styles.metaInput} value={editForm.endDate}
                onChange={e => setEditForm({ ...editForm, endDate: e.target.value })} />
            ) : (
              <span className={styles.metaVal}>{campaign.endDate}</span>
            )}
          </div>
          <div className={styles.metaCard}>
            <span className={styles.metaLabel}>Status</span>
            {editing && editForm ? (
              <select className={styles.metaInput} value={editForm.status}
                onChange={e => setEditForm({ ...editForm, status: e.target.value })}>
                <option value="active">active</option>
                <option value="paused">paused</option>
                <option value="completed">completed</option>
              </select>
            ) : (
              <span className={styles.metaVal}>{campaign.status}</span>
            )}
          </div>
          <div className={styles.metaCard}>
            <span className={styles.metaLabel}>Advertiser ID</span>
            <span className={styles.metaVal}>{campaign.advertiserId}</span>
          </div>
          <div className={styles.metaCard}>
            <span className={styles.metaLabel}>Created</span>
            <span className={styles.metaVal}>{campaign.createdAt?.split('T')[0]}</span>
          </div>
        </div>

        {/* Geofence */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2>Geofence</h2>
            {editing && editForm && (
              <div className={styles.radiusRow}>
                <span className={styles.radiusLabel}>Radius (mi)</span>
                <input
                  type="number"
                  className={styles.radiusInput}
                  value={editForm.geofenceRadius}
                  min={0.1}
                  step={0.1}
                  onChange={e => setEditForm({ ...editForm, geofenceRadius: e.target.value })}
                />
                {editForm.geofenceLat != null && (
                  <button className={styles.clearGeo} onClick={() =>
                    setEditForm({ ...editForm, geofenceLat: null, geofenceLng: null })}>
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
          {editing && (
            <p className={styles.mapHint}>Click on the map to set the geofence center.</p>
          )}
          {!editing && geo.lat == null && (
            <p className={styles.none}>No geofence set.</p>
          )}
          <div className={styles.mapWrap}>
            <GeofenceMap
              lat={geo.lat}
              lng={geo.lng}
              radius={geo.radius}
              editable={editing}
              onPositionChange={(lat, lng) => {
                if (editForm) setEditForm({ ...editForm, geofenceLat: lat, geofenceLng: lng });
              }}
            />
          </div>
          {geo.lat != null && (
            <p className={styles.geoCoords}>
              {geo.lat.toFixed(5)}, {geo.lng!.toFixed(5)} · {editing && editForm ? editForm.geofenceRadius : (campaign.geofenceRadius / 1609.344).toFixed(2)} mi radius
            </p>
          )}
        </div>

        {saveError && <div className={styles.saveError}>{saveError}</div>}

        {/* Enrolled Drivers */}
        {(role === 'advertiser' || role === 'admin') && campaign.enrollments && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Enrolled Drivers <span>{campaign.enrollments.length}</span>
            </h2>
            {campaign.enrollments.length === 0 ? (
              <p className={styles.none}>No drivers enrolled yet.</p>
            ) : (
              <div className={styles.driverList}>
                {campaign.enrollments.map(e => (
                  <div key={e.id} className={styles.driverRow}>
                    <div className={styles.driverAvatar}>{e.driver_name?.[0] || '?'}</div>
                    <div>
                      <div className={styles.driverName}>{e.driver_name}</div>
                      <div className={styles.driverMeta}>{e.driver_id} · Enrolled {e.enrolled_at?.split('T')[0]}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

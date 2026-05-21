'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

const TEST_USERS = [
  { id: 'adv-1', name: 'Nike Ads', role: 'advertiser', color: '#6c63ff' },
  { id: 'adv-2', name: 'Coca-Cola', role: 'advertiser', color: '#6c63ff' },
  { id: 'drv-1', name: 'Alex Rivera', role: 'driver', color: '#3ddc84' },
  { id: 'drv-2', name: 'Jordan Kim', role: 'driver', color: '#3ddc84' },
  { id: 'drv-3', name: 'Sam Patel', role: 'driver', color: '#3ddc84' },
  { id: 'admin-1', name: 'Platform Admin', role: 'admin', color: '#ffd166' },
];

export default function Home() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);

  function login(userId: string, role: string) {
    localStorage.setItem('userId', userId);
    localStorage.setItem('userRole', role);
    if (role === 'admin') router.push('/admin');
    else if (role === 'advertiser') router.push('/campaigns');
    else router.push('/campaigns');
  }

  const byRole: Record<string, typeof TEST_USERS> = {
    advertiser: TEST_USERS.filter(u => u.role === 'advertiser'),
    driver: TEST_USERS.filter(u => u.role === 'driver'),
    admin: TEST_USERS.filter(u => u.role === 'admin'),
  };

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.badge}>AD PLATFORM</div>
        <h1 className={styles.title}>Campaign<br /><span>Network</span></h1>
        <p className={styles.sub}>Select a user to continue</p>
      </div>

      <div className={styles.groups}>
        {(['advertiser', 'driver', 'admin'] as const).map(role => (
          <div key={role} className={styles.group}>
            <div className={styles.groupLabel} data-role={role}>
              {role === 'advertiser' ? '📢 Advertisers' : role === 'driver' ? '🚗 Drivers' : '🛡 Admin'}
            </div>
            <div className={styles.cards}>
              {byRole[role].map(user => (
                <button
                  key={user.id}
                  className={`${styles.card} ${selected === user.id ? styles.active : ''}`}
                  onClick={() => { setSelected(user.id); login(user.id, user.role); }}
                  style={{ '--accent-color': user.color } as React.CSSProperties}
                >
                  <div className={styles.avatar}>{user.name[0]}</div>
                  <div>
                    <div className={styles.cardName}>{user.name}</div>
                    <div className={styles.cardId}>{user.id}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

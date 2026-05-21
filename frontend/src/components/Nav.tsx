'use client';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import styles from './Nav.module.css';

const USERS: Record<string, { name: string; role: string }> = {
  'adv-1': { name: 'Nike Ads', role: 'advertiser' },
  'adv-2': { name: 'Coca-Cola', role: 'advertiser' },
  'drv-1': { name: 'Alex Rivera', role: 'driver' },
  'drv-2': { name: 'Jordan Kim', role: 'driver' },
  'drv-3': { name: 'Sam Patel', role: 'driver' },
  'admin-1': { name: 'Platform Admin', role: 'admin' },
};

export default function Nav() {
  const router = useRouter();
  const pathname = usePathname();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    setUserId(localStorage.getItem('userId'));
  }, []);

  const user = userId ? USERS[userId] : null;

  function logout() {
    localStorage.removeItem('userId');
    localStorage.removeItem('userRole');
    router.push('/');
  }

  return (
    <nav className={styles.nav}>
      <div className={styles.logo} onClick={() => router.push('/')}>
        <span className={styles.logoIcon}>◈</span>
        <span>AdNet</span>
      </div>

      <div className={styles.links}>
        {user?.role === 'admin' && (
          <a href="/admin" className={pathname === '/admin' ? styles.active : ''}>Dashboard</a>
        )}
        {(user?.role === 'driver' || user?.role === 'advertiser') && (
          <a href="/campaigns" className={pathname.startsWith('/campaigns') ? styles.active : ''}>Campaigns</a>
        )}
        {user?.role === 'advertiser' && (
          <a href="/campaigns/new" className={pathname === '/campaigns/new' ? styles.active : ''}>+ New</a>
        )}
      </div>

      {user && (
        <div className={styles.user}>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user.name}</span>
            <span className={`${styles.roleTag} ${styles[user.role]}`}>{user.role}</span>
          </div>
          <button className={styles.logout} onClick={logout}>Sign out</button>
        </div>
      )}
    </nav>
  );
}

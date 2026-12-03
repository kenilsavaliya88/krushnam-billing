'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';

const NAV = [
  { href: '/', label: 'Dashboard', ic: '▦', match: (p) => p === '/' },
  { href: '/invoices/new', label: 'New Invoice', ic: '＋', match: (p) => p === '/invoices/new' },
  { href: '/invoices', label: 'Invoices & Old Bills', ic: '☰', match: (p) => p.startsWith('/invoices') && p !== '/invoices/new' },
  { href: '/customers', label: 'Customers', ic: '☺', match: (p) => p.startsWith('/customers') },
  { href: '/products', label: 'Products & Stock', ic: '▣', match: (p) => p.startsWith('/products') },
  { href: '/reports', label: 'Reports & GST', ic: '▤', match: (p) => p.startsWith('/reports') },
  { href: '/backup', label: 'Data & Backup', ic: '⛁', match: (p) => p.startsWith('/backup') },
  { href: '/settings', label: 'Settings', ic: '⚙', match: (p) => p.startsWith('/settings') },
];

export default function Sidebar() {
  const pathname = usePathname() || '/';
  const router = useRouter();

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  }

  return (
    <aside className="sidebar no-print">
      <div className="brand">
        <div className="brand-mark">KP</div>
        <div className="brand-name">Krushnam Polymer</div>
        <div className="brand-sub">Billing &amp; Invoicing</div>
      </div>
      <nav className="nav">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={n.match(pathname) ? 'active' : ''}>
            <span className="ic">{n.ic}</span>{n.label}
          </Link>
        ))}
      </nav>
      <div className="sidebar-foot">
        <b>✓ Saved in cloud database</b><br />
        <button onClick={logout}>Sign out</button>
      </div>
    </aside>
  );
}

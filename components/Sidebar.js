'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, FilePlus2, FileText, Users, Package,
  BarChart3, Database, Settings, LogOut, Plus, Check,
} from 'lucide-react';
import { api } from '@/lib/api-client';

const NAV = [
  { href: '/', label: 'Dashboard', Icon: LayoutDashboard, match: (p) => p === '/' },
  { href: '/invoices/new', label: 'New Invoice', Icon: FilePlus2, match: (p) => p === '/invoices/new' },
  { href: '/invoices', label: 'Invoices & Old Bills', Icon: FileText, match: (p) => p.startsWith('/invoices') && p !== '/invoices/new' },
  { href: '/customers', label: 'Customers', Icon: Users, match: (p) => p.startsWith('/customers') },
  { href: '/products', label: 'Products & Stock', Icon: Package, match: (p) => p.startsWith('/products') },
  { href: '/reports', label: 'Reports & GST', Icon: BarChart3, match: (p) => p.startsWith('/reports') },
  { href: '/backup', label: 'Data & Backup', Icon: Database, match: (p) => p.startsWith('/backup') },
  { href: '/settings', label: 'Settings', Icon: Settings, match: (p) => p.startsWith('/settings') },
];

export default function Sidebar() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [open, setOpen] = useState(false); // mobile drawer

  // close the drawer after every page change
  useEffect(() => { setOpen(false); }, [pathname]);
  // Esc closes it; page behind does not scroll while it is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  }

  const current = NAV.find((n) => n.match(pathname));

  return (
    <>
      {/* phone / small tablet top bar */}
      <header className="mobilebar no-print">
        <button className="menu-btn" aria-label="Open menu" aria-expanded={open} aria-controls="app-drawer" onClick={() => setOpen(true)}>
          <span /><span /><span />
        </button>
        <div className="mb-title">
          <img
            src="/logo.png"
            alt="Krushnam Polymer"
            className="mb-logo"
            style={{ height: 39, width: 32, background: 'white', borderRadius: 4, objectFit: 'contain', padding: 2, boxSizing: 'border-box', flexShrink: 0 }}
          />
          <span className="mb-text"><b>Krushnam Polymer</b><small>{current ? current.label : 'Billing'}</small></span>
        </div>
        <Link className="mb-new" href="/invoices/new"><Plus size={16} strokeWidth={2.5} /> New</Link>
      </header>
      {open && <div className="drawer-backdrop no-print" onClick={() => setOpen(false)} />}

      <aside id="app-drawer" className={'sidebar no-print' + (open ? ' open' : '')}>
        <button className="drawer-close" aria-label="Close menu" onClick={() => setOpen(false)}>&times;</button>
        <div className="brand">
          <div className="brand-row">
            <img src="/logo.png" alt="Krushnam Polymer" className="brand-logo" />
            <div className="brand-name">Krushnam<br />Polymer</div>
          </div>
          <div className="brand-sub">Billing &amp; Invoicing</div>
        </div>
        <nav className="nav">
          {NAV.map(({ href, label, Icon, match }) => (
            <Link key={href} href={href} className={match(pathname) ? 'active' : ''} onClick={() => setOpen(false)}>
              <span className="ic"><Icon size={18} strokeWidth={2} /></span>{label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <b style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Check size={14} strokeWidth={3} /> Saved in cloud database</b><br />
          <button onClick={logout} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><LogOut size={14} /> Sign out</button>
        </div>
      </aside>
    </>
  );
}

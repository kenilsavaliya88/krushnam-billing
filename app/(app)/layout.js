import Sidebar from '@/components/Sidebar';
import Providers from '@/components/Providers';

export default function AppLayout({ children }) {
  return (
    <Providers>
      <div className="app">
        <Sidebar />
        <main className="main">{children}</main>
      </div>
    </Providers>
  );
}

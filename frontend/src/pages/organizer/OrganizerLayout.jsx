import { Outlet, NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, CalendarPlus, List, QrCode, Wallet, BarChart3, Users } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import { Avatar } from '../../components/common/PageLoader';

const navItems = [
  { to: '/organizer-dashboard',           label: 'Overview',      icon: LayoutDashboard, end: true },
  { to: '/organizer-dashboard/events',    label: 'My Events',     icon: List },
  { to: '/organizer-dashboard/events/new',label: 'Create Event',  icon: CalendarPlus },
  { to: '/organizer-dashboard/check-in',  label: 'QR Check-in',   icon: QrCode },
  { to: '/organizer-dashboard/payouts',   label: 'Payouts',       icon: Wallet },
];

export default function OrganizerLayout() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#F5F4FF]">
      <Navbar />
      <div className="container-app pt-24 pb-12">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar ───────────────────────────── */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-[#ECEAF8] p-5 mb-4"
              style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[#ECEAF8]">
                <Avatar src={user?.avatar?.url} name={user?.name} size="lg" />
                <div className="min-w-0">
                  <p className="font-black text-[#1A1A2E] truncate text-sm">{user?.name}</p>
                  <p className="text-xs text-[#9B9BB5] truncate mt-0.5">{user?.email}</p>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-50 text-purple-700 mt-1.5">
                    Organizer
                  </span>
                </div>
              </div>
              <nav className="space-y-0.5">
                {navItems.map(({ to, label, icon: Icon, end }) => (
                  <NavLink key={to} to={to} end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? 'bg-[#6C47FF] text-white shadow-lg shadow-[#6C47FF]/25'
                          : 'text-[#6B6B8A] hover:bg-[#F5F4FF] hover:text-[#1A1A2E]'
                      }`
                    }>
                    <Icon size={16} />{label}
                  </NavLink>
                ))}
              </nav>
            </div>
          </aside>

          {/* ── Main Content ───────────────────────── */}
          <main className="flex-1 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, CheckSquare, Calendar, Wallet, Star, Shield } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import useAuthStore from '../../store/authStore';
import { Avatar } from '../../components/common/PageLoader';

const navItems = [
  { to: '/admin',                        label: 'Overview',      icon: LayoutDashboard, end: true },
  { to: '/admin/users',                  label: 'Users',          icon: Users },
  { to: '/admin/organizer-applications', label: 'Applications',  icon: CheckSquare },
  { to: '/admin/events',                 label: 'Events',         icon: Calendar },
  { to: '/admin/payouts',                label: 'Payouts',        icon: Wallet },
  { to: '/admin/reviews',                label: 'Reviews',        icon: Star },
];

export default function AdminLayout() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#F5F4FF]">
      <Navbar />
      <div className="container-app pt-24 pb-12">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar ───────────────────────────── */}
          <aside className="lg:w-56 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-[#ECEAF8] p-4 mb-4"
              style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
              {/* Admin badge */}
              <div className="flex items-center gap-2.5 px-3 py-2.5 mb-3 bg-[#F0ECFF] rounded-xl">
                <div className="w-7 h-7 rounded-lg bg-[#6C47FF] flex items-center justify-center flex-shrink-0">
                  <Shield size={13} className="text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-[#6C47FF]">Admin Panel</p>
                  <p className="text-[10px] text-[#9B9BB5] truncate">{user?.name}</p>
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
                    <Icon size={15} />{label}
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
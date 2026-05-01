import { Outlet, NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, Calendar, Heart, Bell, User, ChevronRight, Zap } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import { Avatar } from '../../components/common/PageLoader';

const navItems = [
  { to: '/dashboard',              label: 'Overview',       icon: LayoutDashboard, end: true },
  { to: '/dashboard/bookings',     label: 'My Bookings',    icon: Calendar },
  { to: '/dashboard/saved',        label: 'Saved Events',   icon: Heart },
  { to: '/dashboard/notifications',label: 'Notifications',  icon: Bell },
  { to: '/dashboard/profile',      label: 'Profile',        icon: User },
];

export default function AttendeeLayout() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#F5F4FF]">
      <Navbar />
      <div className="container-app pt-24 pb-12">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar ───────────────────────────── */}
          <aside className="lg:w-64 flex-shrink-0">
            {/* User card */}
            <div className="bg-white rounded-2xl border border-[#ECEAF8] p-5 mb-4"
              style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[#ECEAF8]">
                <Avatar src={user?.avatar?.url} name={user?.name} size="lg" />
                <div className="min-w-0">
                  <p className="font-black text-[#1A1A2E] truncate text-sm">{user?.name}</p>
                  <p className="text-xs text-[#9B9BB5] truncate mt-0.5">{user?.email}</p>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-[#F0ECFF] text-[#6C47FF] mt-1.5 capitalize">
                    {user?.role}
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
                    <Icon size={16} />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Become organizer CTA */}
            {user?.role === 'attendee' && (
              <div className="relative bg-gradient-to-br from-[#6C47FF] to-[#4824DC] rounded-2xl p-5 text-white overflow-hidden">
                <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/5" />
                <div className="absolute -bottom-6 -left-2 w-24 h-24 rounded-full bg-white/5" />
                <div className="relative">
                  <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                    <Zap size={16} className="text-white fill-white" />
                  </div>
                  <p className="font-black text-sm mb-1">Host Your Event</p>
                  <p className="text-white/70 text-xs leading-relaxed mb-3">
                    List events and sell tickets to thousands of locals
                  </p>
                  <Link to="/dashboard/become-organizer"
                    className="inline-flex items-center gap-1 text-xs font-black bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg transition-colors">
                    Apply Now <ChevronRight size={12} />
                  </Link>
                </div>
              </div>
            )}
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
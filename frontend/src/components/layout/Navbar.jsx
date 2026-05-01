import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Bell, ChevronDown, LogOut, Heart,
  LayoutDashboard, X, Menu, Zap, Ticket,
  Shield, Settings, Calendar
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useNotificationStore from '../../store/notificationStore';
import { getInitials } from '../../utils';

export default function Navbar() {
  const [scrolled, setScrolled]       = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [searchOpen, setSearchOpen]   = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen]     = useState(false);
  const [searchQ, setSearchQ]         = useState('');

  const profileRef = useRef(null);
  const notifRef   = useRef(null);
  const navigate   = useNavigate();
  const location   = useLocation();

  const { user, isAuthenticated, logout } = useAuthStore();
  const { unreadCount, notifications, fetchNotifications, markAllRead } = useNotificationStore();

  const isLanding = location.pathname === '/';

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => {
    if (isAuthenticated) fetchNotifications();
  }, [isAuthenticated]);

  useEffect(() => {
    const fn = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (notifRef.current   && !notifRef.current.contains(e.target))   setNotifOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQ.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQ.trim())}`);
      setSearchOpen(false);
      setSearchQ('');
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/');
  };

  const dashLink = () => {
    if (!user) return '/dashboard';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'organizer') return '/organizer-dashboard';
    return '/dashboard';
  };

  const solid = scrolled || !isLanding || mobileOpen;
  const navBg = solid ? 'bg-white/98 backdrop-blur-xl border-b border-[#ECEAF8] shadow-sm' : 'bg-transparent';

  return (
    <>
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${navBg}`}>
        <div className="container-app">
          <div className="flex items-center h-16 gap-3">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 group">
              <div className="relative">
                <div className="w-9 h-9 rounded-xl bg-[#6C47FF] flex items-center justify-center shadow-lg group-hover:shadow-[#6C47FF]/50 transition-all duration-300">
                  <Zap size={18} className="text-white fill-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#FF6B35] rounded-full border-2 border-white animate-pulse" />
              </div>
              <span className={`font-black text-xl tracking-tight ${solid ? 'text-[#1A1A2E]' : 'text-white'}`}>
                Local<span className="text-[#6C47FF]">Fest</span>
              </span>
            </Link>

            {/* Nav links */}
            <nav className="hidden md:flex items-center gap-0.5 ml-3">
              {[{ label: 'Events', to: '/events' }, { label: 'Cities', to: '/events?sort=popular' }].map((l) => (
                <Link key={l.to} to={l.to}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    solid ? 'text-[#6B6B8A] hover:text-[#1A1A2E] hover:bg-[#F5F4FF]' : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}>
                  {l.label}
                </Link>
              ))}
            </nav>

            <div className="flex-1" />

            {/* Search Bar - Desktop */}
            <button onClick={() => setSearchOpen(true)}
              className={`hidden md:flex items-center gap-2.5 px-4 py-2 rounded-xl border text-sm font-medium transition-all duration-200 min-w-[200px] ${
                solid ? 'border-[#ECEAF8] text-[#9B9BB5] bg-[#F5F4FF] hover:border-[#6C47FF] hover:text-[#6C47FF]' : 'border-white/20 text-white/60 hover:bg-white/10 hover:text-white'
              }`}>
              <Search size={15} />
              <span>Search events...</span>
            </button>

            {/* Mobile search */}
            <button onClick={() => setSearchOpen(true)}
              className={`md:hidden p-2 rounded-xl ${solid ? 'text-[#6B6B8A] hover:bg-[#F5F4FF]' : 'text-white/80 hover:bg-white/10'}`}>
              <Search size={20} />
            </button>

            {/* Auth section */}
            {isAuthenticated && user ? (
              <div className="flex items-center gap-1">
                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                  <button onClick={() => { setNotifOpen((p) => !p); fetchNotifications(); }}
                    className={`relative p-2.5 rounded-xl transition-all ${solid ? 'text-[#6B6B8A] hover:bg-[#F5F4FF]' : 'text-white/80 hover:bg-white/10'}`}>
                    <Bell size={19} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 bg-[#FF6B35] text-white text-[9px] font-black rounded-full flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notifOpen && (
                      <motion.div initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }} transition={{ duration: 0.15 }}
                        className="absolute right-0 top-12 w-80 bg-white rounded-2xl overflow-hidden"
                        style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.15)', border: '1px solid #ECEAF8' }}>
                        <div className="flex items-center justify-between px-4 py-3 border-b border-[#ECEAF8]">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-[#1A1A2E]">Notifications</span>
                            {unreadCount > 0 && <span className="badge-primary text-[10px]">{unreadCount} new</span>}
                          </div>
                          {unreadCount > 0 && <button onClick={markAllRead} className="text-xs text-[#6C47FF] font-bold hover:underline">Clear all</button>}
                        </div>
                        <div className="max-h-72 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <div className="py-10 text-center text-[#9B9BB5] text-sm">No notifications yet 🔔</div>
                          ) : notifications.slice(0, 8).map((n) => (
                            <div key={n._id} className={`px-4 py-3 border-b border-[#ECEAF8] last:border-0 hover:bg-[#F5F4FF] ${!n.isRead ? 'bg-[#F0ECFF]/40' : ''}`}>
                              <div className="flex gap-2.5">
                                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${!n.isRead ? 'bg-[#6C47FF]' : 'bg-gray-200'}`} />
                                <div>
                                  <p className="text-sm font-bold text-[#1A1A2E]">{n.title}</p>
                                  <p className="text-xs text-[#6B6B8A] mt-0.5 line-clamp-2">{n.message}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <Link to="/dashboard/notifications" onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 text-center text-xs text-[#6C47FF] font-bold hover:bg-[#F0ECFF] border-t border-[#ECEAF8]">
                          View all notifications →
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Profile dropdown */}
                <div className="relative" ref={profileRef}>
                  <button onClick={() => setProfileOpen((p) => !p)}
                    className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl transition-all ${solid ? 'hover:bg-[#F5F4FF]' : 'hover:bg-white/10'}`}>
                    {user.avatar?.url ? (
                      <img src={user.avatar.url} alt={user.name} className="w-8 h-8 rounded-xl object-cover ring-2 ring-[#6C47FF]/30" />
                    ) : (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#6C47FF] to-[#FF6B35] flex items-center justify-center text-white font-black text-xs shadow-lg">
                        {getInitials(user.name)}
                      </div>
                    )}
                    <div className="hidden md:block text-left">
                      <p className={`text-sm font-bold leading-tight ${solid ? 'text-[#1A1A2E]' : 'text-white'}`}>{user.name.split(' ')[0]}</p>
                      <p className={`text-[11px] capitalize leading-tight ${solid ? 'text-[#9B9BB5]' : 'text-white/60'}`}>{user.role}</p>
                    </div>
                    <ChevronDown size={14} className={`hidden md:block transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''} ${solid ? 'text-[#9B9BB5]' : 'text-white/60'}`} />
                  </button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }} transition={{ duration: 0.15 }}
                        className="absolute right-0 top-12 w-56 bg-white rounded-2xl overflow-hidden"
                        style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.15)', border: '1px solid #ECEAF8' }}>
                        <div className="px-4 py-3.5 bg-gradient-to-br from-[#F0ECFF] to-[#FFF2EC]">
                          <p className="font-black text-[#1A1A2E] text-sm">{user.name}</p>
                          <p className="text-xs text-[#6B6B8A] mt-0.5 truncate">{user.email}</p>
                          <span className="badge-primary mt-1.5 capitalize text-[10px]">{user.role}</span>
                        </div>
                        <div className="py-1">
                          {[
                            { icon: LayoutDashboard, label: 'Dashboard',    to: dashLink() },
                            { icon: Ticket,          label: 'My Bookings',  to: '/dashboard/bookings' },
                            { icon: Heart,           label: 'Saved Events', to: '/dashboard/saved' },
                            { icon: Settings,        label: 'Settings',     to: '/dashboard/profile' },
                          ].map(({ icon: Icon, label, to }) => (
                            <Link key={to} to={to} onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#1A1A2E] hover:bg-[#F5F4FF] transition-colors">
                              <Icon size={15} className="text-[#6C47FF]" />{label}
                            </Link>
                          ))}
                          {user.role === 'admin' && (
                            <Link to="/admin" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#1A1A2E] hover:bg-[#F5F4FF] transition-colors">
                              <Shield size={15} className="text-[#6C47FF]" />Admin Panel
                            </Link>
                          )}
                        </div>
                        <div className="border-t border-[#ECEAF8]">
                          <button onClick={handleLogout}
                            className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors w-full">
                            <LogOut size={15} />Sign Out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login"
                  className={`hidden md:inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all ${solid ? 'text-[#6B6B8A] hover:text-[#1A1A2E] hover:bg-[#F5F4FF]' : 'text-white/80 hover:text-white hover:bg-white/10'}`}>
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary !py-2 !px-4 !text-sm">Get Started</Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button onClick={() => setMobileOpen((p) => !p)}
              className={`md:hidden p-2 rounded-xl ${solid ? 'text-[#1A1A2E] hover:bg-[#F5F4FF]' : 'text-white hover:bg-white/10'}`}>
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white border-t border-[#ECEAF8] overflow-hidden">
              <div className="container-app py-3 space-y-0.5">
                {[{ icon: Calendar, label: 'Events', to: '/events' }, { icon: Search, label: 'Search', to: '/search' }].map(({ icon: Icon, label, to }) => (
                  <Link key={to} to={to} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-[#1A1A2E] hover:bg-[#F5F4FF]">
                    <Icon size={16} className="text-[#6C47FF]" />{label}
                  </Link>
                ))}
                {isAuthenticated && user ? (
                  <>
                    <div className="h-px bg-[#ECEAF8] my-2" />
                    <Link to={dashLink()} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-[#1A1A2E] hover:bg-[#F5F4FF]">
                      <LayoutDashboard size={16} className="text-[#6C47FF]" />Dashboard
                    </Link>
                    <Link to="/dashboard/bookings" className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-[#1A1A2E] hover:bg-[#F5F4FF]">
                      <Ticket size={16} className="text-[#6C47FF]" />My Bookings
                    </Link>
                    <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 w-full">
                      <LogOut size={16} />Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <div className="h-px bg-[#ECEAF8] my-2" />
                    <Link to="/login" className="block px-3 py-3 rounded-xl text-sm font-bold text-[#1A1A2E] hover:bg-[#F5F4FF]">Sign In</Link>
                    <Link to="/register" className="btn-primary w-full justify-center mt-2">Get Started Free</Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4"
            style={{ background: 'rgba(10,10,30,0.8)', backdropFilter: 'blur(8px)' }}
            onClick={() => setSearchOpen(false)}>
            <motion.div initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-white rounded-2xl overflow-hidden"
              style={{ boxShadow: '0 40px 80px rgba(0,0,0,0.25)' }}>
              <form onSubmit={handleSearch} className="flex items-center gap-3 p-4">
                <Search size={20} className="text-[#6C47FF] flex-shrink-0" />
                <input autoFocus type="text" value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search events, venues, cities..."
                  className="flex-1 text-base font-medium outline-none text-[#1A1A2E] placeholder:text-[#9B9BB5]" />
                <button type="button" onClick={() => setSearchOpen(false)} className="p-1 text-[#9B9BB5] hover:text-[#1A1A2E]"><X size={18} /></button>
              </form>
              <div className="px-4 pb-4 border-t border-[#ECEAF8] pt-3">
                <p className="text-xs font-bold text-[#9B9BB5] uppercase tracking-wider mb-2.5">Popular</p>
                <div className="flex flex-wrap gap-2">
                  {['Comedy Show', 'Food Festival', 'Workshop', 'Live Music', 'Free Events'].map((q) => (
                    <button key={q} onClick={() => setSearchQ(q)}
                      className="px-3 py-1.5 bg-[#F5F4FF] rounded-full text-sm font-semibold text-[#6B6B8A] hover:text-[#6C47FF] hover:bg-[#F0ECFF] transition-colors">
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
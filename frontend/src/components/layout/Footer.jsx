import { Link } from 'react-router-dom';
import { MapPin, Instagram, Twitter, Facebook, Heart } from 'lucide-react';

const footerLinks = {
  Discover: [
    { label: 'Events Near Me', href: '/events' },
    { label: 'Featured Events', href: '/events?featured=true' },
    { label: 'Free Events', href: '/events?freeOnly=true' },
    { label: 'Upcoming This Week', href: '/events?sort=date' },
  ],
  Categories: [
    { label: 'Music & Live', href: '/events?category=music' },
    { label: 'Comedy Shows', href: '/events?category=comedy' },
    { label: 'Workshops', href: '/events?category=workshop' },
    { label: 'Food Festivals', href: '/events?category=food' },
  ],
  Organizers: [
    { label: 'Host an Event', href: '/register' },
    { label: 'Organizer Dashboard', href: '/organizer-dashboard' },
    { label: 'Pricing', href: '#' },
    { label: 'Success Stories', href: '#' },
  ],
  Company: [
    { label: 'About Us', href: '#' },
    { label: 'Blog', href: '#' },
    { label: 'Careers', href: '#' },
    { label: 'Contact', href: '#' },
  ],
};

const cities = ['Pune', 'Nashik', 'Nagpur', 'Indore', 'Jaipur', 'Bhopal', 'Surat', 'Vadodara', 'Lucknow', 'Coimbatore'];

export default function Footer() {
  return (
    <footer className="bg-[#1A1A2E] text-white mt-20">
      <div className="container-app py-16">
        {/* Top Section */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
                <span className="text-white font-bold">LF</span>
              </div>
              <span className="text-xl font-bold">LocalFest</span>
            </Link>
            <p className="text-white/60 text-sm leading-relaxed max-w-xs">
              India's hyperlocal event discovery platform. Connecting communities through amazing local experiences in tier-2 and tier-3 cities.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {[Instagram, Twitter, Facebook].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-primary transition-colors">
                  <Icon size={16} />
                </a>
              ))}
            </div>
            <div className="flex items-center gap-1.5 mt-5 text-white/40 text-xs">
              <MapPin size={12} />
              <span>Serving 500+ cities across India</span>
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="font-semibold text-sm mb-4 text-white">{title}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.href} className="text-white/50 text-sm hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Cities */}
        <div className="py-8 border-b border-white/10">
          <p className="text-white/40 text-xs mb-3 uppercase tracking-wider font-semibold">Popular Cities</p>
          <div className="flex flex-wrap gap-2">
            {cities.map((city) => (
              <Link key={city} to={`/events?city=${city}`}
                className="px-3 py-1 rounded-full bg-white/5 text-white/50 text-xs hover:bg-white/10 hover:text-white transition-colors">
                {city}
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-white/40 text-sm">
            © {new Date().getFullYear()} LocalFest. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-white/40 text-sm">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Refund Policy</a>
          </div>
          <p className="text-white/30 text-xs flex items-center gap-1">
            Made with <Heart size={12} className="text-red-400 fill-red-400" /> for India
          </p>
        </div>
      </div>
    </footer>
  );
}

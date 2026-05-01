/**
 * ╔══════════════════════════════════════════════════════════╗
 * ║           LocalFest — Complete Seed Data File            ║
 * ║  Run: node src/seed.js                                   ║
 * ║  This will DELETE all existing data and re-seed fresh.   ║
 * ╚══════════════════════════════════════════════════════════╝
 *
 * Test Credentials after seeding:
 * ─────────────────────────────────────────────────────────
 *  ADMIN     → admin@localfest.in       / Admin@1234
 *  ORGANIZER → organizer@localfest.in   / Organizer@1234
 *  ATTENDEE  → attendee@localfest.in    / Attendee@1234
 * ─────────────────────────────────────────────────────────
 */

require('dotenv').config();
const mongoose = require('mongoose');

// ─── Models ───────────────────────────────────────────────────────────────────
const User = require('./models/User');
const Event = require('./models/Event');
const Booking = require('./models/Booking');
const OrganizerProfile = require('./models/OrganizerProfile');
const { Review, Payout, Notification } = require('./models/index');

// ─── Connect DB ───────────────────────────────────────────────────────────────
const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ MongoDB connected');
};

// ─── Helper ───────────────────────────────────────────────────────────────────
const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const futureDate = (daysFromNow) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d;
};
const pastDate = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
};

// ─── SEED FUNCTION ─────────────────────────────────────────────────────────────
const seed = async () => {
  try {
    await connectDB();

    console.log('\n🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Event.deleteMany({}),
      Booking.deleteMany({}),
      OrganizerProfile.deleteMany({}),
      Review.deleteMany({}),
      Payout.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log('✅ Cleared all collections');

    // ══════════════════════════════════════════════════════════
    // 1. USERS
    // ══════════════════════════════════════════════════════════
    console.log('\n👤 Seeding Users...');

    const adminUser = await User.create({
      name: 'LocalFest Admin',
      email: 'admin@localfest.in',
      password: 'Admin@1234',
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
      phone: '9000000001',
      location: { city: 'Pune', state: 'Maharashtra' },
    });

    const organizerUser = await User.create({
      name: 'Rahul Joshi',
      email: 'organizer@localfest.in',
      password: 'Organizer@1234',
      role: 'organizer',
      isEmailVerified: true,
      isActive: true,
      phone: '9000000002',
      location: { city: 'Pune', state: 'Maharashtra' },
    });

    const organizerUser2 = await User.create({
      name: 'Priya Sharma',
      email: 'organizer2@localfest.in',
      password: 'Organizer@1234',
      role: 'organizer',
      isEmailVerified: true,
      isActive: true,
      phone: '9000000003',
      location: { city: 'Nashik', state: 'Maharashtra' },
    });

    const organizerUser3 = await User.create({
      name: 'Amit Patel',
      email: 'organizer3@localfest.in',
      password: 'Organizer@1234',
      role: 'organizer',
      isEmailVerified: true,
      isActive: true,
      phone: '9000000004',
      location: { city: 'Indore', state: 'Madhya Pradesh' },
    });

    const attendeeUser = await User.create({
      name: 'Sneha Kulkarni',
      email: 'attendee@localfest.in',
      password: 'Attendee@1234',
      role: 'attendee',
      isEmailVerified: true,
      isActive: true,
      phone: '9000000005',
      location: { city: 'Pune', state: 'Maharashtra' },
    });

    // Extra attendees
    const extraAttendees = await User.insertMany([
      { name: 'Arjun Singh', email: 'arjun@test.com', password: 'Test@1234', role: 'attendee', isEmailVerified: true, phone: '9111111111', location: { city: 'Pune', state: 'Maharashtra' } },
      { name: 'Kavya Nair', email: 'kavya@test.com', password: 'Test@1234', role: 'attendee', isEmailVerified: true, phone: '9222222222', location: { city: 'Nagpur', state: 'Maharashtra' } },
      { name: 'Vikram Rao', email: 'vikram@test.com', password: 'Test@1234', role: 'attendee', isEmailVerified: true, phone: '9333333333', location: { city: 'Indore', state: 'Madhya Pradesh' } },
      { name: 'Ananya Desai', email: 'ananya@test.com', password: 'Test@1234', role: 'attendee', isEmailVerified: true, phone: '9444444444', location: { city: 'Surat', state: 'Gujarat' } },
      { name: 'Rohan Mehta', email: 'rohan@test.com', password: 'Test@1234', role: 'attendee', isEmailVerified: true, phone: '9555555555', location: { city: 'Jaipur', state: 'Rajasthan' } },
    ]);

    console.log(`  ✅ Created ${6 + extraAttendees.length} users`);

    // ══════════════════════════════════════════════════════════
    // 2. ORGANIZER PROFILES
    // ══════════════════════════════════════════════════════════
    console.log('\n🏢 Seeding Organizer Profiles...');

    const org1Profile = await OrganizerProfile.create({
      userId: organizerUser._id,
      organizationName: 'PuneFest Events',
      description: 'Pune ki sabse badi event management company. We organize comedy shows, food festivals, music nights and workshops across Pune and surrounding cities.',
      website: 'https://punefest.in',
      socialLinks: {
        instagram: 'https://instagram.com/punefest',
        facebook: 'https://facebook.com/punefest',
        twitter: 'https://twitter.com/punefest',
      },
      applicationStatus: 'approved',
      approvedAt: pastDate(30),
      approvedBy: adminUser._id,
      totalEventsHosted: 12,
      totalTicketsSold: 1840,
      totalRevenue: 552000,
      rating: 4.6,
      reviewCount: 48,
      isVerified: true,
    });

    const org2Profile = await OrganizerProfile.create({
      userId: organizerUser2._id,
      organizationName: 'Nashik Cultural Society',
      description: 'Promoting art, culture and heritage of Nashik. We organize exhibitions, classical music events, and cultural programs.',
      website: 'https://nashikculture.org',
      socialLinks: { instagram: 'https://instagram.com/nashikculture' },
      applicationStatus: 'approved',
      approvedAt: pastDate(20),
      approvedBy: adminUser._id,
      totalEventsHosted: 6,
      totalTicketsSold: 620,
      totalRevenue: 93000,
      rating: 4.8,
      reviewCount: 22,
      isVerified: true,
    });

    const org3Profile = await OrganizerProfile.create({
      userId: organizerUser3._id,
      organizationName: 'IndoreHub Events',
      description: 'Bringing the best tech meetups, startup networking and workshops to Indore.',
      website: 'https://indorehub.com',
      socialLinks: { instagram: 'https://instagram.com/indorehub' },
      applicationStatus: 'approved',
      approvedAt: pastDate(15),
      approvedBy: adminUser._id,
      totalEventsHosted: 4,
      totalTicketsSold: 380,
      totalRevenue: 114000,
      rating: 4.4,
      reviewCount: 15,
      isVerified: false,
    });

    // Pending application
    const pendingOrgUser = await User.create({
      name: 'Deepak Verma',
      email: 'pending@localfest.in',
      password: 'Test@1234',
      role: 'organizer',
      isEmailVerified: true,
      phone: '9666666666',
      location: { city: 'Nagpur', state: 'Maharashtra' },
    });
    await OrganizerProfile.create({
      userId: pendingOrgUser._id,
      organizationName: 'Nagpur Events Co.',
      description: 'We want to bring quality events to Nagpur city.',
      applicationStatus: 'pending',
    });

    console.log('  ✅ Created 4 organizer profiles (3 approved, 1 pending)');

    // ══════════════════════════════════════════════════════════
    // 3. EVENTS
    // ══════════════════════════════════════════════════════════
    console.log('\n🎪 Seeding Events...');

    const eventsData = [
      // ── UPCOMING APPROVED EVENTS ─────────────────────────────
      {
        title: 'Pune Comedy Night — Stand-up Spectacular 2025',
        category: 'comedy',
        description: `<p>Get ready for the biggest comedy night Pune has ever seen! <strong>5 incredible stand-up comedians</strong> take the stage for an unforgettable evening of laughter.</p><p>Featuring artists from Netflix specials and AIB, this is one night you cannot miss. Doors open at 6:30 PM, show starts at 7:00 PM sharp.</p><h3>What to expect:</h3><ul><li>5 comedians, 2 hours of non-stop laughs</li><li>Special surprise guest performance</li><li>Pre-show DJ set</li><li>Merch stall open before the show</li></ul><p>Suitable for ages 18+. Light snacks available for purchase at the venue.</p>`,
        tags: ['comedy', 'standup', 'pune', 'weekend', 'entertainment'],
        organizer: organizerUser._id,
        venue: {
          name: 'Bal Gandharva Rang Mandir',
          address: 'Balgandharva Road, Shivajinagar',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411005',
          coordinates: { type: 'Point', coordinates: [73.8397, 18.5286] },
        },
        startDate: futureDate(7),
        endDate: futureDate(7),
        startTime: '7:00 PM',
        endTime: '10:00 PM',
        status: 'approved',
        isFeatured: true,
        featuredUntil: futureDate(10),
        coverImage: { url: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=1200&h=600&fit=crop', publicId: 'seed_comedy_1' },
        images: [
          { url: 'https://images.unsplash.com/photo-1499364615650-ec38552f4f34?w=800&fit=crop', publicId: 'seed_comedy_img1' },
          { url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&fit=crop', publicId: 'seed_comedy_img2' },
        ],
        ticketTypes: [
          { name: 'General', price: 399, totalQuantity: 200, soldQuantity: 143, availableQuantity: 57, maxPerPerson: 4, isActive: true, perks: ['Entry', 'Welcome drink'] },
          { name: 'Premium', price: 699, totalQuantity: 80, soldQuantity: 71, availableQuantity: 9, maxPerPerson: 2, isActive: true, perks: ['Front row seating', 'Welcome drink', 'Merch kit', 'Meet & greet pass'] },
          { name: 'VIP', price: 1299, totalQuantity: 20, soldQuantity: 20, availableQuantity: 0, maxPerPerson: 2, isActive: true, perks: ['Best seats', 'Open bar', 'Backstage access', 'Signed poster'] },
        ],
        totalCapacity: 300,
        totalTicketsSold: 234,
        views: 1840,
        wishlistCount: 92,
        popularityScore: 703.4,
        isRefundable: true,
        refundPolicy: 'Full refund if cancelled 48 hours before event.',
        approvedAt: pastDate(5),
        approvedBy: adminUser._id,
      },
      {
        title: 'Nashik Food & Wine Festival 2025',
        category: 'food',
        description: `<p>Nashik, the <strong>Wine Capital of India</strong>, hosts its biggest food festival yet! Over <strong>40 food stalls</strong>, 15 wineries, and live folk music.</p><p>Explore cuisines from across Maharashtra and India, paired with world-class Nashik wines. Chef demonstrations, wine tasting workshops, and cooking competitions all weekend long.</p><h3>Highlights:</h3><ul><li>40+ food vendors from across Maharashtra</li><li>Wine tasting sessions with Sula, York and Grover vineyards</li><li>Live Lavani and folk music performances</li><li>Kids' cooking workshop (free for ages 8–14)</li><li>Photo contest with ₹25,000 prize</li></ul>`,
        tags: ['food', 'wine', 'festival', 'nashik', 'weekend'],
        organizer: organizerUser2._id,
        venue: {
          name: 'Gangapur Road Exhibition Ground',
          address: 'Near Gangapur Dam, Gangapur Road',
          city: 'Nashik',
          state: 'Maharashtra',
          pincode: '422013',
          coordinates: { type: 'Point', coordinates: [73.7562, 19.9975] },
        },
        startDate: futureDate(14),
        endDate: futureDate(15),
        startTime: '11:00 AM',
        endTime: '9:00 PM',
        status: 'approved',
        isFeatured: true,
        featuredUntil: futureDate(16),
        coverImage: { url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&h=600&fit=crop', publicId: 'seed_food_1' },
        images: [
          { url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&fit=crop', publicId: 'seed_food_img1' },
        ],
        ticketTypes: [
          { name: 'Day Pass', price: 199, totalQuantity: 500, soldQuantity: 287, availableQuantity: 213, maxPerPerson: 6, isActive: true, perks: ['Entry for 1 day', '2 wine tasting tokens'] },
          { name: 'Weekend Pass', price: 349, totalQuantity: 200, soldQuantity: 112, availableQuantity: 88, maxPerPerson: 4, isActive: true, perks: ['Both day entry', '5 wine tasting tokens', 'Festival tote bag'] },
          { name: 'VIP Weekend', price: 999, totalQuantity: 50, soldQuantity: 38, availableQuantity: 12, maxPerPerson: 2, isActive: true, perks: ['Premium lounge access', 'Unlimited wine tasting', 'Chef dinner', 'Exclusive merchandise'] },
        ],
        totalCapacity: 750,
        totalTicketsSold: 437,
        views: 2340,
        wishlistCount: 178,
        popularityScore: 951.6,
        isRefundable: true,
        refundPolicy: 'Refund available till 7 days before event.',
        approvedAt: pastDate(3),
        approvedBy: adminUser._id,
      },
      {
        title: 'Indore Tech Summit 2025 — AI & Startups',
        category: 'tech',
        description: `<p>Indore's biggest tech conference brings together <strong>startup founders, developers, and investors</strong> for a full day of talks, workshops and networking.</p><p>20+ speakers from IITs, top startups, and MNCs will cover AI/ML, SaaS, product management, and fundraising.</p><h3>Agenda:</h3><ul><li>9:00 AM — Opening keynote: AI in Tier-2 India</li><li>10:30 AM — Panel: Building 0 to 1 in a non-metro city</li><li>12:00 PM — Workshop: Prompt Engineering for Developers</li><li>2:00 PM — Investor speed dating (pre-registration required)</li><li>4:00 PM — Startup pitch competition (₹1 Lakh prize)</li></ul>`,
        tags: ['tech', 'startup', 'AI', 'indore', 'conference', 'networking'],
        organizer: organizerUser3._id,
        venue: {
          name: 'Brilliant Convention Centre',
          address: 'Scheme 94 C, Ring Road',
          city: 'Indore',
          state: 'Madhya Pradesh',
          pincode: '452010',
          coordinates: { type: 'Point', coordinates: [75.8577, 22.7196] },
        },
        startDate: futureDate(21),
        endDate: futureDate(21),
        startTime: '9:00 AM',
        endTime: '6:00 PM',
        status: 'approved',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=600&fit=crop', publicId: 'seed_tech_1' },
        images: [],
        ticketTypes: [
          { name: 'Student', price: 0, totalQuantity: 100, soldQuantity: 87, availableQuantity: 13, maxPerPerson: 1, isActive: true, perks: ['Full day access', 'Lunch', 'Certificate'] },
          { name: 'Professional', price: 599, totalQuantity: 200, soldQuantity: 134, availableQuantity: 66, maxPerPerson: 2, isActive: true, perks: ['Full day access', 'Lunch', 'Networking session', 'Speaker recordings'] },
          { name: 'Startup Founder', price: 999, totalQuantity: 50, soldQuantity: 41, availableQuantity: 9, maxPerPerson: 2, isActive: true, perks: ['Priority seating', 'Investor speed dating slot', 'Lunch & dinner', 'VIP networking lounge'] },
        ],
        totalCapacity: 350,
        totalTicketsSold: 262,
        views: 1240,
        wishlistCount: 65,
        popularityScore: 503.5,
        isRefundable: false,
        refundPolicy: 'No refunds. Transfer allowed up to 48 hours before event.',
        approvedAt: pastDate(2),
        approvedBy: adminUser._id,
      },
      {
        title: 'Pune Fitness Fest — Run, Yoga & Wellness 2025',
        category: 'fitness',
        description: `<p>Start your weekend right with Pune's most energetic fitness festival! From <strong>5K runs to sunrise yoga</strong> — there's something for every fitness level.</p><ul><li>5K and 10K run with medals for all finishers</li><li>Outdoor yoga session for 500 participants</li><li>Zumba dance fitness class</li><li>Nutrition stalls and healthy food zone</li><li>Fitness gear exhibitions</li></ul><p>All fitness levels welcome. Bring your own mat for yoga. Water stations every 1km on the run route.</p>`,
        tags: ['fitness', 'run', 'yoga', 'wellness', 'pune', 'outdoor'],
        organizer: organizerUser._id,
        venue: {
          name: 'Amanora Town Centre Ground',
          address: 'Amanora Park Town, Hadapsar',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411028',
          coordinates: { type: 'Point', coordinates: [73.9363, 18.5089] },
        },
        startDate: futureDate(10),
        endDate: futureDate(10),
        startTime: '6:00 AM',
        endTime: '11:00 AM',
        status: 'approved',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=600&fit=crop', publicId: 'seed_fitness_1' },
        images: [],
        ticketTypes: [
          { name: '5K Run', price: 299, totalQuantity: 300, soldQuantity: 189, availableQuantity: 111, maxPerPerson: 4, isActive: true, perks: ['Race bib', 'Finisher medal', 'T-shirt', 'Energy drink'] },
          { name: '10K Run', price: 499, totalQuantity: 200, soldQuantity: 143, availableQuantity: 57, maxPerPerson: 4, isActive: true, perks: ['Race bib', 'Finisher medal', 'Premium T-shirt', 'Energy drink', 'Timing chip'] },
          { name: 'Yoga Only', price: 199, totalQuantity: 150, soldQuantity: 98, availableQuantity: 52, maxPerPerson: 2, isActive: true, perks: ['Yoga mat rental', 'Healthy breakfast'] },
        ],
        totalCapacity: 650,
        totalTicketsSold: 430,
        views: 980,
        wishlistCount: 55,
        popularityScore: 319.5,
        isRefundable: true,
        approvedAt: pastDate(4),
        approvedBy: adminUser._id,
      },
      {
        title: 'Nashik Art Walk — Contemporary Indian Artists',
        category: 'art',
        description: `<p>Experience the finest contemporary Indian art at this weekend-long outdoor exhibition through Nashik's historic lanes.</p><p>30 artists from across India showcase paintings, sculptures, digital art and live installation art. <strong>Open to all — free entry!</strong></p><p>Guided art walks at 10 AM and 3 PM daily. Art for sale — direct from the artists.</p>`,
        tags: ['art', 'exhibition', 'nashik', 'contemporary', 'free'],
        organizer: organizerUser2._id,
        venue: {
          name: 'Old City Heritage Walk Route',
          address: 'Starting from Panchavati, Main Road',
          city: 'Nashik',
          state: 'Maharashtra',
          pincode: '422003',
          coordinates: { type: 'Point', coordinates: [73.7799, 20.0059] },
        },
        startDate: futureDate(5),
        endDate: futureDate(6),
        startTime: '9:00 AM',
        endTime: '7:00 PM',
        status: 'approved',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=1200&h=600&fit=crop', publicId: 'seed_art_1' },
        images: [],
        ticketTypes: [
          { name: 'Free Entry', price: 0, totalQuantity: 1000, soldQuantity: 432, availableQuantity: 568, maxPerPerson: 6, isActive: true, perks: ['Exhibition access', 'Guided walk (optional)'] },
        ],
        totalCapacity: 1000,
        totalTicketsSold: 432,
        views: 760,
        wishlistCount: 88,
        popularityScore: 284.6,
        isRefundable: false,
        approvedAt: pastDate(1),
        approvedBy: adminUser._id,
      },
      {
        title: 'Surat International Kite Festival 2025',
        category: 'cultural',
        description: `<p>The skies of Surat come alive with thousands of kites at this spectacular cultural festival! An annual celebration of Uttarayan tradition.</p><p>Kite flying competitions, traditional music, folk dance and delicious Gujarati street food. Families, kids, and tourists all welcome!</p>`,
        tags: ['kite', 'festival', 'surat', 'cultural', 'family', 'gujarati'],
        organizer: organizerUser3._id,
        venue: {
          name: 'Surat Municipal Corporation Ground',
          address: 'Athwa Lines, Ring Road',
          city: 'Surat',
          state: 'Gujarat',
          pincode: '395007',
          coordinates: { type: 'Point', coordinates: [72.8311, 21.1702] },
        },
        startDate: futureDate(30),
        endDate: futureDate(31),
        startTime: '8:00 AM',
        endTime: '6:00 PM',
        status: 'approved',
        isFeatured: true,
        featuredUntil: futureDate(32),
        coverImage: { url: 'https://images.unsplash.com/photo-1595424478069-c0af8de9e49b?w=1200&h=600&fit=crop', publicId: 'seed_kite_1' },
        images: [],
        ticketTypes: [
          { name: 'Entry Pass', price: 99, totalQuantity: 2000, soldQuantity: 567, availableQuantity: 1433, maxPerPerson: 8, isActive: true, perks: ['Event entry', 'Complimentary kite'] },
          { name: 'Family Pack (4)', price: 299, totalQuantity: 500, soldQuantity: 123, availableQuantity: 377, maxPerPerson: 1, isActive: true, perks: ['Entry for 4', '4 complimentary kites', 'Gujarati thali combo'] },
        ],
        totalCapacity: 2500,
        totalTicketsSold: 690,
        views: 1100,
        wishlistCount: 210,
        popularityScore: 450.0,
        isRefundable: true,
        approvedAt: pastDate(7),
        approvedBy: adminUser._id,
      },
      {
        title: 'Pune Kids Magic Show & Carnival',
        category: 'kids',
        description: `<p>A magical afternoon for your little ones! Professional magician <strong>Manav the Magnificent</strong> performs mind-blowing illusions, followed by a fun carnival with rides, games, and unlimited candy.</p><p>Face painting, balloon art, magic workshops for kids, and a special appearance by costumed characters!</p>`,
        tags: ['kids', 'magic', 'carnival', 'family', 'pune', 'children'],
        organizer: organizerUser._id,
        venue: {
          name: 'Phoenix Marketcity Lawn',
          address: 'Nagar Road, Viman Nagar',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411014',
          coordinates: { type: 'Point', coordinates: [73.9103, 18.5642] },
        },
        startDate: futureDate(12),
        endDate: futureDate(12),
        startTime: '11:00 AM',
        endTime: '6:00 PM',
        status: 'approved',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&h=600&fit=crop', publicId: 'seed_kids_1' },
        images: [],
        ticketTypes: [
          { name: 'Child (3-12 yrs)', price: 249, totalQuantity: 200, soldQuantity: 87, availableQuantity: 113, maxPerPerson: 4, isActive: true, perks: ['Magic show', 'Carnival rides', 'Candy bag'] },
          { name: 'Adult', price: 149, totalQuantity: 200, soldQuantity: 54, availableQuantity: 146, maxPerPerson: 4, isActive: true, perks: ['Show entry', 'Carnival access'] },
          { name: 'Family Pack (2+2)', price: 699, totalQuantity: 80, soldQuantity: 32, availableQuantity: 48, maxPerPerson: 1, isActive: true, perks: ['Entry for 2 adults + 2 kids', 'Priority seating', 'Candy bags', 'Meet the magician'] },
        ],
        totalCapacity: 480,
        totalTicketsSold: 173,
        views: 560,
        wishlistCount: 43,
        popularityScore: 204.1,
        approvedAt: pastDate(3),
        approvedBy: adminUser._id,
      },
      {
        title: 'Indore Startup Networking Mixer — Monthly Meetup',
        category: 'networking',
        description: `<p>Monthly networking event for Indore's growing startup ecosystem. Meet founders, developers, designers, and investors in a relaxed setting.</p><p><strong>Free event — just register!</strong> Includes free snacks and beverages.</p>`,
        tags: ['networking', 'startup', 'indore', 'free', 'monthly'],
        organizer: organizerUser3._id,
        venue: {
          name: '91springboard Indore',
          address: 'Plot No. 54, Scheme 54, AB Road',
          city: 'Indore',
          state: 'Madhya Pradesh',
          pincode: '452010',
          coordinates: { type: 'Point', coordinates: [75.8686, 22.7283] },
        },
        startDate: futureDate(8),
        endDate: futureDate(8),
        startTime: '6:30 PM',
        endTime: '9:00 PM',
        status: 'approved',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1559223607-a43c990c692c?w=1200&h=600&fit=crop', publicId: 'seed_network_1' },
        images: [],
        ticketTypes: [
          { name: 'Free Entry', price: 0, totalQuantity: 100, soldQuantity: 67, availableQuantity: 33, maxPerPerson: 2, isActive: true, perks: ['Networking session', 'Snacks & drinks', 'Startup directory access'] },
        ],
        totalCapacity: 100,
        totalTicketsSold: 67,
        views: 420,
        wishlistCount: 31,
        popularityScore: 157.7,
        approvedAt: pastDate(2),
        approvedBy: adminUser._id,
      },

      // ── PENDING APPROVAL EVENTS ───────────────────────────────
      {
        title: 'Jaipur Heritage Music Night',
        category: 'music',
        description: '<p>A magical evening of Rajasthani folk music at the iconic Jantar Mantar. Featuring local artists playing traditional instruments under the stars.</p>',
        tags: ['music', 'jaipur', 'folk', 'heritage'],
        organizer: organizerUser._id,
        venue: {
          name: 'Jantar Mantar Open Ground',
          address: 'Near Jantar Mantar, Tripolia Bazar',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302002',
          coordinates: { type: 'Point', coordinates: [75.8245, 26.9246] },
        },
        startDate: futureDate(45),
        endDate: futureDate(45),
        startTime: '7:00 PM',
        endTime: '11:00 PM',
        status: 'pending_approval',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&h=600&fit=crop', publicId: 'seed_music_1' },
        images: [],
        ticketTypes: [
          { name: 'General', price: 299, totalQuantity: 300, soldQuantity: 0, availableQuantity: 300, maxPerPerson: 4, isActive: true },
          { name: 'Premium', price: 599, totalQuantity: 100, soldQuantity: 0, availableQuantity: 100, maxPerPerson: 2, isActive: true },
        ],
        totalCapacity: 400,
        totalTicketsSold: 0,
        views: 120,
        wishlistCount: 18,
      },

      // ── DRAFT EVENT ───────────────────────────────────────────
      {
        title: 'Pune Workshop — UI/UX Design for Beginners',
        category: 'workshop',
        description: '<p>Learn the fundamentals of UI/UX design in this hands-on full-day workshop. No prior experience needed!</p>',
        tags: ['workshop', 'design', 'ux', 'pune', 'beginners'],
        organizer: organizerUser._id,
        venue: {
          name: 'Innov8 Coworking Baner',
          address: 'Baner Road, Near Balewadi',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411045',
          coordinates: { type: 'Point', coordinates: [73.7801, 18.5590] },
        },
        startDate: futureDate(60),
        endDate: futureDate(60),
        startTime: '10:00 AM',
        endTime: '5:00 PM',
        status: 'draft',
        isFeatured: false,
        coverImage: { url: '', publicId: '' },
        images: [],
        ticketTypes: [
          { name: 'Early Bird', price: 799, totalQuantity: 30, soldQuantity: 0, availableQuantity: 30, maxPerPerson: 1, isActive: true },
        ],
        totalCapacity: 30,
        totalTicketsSold: 0,
        views: 0,
        wishlistCount: 0,
      },

      // ── COMPLETED PAST EVENT ──────────────────────────────────
      {
        title: 'Pune Holi Bash 2025 — Colors & Music',
        category: 'cultural',
        description: '<p>The most epic Holi celebration in Pune! Colors, music, bhang thandai and unlimited fun. A sold-out event every year!</p>',
        tags: ['holi', 'pune', 'festival', 'colors', 'music'],
        organizer: organizerUser._id,
        venue: {
          name: 'Shree Shiv Chhatrapati Sports Complex',
          address: 'Mahalunge, Balewadi',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411045',
          coordinates: { type: 'Point', coordinates: [73.7834, 18.5697] },
        },
        startDate: pastDate(20),
        endDate: pastDate(20),
        startTime: '10:00 AM',
        endTime: '5:00 PM',
        status: 'completed',
        isFeatured: false,
        coverImage: { url: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=1200&h=600&fit=crop', publicId: 'seed_holi_1' },
        images: [],
        ticketTypes: [
          { name: 'General', price: 499, totalQuantity: 500, soldQuantity: 500, availableQuantity: 0, maxPerPerson: 4, isActive: true },
          { name: 'VIP', price: 999, totalQuantity: 100, soldQuantity: 100, availableQuantity: 0, maxPerPerson: 2, isActive: true },
        ],
        totalCapacity: 600,
        totalTicketsSold: 600,
        views: 4200,
        wishlistCount: 320,
        popularityScore: 1426.0,
        approvedAt: pastDate(30),
        approvedBy: adminUser._id,
        reminderSent24h: true,
        reminderSent2h: true,
      },
    ];

    // Drop stale slug_1 index so pre-save middleware can generate fresh slugs
    try {
      await mongoose.connection.collection('events').dropIndex('slug_1');
      console.log('  🗑️  Dropped stale slug_1 index');
    } catch (e) { /* index doesn't exist yet, fine */ }

    // Use create() loop so pre-save middleware runs and slugs are generated
    const createdEvents = [];
    for (const eventData of eventsData) {
      const ev = await Event.create(eventData);
      createdEvents.push(ev);
    }
    console.log(`  ✅ Created ${createdEvents.length} events`);

    // Get events by title for references
    const comedyEvent = createdEvents.find((e) => e.title.includes('Comedy Night'));
    const foodEvent = createdEvents.find((e) => e.title.includes('Food & Wine'));
    const holiEvent = createdEvents.find((e) => e.title.includes('Holi Bash'));
    const techEvent = createdEvents.find((e) => e.title.includes('Tech Summit'));
    const artEvent = createdEvents.find((e) => e.title.includes('Art Walk'));
    const fitnessEvent = createdEvents.find((e) => e.title.includes('Fitness Fest'));
    const networkEvent = createdEvents.find((e) => e.title.includes('Startup Networking'));

    // ══════════════════════════════════════════════════════════
    // 4. BOOKINGS
    // ══════════════════════════════════════════════════════════
    console.log('\n🎟️  Seeding Bookings...');

    const allAttendees = [attendeeUser, ...extraAttendees];
    const createdBookings = [];

    // Booking 1 — Attendee books Comedy Night
    const booking1 = await Booking.create({
      bookingId: 'LF-COMEDY01',
      user: attendeeUser._id,
      event: comedyEvent._id,
      tickets: [
        {
          ticketTypeId: comedyEvent.ticketTypes[0]._id,
          ticketTypeName: 'General',
          price: 399,
          quantity: 2,
          qrCode: `LF-${comedyEvent._id.toString().slice(0,8)}-LF-COMEDY01-0-ABCD1234`,
          isScanned: false,
        },
        {
          ticketTypeId: comedyEvent.ticketTypes[0]._id,
          ticketTypeName: 'General',
          price: 399,
          quantity: 1,
          qrCode: `LF-${comedyEvent._id.toString().slice(0,8)}-LF-COMEDY01-1-EFGH5678`,
          isScanned: false,
        },
      ],
      totalAmount: 1197,
      platformFee: 59.85,
      organizerAmount: 1137.15,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      razorpayOrderId: 'order_seed_001',
      razorpayPaymentId: 'pay_seed_001',
    });
    createdBookings.push(booking1);

    // Booking 2 — Attendee books Food Festival (premium)
    const booking2 = await Booking.create({
      bookingId: 'LF-FOOD001',
      user: attendeeUser._id,
      event: foodEvent._id,
      tickets: [
        {
          ticketTypeId: foodEvent.ticketTypes[1]._id,
          ticketTypeName: 'Weekend Pass',
          price: 349,
          quantity: 2,
          qrCode: `LF-${foodEvent._id.toString().slice(0,8)}-LF-FOOD001-0-QWER1234`,
          isScanned: false,
        },
      ],
      totalAmount: 698,
      platformFee: 34.9,
      organizerAmount: 663.1,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      razorpayOrderId: 'order_seed_002',
      razorpayPaymentId: 'pay_seed_002',
    });
    createdBookings.push(booking2);

    // Booking 3 — Attendee at past completed Holi event
    const booking3 = await Booking.create({
      bookingId: 'LF-HOLI001',
      user: attendeeUser._id,
      event: holiEvent._id,
      tickets: [
        {
          ticketTypeId: holiEvent.ticketTypes[0]._id,
          ticketTypeName: 'General',
          price: 499,
          quantity: 2,
          qrCode: `LF-${holiEvent._id.toString().slice(0,8)}-LF-HOLI001-0-ZXCV1234`,
          isScanned: true,
          scannedAt: pastDate(20),
        },
      ],
      totalAmount: 998,
      platformFee: 49.9,
      organizerAmount: 948.1,
      paymentStatus: 'paid',
      bookingStatus: 'attended',
      razorpayOrderId: 'order_seed_003',
      razorpayPaymentId: 'pay_seed_003',
    });
    createdBookings.push(booking3);

    // Booking 4 — Arjun books Tech Summit
    const booking4 = await Booking.create({
      bookingId: 'LF-TECH001',
      user: extraAttendees[0]._id,
      event: techEvent._id,
      tickets: [
        {
          ticketTypeId: techEvent.ticketTypes[1]._id,
          ticketTypeName: 'Professional',
          price: 599,
          quantity: 1,
          qrCode: `LF-${techEvent._id.toString().slice(0,8)}-LF-TECH001-0-MNOP1234`,
          isScanned: false,
        },
      ],
      totalAmount: 599,
      platformFee: 29.95,
      organizerAmount: 569.05,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      razorpayOrderId: 'order_seed_004',
      razorpayPaymentId: 'pay_seed_004',
    });
    createdBookings.push(booking4);

    // Booking 5 — Free art event booking
    const booking5 = await Booking.create({
      bookingId: 'LF-ART0001',
      user: extraAttendees[1]._id,
      event: artEvent._id,
      tickets: [
        {
          ticketTypeId: artEvent.ticketTypes[0]._id,
          ticketTypeName: 'Free Entry',
          price: 0,
          quantity: 2,
          qrCode: `LF-${artEvent._id.toString().slice(0,8)}-LF-ART0001-0-FREE1234`,
          isScanned: false,
        },
      ],
      totalAmount: 0,
      platformFee: 0,
      organizerAmount: 0,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
    });
    createdBookings.push(booking5);

    // Booking 6 — Fitness event
    const booking6 = await Booking.create({
      bookingId: 'LF-FIT0001',
      user: extraAttendees[2]._id,
      event: fitnessEvent._id,
      tickets: [
        {
          ticketTypeId: fitnessEvent.ticketTypes[1]._id,
          ticketTypeName: '10K Run',
          price: 499,
          quantity: 1,
          qrCode: `LF-${fitnessEvent._id.toString().slice(0,8)}-LF-FIT0001-0-RUN01234`,
          isScanned: false,
        },
      ],
      totalAmount: 499,
      platformFee: 24.95,
      organizerAmount: 474.05,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      razorpayOrderId: 'order_seed_006',
      razorpayPaymentId: 'pay_seed_006',
    });
    createdBookings.push(booking6);

    // Booking 7 — Cancelled booking
    const booking7 = await Booking.create({
      bookingId: 'LF-CANCEL1',
      user: attendeeUser._id,
      event: fitnessEvent._id,
      tickets: [
        {
          ticketTypeId: fitnessEvent.ticketTypes[0]._id,
          ticketTypeName: '5K Run',
          price: 299,
          quantity: 1,
          qrCode: `LF-${fitnessEvent._id.toString().slice(0,8)}-LF-CANCEL1-0-CAN01234`,
          isScanned: false,
        },
      ],
      totalAmount: 299,
      platformFee: 14.95,
      organizerAmount: 284.05,
      paymentStatus: 'refunded',
      bookingStatus: 'cancelled',
      cancellationReason: 'Personal emergency',
      cancelledAt: pastDate(2),
      razorpayOrderId: 'order_seed_007',
      razorpayPaymentId: 'pay_seed_007',
    });
    createdBookings.push(booking7);

    console.log(`  ✅ Created ${createdBookings.length} bookings`);

    // ══════════════════════════════════════════════════════════
    // 5. REVIEWS (only for completed/attended events)
    // ══════════════════════════════════════════════════════════
    console.log('\n⭐ Seeding Reviews...');

    const reviewsData = [
      {
        user: attendeeUser._id,
        event: holiEvent._id,
        organizer: organizerUser._id,
        rating: 5,
        title: 'Best Holi celebration ever! Absolutely incredible',
        body: 'PuneFest Events outdid themselves this year. The colors, the music, the energy — everything was perfect. The venue was huge, no overcrowding. Thandai was amazing! Will 100% attend again next year. Highly recommend to everyone.',
        isVerifiedAttendee: true,
        helpfulVotes: 24,
      },
      {
        user: extraAttendees[0]._id,
        event: holiEvent._id,
        organizer: organizerUser._id,
        rating: 4,
        title: 'Great event, minor parking issues',
        body: 'Overall a fantastic Holi event. Music was great, colors were good quality, staff was helpful. Only issue was parking — had to walk quite far. The VIP area was excellent with dedicated entry. Would definitely go again.',
        isVerifiedAttendee: false,
        helpfulVotes: 11,
      },
      {
        user: extraAttendees[1]._id,
        event: holiEvent._id,
        organizer: organizerUser._id,
        rating: 5,
        title: 'Amazing! Totally worth the price',
        body: 'Came from Nagpur for this event and it was absolutely worth the trip! The organization was impeccable, food stalls were great, and the DJ set was fire. PuneFest Events clearly knows how to host a crowd. 10/10!',
        isVerifiedAttendee: false,
        helpfulVotes: 8,
      },
    ];

    const createdReviews = await Review.insertMany(reviewsData);
    console.log(`  ✅ Created ${createdReviews.length} reviews`);

    // ══════════════════════════════════════════════════════════
    // 6. PAYOUTS
    // ══════════════════════════════════════════════════════════
    console.log('\n💰 Seeding Payouts...');

    await Payout.create({
      organizer: organizerUser._id,
      events: [holiEvent._id],
      bookings: [booking3._id],
      totalAmount: 998,
      platformFee: 49.9,
      payableAmount: 948.1,
      status: 'completed',
      paymentDetails: { upiId: 'rahul@paytm', accountName: 'Rahul Joshi' },
      requestedAt: pastDate(15),
      processedAt: pastDate(12),
      processedBy: adminUser._id,
      transactionId: 'TXN_SEED_001',
      notes: 'Holi event payout processed successfully.',
    });

    await Payout.create({
      organizer: organizerUser._id,
      events: [comedyEvent._id],
      bookings: [booking1._id],
      totalAmount: 1197,
      platformFee: 59.85,
      payableAmount: 1137.15,
      status: 'pending',
      paymentDetails: { upiId: 'rahul@paytm', accountName: 'Rahul Joshi' },
      requestedAt: pastDate(2),
    });

    console.log('  ✅ Created 2 payouts (1 completed, 1 pending)');

    // ══════════════════════════════════════════════════════════
    // 7. NOTIFICATIONS
    // ══════════════════════════════════════════════════════════
    console.log('\n🔔 Seeding Notifications...');

    const notificationsData = [
      {
        user: attendeeUser._id,
        type: 'booking_confirmed',
        title: 'Booking Confirmed! 🎟️',
        message: 'Your tickets for "Pune Comedy Night" are confirmed. Booking ID: LF-COMEDY01',
        data: { bookingId: 'LF-COMEDY01', eventSlug: comedyEvent.slug },
        isRead: false,
      },
      {
        user: attendeeUser._id,
        type: 'booking_confirmed',
        title: 'Booking Confirmed! 🎟️',
        message: 'Your tickets for "Nashik Food & Wine Festival" are confirmed. Booking ID: LF-FOOD001',
        data: { bookingId: 'LF-FOOD001', eventSlug: foodEvent.slug },
        isRead: false,
      },
      {
        user: attendeeUser._id,
        type: 'review_request',
        title: 'How was Pune Holi Bash? ⭐',
        message: 'You attended this event! Share your experience and help others.',
        data: { eventSlug: holiEvent.slug },
        isRead: true,
      },
      {
        user: organizerUser._id,
        type: 'organizer_approved',
        title: 'Application Approved! 🎉',
        message: 'Your organizer application for PuneFest Events has been approved. Start creating events!',
        data: {},
        isRead: true,
      },
      {
        user: organizerUser._id,
        type: 'booking_confirmed',
        title: 'New Booking Received! 💸',
        message: 'Sneha Kulkarni booked 2 General tickets for "Pune Comedy Night".',
        data: { bookingId: 'LF-COMEDY01' },
        isRead: false,
      },
      {
        user: organizerUser._id,
        type: 'payout_processed',
        title: 'Payout Processed! 💰',
        message: '₹948 has been transferred to your account for Pune Holi Bash event.',
        data: {},
        isRead: true,
      },
      {
        user: extraAttendees[0]._id,
        type: 'booking_confirmed',
        title: 'Booking Confirmed! 🎟️',
        message: 'Your ticket for "Indore Tech Summit" is confirmed. Booking ID: LF-TECH001',
        data: { bookingId: 'LF-TECH001', eventSlug: techEvent.slug },
        isRead: false,
      },
    ];

    await Notification.insertMany(notificationsData);
    console.log(`  ✅ Created ${notificationsData.length} notifications`);

    // ══════════════════════════════════════════════════════════
    // 8. UPDATE USER SAVED EVENTS
    // ══════════════════════════════════════════════════════════
    await User.findByIdAndUpdate(attendeeUser._id, {
      savedEvents: [comedyEvent._id, foodEvent._id, artEvent._id],
    });
    await User.findByIdAndUpdate(extraAttendees[0]._id, {
      savedEvents: [techEvent._id, networkEvent._id],
    });

    // ══════════════════════════════════════════════════════════
    // SUMMARY
    // ══════════════════════════════════════════════════════════
    console.log('\n' + '═'.repeat(60));
    console.log('🌱 SEED COMPLETE! Here is your test data summary:');
    console.log('═'.repeat(60));
    console.log('\n📊 Data Created:');
    console.log(`  👤 Users            : ${6 + extraAttendees.length} (1 admin, 3 organizers, ${1 + extraAttendees.length} attendees)`);
    console.log(`  🏢 Org Profiles     : 4 (3 approved, 1 pending)`);
    console.log(`  🎪 Events           : ${createdEvents.length} (6 approved, 1 pending, 1 draft, 1 completed)`);
    console.log(`  🎟️  Bookings         : ${createdBookings.length} (5 confirmed, 1 attended, 1 cancelled)`);
    console.log(`  ⭐ Reviews          : ${createdReviews.length}`);
    console.log(`  💰 Payouts          : 2 (1 completed, 1 pending)`);
    console.log(`  🔔 Notifications    : ${notificationsData.length}`);

    console.log('\n🔑 Login Credentials:');
    console.log('  ┌─────────────────────────────────────────────────┐');
    console.log('  │  Role       │ Email                  │ Password  │');
    console.log('  │─────────────│────────────────────────│───────────│');
    console.log('  │  Admin      │ admin@localfest.in     │ Admin@1234│');
    console.log('  │  Organizer  │ organizer@localfest.in │Organizer@1│');
    console.log('  │  Attendee   │ attendee@localfest.in  │Attendee@1 │');
    console.log('  └─────────────────────────────────────────────────┘');

    console.log('\n🎪 Featured Events (visible on homepage):');
    const featuredEvs = createdEvents.filter((e) => e.isFeatured);
    featuredEvs.forEach((e) => console.log(`  • ${e.title} (${e.venue.city})`));

    console.log('\n📌 Booking IDs for testing:');
    console.log('  • LF-COMEDY01  → Comedy Night (confirmed, 2 tickets, ₹1197)');
    console.log('  • LF-FOOD001   → Food Festival (confirmed, ₹698)');
    console.log('  • LF-HOLI001   → Holi Bash (attended, scanned, ₹998)');
    console.log('  • LF-TECH001   → Tech Summit (confirmed, ₹599)');
    console.log('  • LF-ART0001   → Art Walk (confirmed, FREE)');
    console.log('  • LF-CANCEL1   → Fitness (cancelled, refunded)');

    console.log('\n✨ Happy Testing! Run your app and login.\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seed failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

seed();
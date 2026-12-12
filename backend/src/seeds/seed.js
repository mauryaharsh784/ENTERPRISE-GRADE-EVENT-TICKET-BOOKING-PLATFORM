import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { EVENT_STATUS } from '../constants/statuses.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import Event from '../models/Event.js';
import PlatformSetting from '../models/PlatformSetting.js';
import User from '../models/User.js';

async function seed() {
  await connectDatabase(env.mongodbUri);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@eventify.com').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMeAdmin!123';
  const adminName = process.env.SEED_ADMIN_NAME || 'Platform Administrator';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: ROLES.ADMIN,
      isEmailVerified: true
    });
  }

  let organizer = await User.findOne({ email: 'organizer@eventify.com' });
  if (!organizer) {
    organizer = await User.create({
      name: 'Aria Mehta',
      email: 'organizer@eventify.com',
      passwordHash: await bcrypt.hash('Organizer!123', 10),
      role: ROLES.ORGANIZER,
      organizationName: 'Horizon Live Experiences',
      bio: 'Curating flagship concerts, developer summits, and cultural festivals.',
      isEmailVerified: true
    });
  }

  let customer = await User.findOne({ email: 'customer@eventify.com' });
  if (!customer) {
    customer = await User.create({
      name: 'Rohan Kapoor',
      email: 'customer@eventify.com',
      passwordHash: await bcrypt.hash('Customer!123', 10),
      role: ROLES.CUSTOMER,
      isEmailVerified: true
    });
  }

  await PlatformSetting.findOneAndUpdate(
    { key: 'GLOBAL' },
    { $setOnInsert: { key: 'GLOBAL', platformName: 'Eventify' } },
    { upsert: true, new: true }
  );

  const categoryDefs = [
    { name: 'Music & Concerts', icon: 'Music', color: '#6D4AFF', displayOrder: 1 },
    { name: 'Tech & AI Summits', icon: 'Cpu', color: '#2563EB', displayOrder: 2 },
    { name: 'Design & Workshops', icon: 'Palette', color: '#DB2777', displayOrder: 3 },
    { name: 'Business & Leadership', icon: 'Briefcase', color: '#059669', displayOrder: 4 },
    { name: 'Arts & Culture', icon: 'Sparkles', color: '#D97706', displayOrder: 5 },
    { name: 'Sports & Wellness', icon: 'Activity', color: '#16A34A', displayOrder: 6 }
  ];

  const categories = {};
  for (const def of categoryDefs) {
    let cat = await Category.findOne({ name: def.name });
    if (!cat) {
      cat = await Category.create(def);
    }
    categories[def.name] = cat;
  }

  const daysFromNow = (days, hour = 10) => {
    const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const sampleEvents = [
    {
      eventCode: 'EVT-CLOUD-2027',
      title: 'Cloud Architecture & Distributed Systems Summit',
      description:
        'A two-day engineering conference featuring principal architects from high-scale payments, streaming, and AI infrastructure teams.',
      category: categories['Tech & AI Summits']._id,
      organizer: organizer._id,
      venueName: 'Bangalore International Exhibition Centre',
      venueAddress: '10th Mile, Tumkur Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      latitude: 13.0623,
      longitude: 77.4754,
      startDate: daysFromNow(14, 9),
      endDate: daysFromNow(15, 18),
      ticketPrice: 2499,
      totalCapacity: 350,
      availableSeats: 350,
      bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['architecture', 'cloud', 'engineering']
    },
    {
      eventCode: 'EVT-SYMPH-2027',
      title: 'Midnight Acoustic & Indie Symphony Festival',
      description:
        'An intimate open-air amphitheater showcase bringing together indie ensembles, acoustic storytellers, and curated culinary pop-ups.',
      category: categories['Music & Concerts']._id,
      organizer: organizer._id,
      venueName: 'Jio World Garden',
      venueAddress: 'G Block BKC, Bandra East',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 19.0652,
      longitude: 72.8673,
      startDate: daysFromNow(9, 18),
      endDate: daysFromNow(9, 23),
      ticketPrice: 1299,
      totalCapacity: 500,
      availableSeats: 500,
      bannerUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['music', 'acoustic', 'festival']
    },
    {
      eventCode: 'EVT-DESIGN-2027',
      title: 'Product Design Systems & Typography Workshop',
      description:
        'Hands-on masterclass on token architecture, accessible UI components, and motion choreography for SaaS product teams.',
      category: categories['Design & Workshops']._id,
      organizer: organizer._id,
      venueName: 'India Habitat Centre',
      venueAddress: 'Lodhi Road',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      latitude: 28.5897,
      longitude: 77.2249,
      startDate: daysFromNow(21, 10),
      endDate: daysFromNow(21, 17),
      ticketPrice: 999,
      totalCapacity: 120,
      availableSeats: 120,
      bannerUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: false,
      tags: ['design', 'ui', 'workshop']
    },
    {
      eventCode: 'EVT-OPEN-2027',
      title: 'Open Source Builders Meetup (Free Community Pass)',
      description:
        'Evening lightning talks, live code reviews, and networking for maintainers and contributors across web and AI tooling.',
      category: categories['Tech & AI Summits']._id,
      organizer: organizer._id,
      venueName: 'T-Hub Phase 2',
      venueAddress: 'Knowledge City, Raidurg',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      latitude: 17.4344,
      longitude: 78.3792,
      startDate: daysFromNow(6, 17),
      endDate: daysFromNow(6, 21),
      ticketPrice: 0,
      totalCapacity: 150,
      availableSeats: 150,
      bannerUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['opensource', 'community', 'free']
    }
  ];

  for (const ev of sampleEvents) {
    const existingEvent = await Event.findOne({ eventCode: ev.eventCode });
    if (!existingEvent) {
      await Event.create(ev);
    }
  }

  await Coupon.findOneAndUpdate(
    { code: 'EVENTIFY10' },
    {
      $setOnInsert: {
        code: 'EVENTIFY10',
        description: '10% off on platform tickets',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        maxDiscountAmount: 500,
        minOrderAmount: 500,
        validUntil: daysFromNow(180),
        createdBy: admin._id,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  console.log('Seed completed successfully.');
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
  console.log('Demo Organizer: organizer@eventify.com / Organizer!123');
  console.log('Demo Customer: customer@eventify.com / Customer!123');
  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});

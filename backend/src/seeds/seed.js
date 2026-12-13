import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { assertRequiredDatabase, env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { EVENT_STATUS } from '../constants/statuses.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import Event from '../models/Event.js';
import PlatformSetting from '../models/PlatformSetting.js';
import User from '../models/User.js';

async function seed() {
  assertRequiredDatabase();
  await connectDatabase(env.mongodbUri, { dbName: 'eventify' });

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
    { upsert: true, returnDocument: 'after' }
  );

  const categoryDefs = [
    {
      name: 'Music & Concerts',
      description: 'Live concerts, indie festivals, classical evenings, and arena tours.',
      icon: 'Music2',
      color: '#6D4AFF',
      displayOrder: 1
    },
    {
      name: 'Tech & AI Summits',
      description: 'Engineering conferences, AI builder summits, and developer meetups.',
      icon: 'Cpu',
      color: '#2563EB',
      displayOrder: 2
    },
    {
      name: 'Design & Workshops',
      description: 'Hands-on UX clinics, craft studios, photography, and creative bootcamps.',
      icon: 'Palette',
      color: '#DB2777',
      displayOrder: 3
    },
    {
      name: 'Business & Leadership',
      description: 'Founder forums, product strategy salons, and executive roundtables.',
      icon: 'BriefcaseBusiness',
      color: '#059669',
      displayOrder: 4
    },
    {
      name: 'Arts & Culture',
      description: 'Theatre productions, gallery showcases, heritage walks, and poetry nights.',
      icon: 'Theater',
      color: '#D97706',
      displayOrder: 5
    },
    {
      name: 'Sports & Wellness',
      description: 'City marathons, sunrise yoga sessions, cycling rides, and mindfulness retreats.',
      icon: 'Trophy',
      color: '#16A34A',
      displayOrder: 6
    },
    {
      name: 'Stand-up Comedy',
      description: 'Weekend comedy specials, open-mic nights, and improv showcases.',
      icon: 'Laugh',
      color: '#EA580C',
      displayOrder: 7
    },
    {
      name: 'Gaming & Esports',
      description: 'LAN tournaments, indie game expos, and competitive esports qualifiers.',
      icon: 'Gamepad2',
      color: '#7C3AED',
      displayOrder: 8
    },
    {
      name: 'Food & Festivals',
      description: 'Artisanal food markets, specialty coffee tastings, and culinary pop-ups.',
      icon: 'Utensils',
      color: '#E11D48',
      displayOrder: 9
    },
    {
      name: 'Education & Networking',
      description: 'Career bootcamps, alumni mixers, pitch clinics, and mentor hours.',
      icon: 'GraduationCap',
      color: '#0D9488',
      displayOrder: 10
    }
  ];

  const categories = {};
  for (const def of categoryDefs) {
    let cat = await Category.findOne({ name: def.name });
    if (!cat) {
      cat = await Category.create(def);
    } else {
      let dirty = false;
      if (!cat.description) {
        cat.description = def.description;
        dirty = true;
      }
      if (!cat.icon || ['Music', 'Briefcase', 'Sparkles', 'Activity'].includes(cat.icon)) {
        cat.icon = def.icon;
        dirty = true;
      }
      if (!cat.displayOrder) {
        cat.displayOrder = def.displayOrder;
        dirty = true;
      }
      if (dirty) await cat.save();
    }
    categories[def.name] = cat;
  }

  const daysFromNow = (days, hour = 10) => {
    const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const upcomingWeekendDay = (targetDayOfWeek, hour = 18) => {
    // 5 = Friday, 6 = Saturday, 0 = Sunday
    const now = new Date();
    const d = new Date(now);
    const diff = (targetDayOfWeek - now.getDay() + 7) % 7;
    d.setDate(now.getDate() + diff);
    d.setHours(hour, 0, 0, 0);
    if (d <= now) {
      d.setDate(d.getDate() + 7);
    }
    return d;
  };

  const sampleEvents = [
    {
      eventCode: 'EVT-CLOUD-2027',
      title: 'Cloud Architecture & Distributed Systems Summit',
      description:
        'Demo Event — A two-day engineering conference featuring principal architects from high-scale payments, streaming, and AI infrastructure teams.',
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
      bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['architecture', 'cloud', 'engineering']
    },
    {
      eventCode: 'EVT-SYMPH-2027',
      title: 'Midnight Acoustic & Indie Symphony Festival',
      description:
        'Demo Event — An intimate open-air amphitheater showcase bringing together indie ensembles, acoustic storytellers, and curated culinary pop-ups.',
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
      bannerUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['music', 'acoustic', 'festival']
    },
    {
      eventCode: 'EVT-DESIGN-2027',
      title: 'Product Design Systems & Typography Workshop',
      description:
        'Demo Event — Hands-on masterclass on token architecture, accessible UI components, and motion choreography for SaaS product teams.',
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
      bannerUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: false,
      tags: ['design', 'ui', 'workshop']
    },
    {
      eventCode: 'EVT-OPEN-2027',
      title: 'Open Source Builders Meetup (Free Community Pass)',
      description:
        'Demo Event — Evening lightning talks, live code reviews, and networking for maintainers and contributors across web and AI tooling.',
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
      bannerUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['opensource', 'community', 'free']
    },
    {
      eventCode: 'EVT-COMEDY-WKD1',
      title: 'CyberHub Friday Late-Night Stand-up Showcase',
      description:
        'Demo Event — Five touring comedians take the stage for sharp observational sets, crowd work, and weekend laughter.',
      category: categories['Stand-up Comedy']._id,
      organizer: organizer._id,
      venueName: 'Canvas Laugh Club CyberHub',
      venueAddress: 'DLF Cyber City, Phase 2',
      city: 'Gurugram',
      state: 'Haryana',
      country: 'India',
      startDate: upcomingWeekendDay(5, 20),
      endDate: new Date(upcomingWeekendDay(5, 20).getTime() + 2.5 * 3600000),
      ticketPrice: 599,
      totalCapacity: 180,
      availableSeats: 180,
      bannerUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['comedy', 'weekend', 'standup']
    },
    {
      eventCode: 'EVT-FOOD-WKD2',
      title: 'Artisanal Coffee & Street Gastronomy Market',
      description:
        'Demo Event — Weekend tasting trail featuring craft roasters, regional street chefs, live vinyl sets, and dessert studios.',
      category: categories['Food & Festivals']._id,
      organizer: organizer._id,
      venueName: 'Sunder Nursery Amphitheatre',
      venueAddress: 'Bharat Scouts & Guides Marg, Nizamuddin',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      startDate: upcomingWeekendDay(6, 11),
      endDate: new Date(upcomingWeekendDay(6, 11).getTime() + 8 * 3600000),
      ticketPrice: 299,
      totalCapacity: 400,
      availableSeats: 400,
      bannerUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['food', 'coffee', 'weekend']
    },
    {
      eventCode: 'EVT-SPORT-WKD3',
      title: 'Gomti Riverfront Sunrise Yoga & Breathwork (Free)',
      description:
        'Demo Event — Open community Sunday morning mobility flow, guided pranayama, and mindful wellness picnic by the promenade.',
      category: categories['Sports & Wellness']._id,
      organizer: organizer._id,
      venueName: 'Gomti Riverfront Park',
      venueAddress: 'Vikramaditya Marg',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      country: 'India',
      startDate: upcomingWeekendDay(0, 7),
      endDate: new Date(upcomingWeekendDay(0, 7).getTime() + 2 * 3600000),
      ticketPrice: 0,
      totalCapacity: 200,
      availableSeats: 200,
      bannerUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['wellness', 'yoga', 'free', 'weekend']
    },
    {
      eventCode: 'EVT-GAME-WKD4',
      title: 'Noida Esports Arena: Valorant & Indie Arcade Open',
      description:
        'Demo Event — Live collegiate knockout finals, 144Hz LAN booths, creator meet-and-greets, and indie studio showcase desks.',
      category: categories['Gaming & Esports']._id,
      organizer: organizer._id,
      venueName: 'ExpoInn Convention Hall',
      venueAddress: 'Sector 62 Electronic City',
      city: 'Noida',
      state: 'Uttar Pradesh',
      country: 'India',
      startDate: upcomingWeekendDay(6, 14),
      endDate: new Date(upcomingWeekendDay(6, 14).getTime() + 6 * 3600000),
      ticketPrice: 499,
      totalCapacity: 260,
      availableSeats: 260,
      bannerUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['gaming', 'esports', 'weekend']
    },
    {
      eventCode: 'EVT-AI-BLR2',
      title: 'Generative AI Agents & Production Eval Summit',
      description:
        'Demo Event — Deep dives into retrieval pipelines, model evaluation harnesses, latency optimization, and enterprise guardrails.',
      category: categories['Tech & AI Summits']._id,
      organizer: organizer._id,
      venueName: 'Sheraton Grand Whitefield Convention',
      venueAddress: 'Prestige Shantiniketan, Whitefield',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      startDate: daysFromNow(18, 9),
      endDate: daysFromNow(18, 18),
      ticketPrice: 3499,
      totalCapacity: 280,
      availableSeats: 280,
      bannerUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: true,
      tags: ['ai', 'agents', 'summit']
    },
    {
      eventCode: 'EVT-BIZ-MUM2',
      title: 'D2C Founders & SaaS Growth Forum 2027',
      description:
        'Demo Event — Playbooks on unit economics, omnichannel expansion, retention loops, and Series A/B fundraising strategy.',
      category: categories['Business & Leadership']._id,
      organizer: organizer._id,
      venueName: 'St. Regis Grand Ballroom',
      venueAddress: 'Lower Parel',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      startDate: daysFromNow(16, 10),
      endDate: daysFromNow(16, 18),
      ticketPrice: 4999,
      totalCapacity: 220,
      availableSeats: 220,
      bannerUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: false,
      tags: ['founders', 'business', 'saas']
    },
    {
      eventCode: 'EVT-ARTS-JAI1',
      title: 'Pink City Courtyards: Heritage Art & Folk Evening',
      description:
        'Demo Event — Guided twilight walkthrough of contemporary miniature installations followed by Rajasthani chamber folk ensembles.',
      category: categories['Arts & Culture']._id,
      organizer: organizer._id,
      venueName: 'Jawahar Kala Kendra Courtyard',
      venueAddress: 'JLN Marg',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      startDate: daysFromNow(11, 17),
      endDate: daysFromNow(11, 21),
      ticketPrice: 699,
      totalCapacity: 240,
      availableSeats: 240,
      bannerUrl: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: false,
      tags: ['arts', 'heritage', 'culture']
    },
    {
      eventCode: 'EVT-MUSIC-PUN1',
      title: 'Sunset Electronic & Ambient Live Session',
      description:
        'Demo Event — Modular synth sets, live visual projection mapping, and curated sunset terrace lounges in Koregaon Park.',
      category: categories['Music & Concerts']._id,
      organizer: organizer._id,
      venueName: 'High Spirits Rooftop Deck',
      venueAddress: 'Koregaon Park Annexe',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      startDate: daysFromNow(8, 17),
      endDate: daysFromNow(8, 22),
      ticketPrice: 1499,
      totalCapacity: 300,
      availableSeats: 300,
      bannerUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['electronic', 'live', 'music']
    },
    {
      eventCode: 'EVT-EDU-CHE1',
      title: 'Full-Stack Career & System Design Clinic (Free)',
      description:
        'Demo Event — Live portfolio teardown, backend architecture whiteboarding, and mock technical Q&A with senior engineering leads.',
      category: categories['Education & Networking']._id,
      organizer: organizer._id,
      venueName: 'IIT Madras Research Park Auditorium',
      venueAddress: 'Kanagam Road, Taramani',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      startDate: daysFromNow(10, 10),
      endDate: daysFromNow(10, 15),
      ticketPrice: 0,
      totalCapacity: 180,
      availableSeats: 180,
      bannerUrl: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['career', 'engineering', 'free']
    },
    {
      eventCode: 'EVT-MUSIC-CHE2',
      title: 'Carnatic Fusion & Brass Ensemble Night',
      description:
        'Demo Event — A cross-genre concert blending classical raga improvisation with jazz horns and contemporary percussion.',
      category: categories['Music & Concerts']._id,
      organizer: organizer._id,
      venueName: 'Music Academy Main Hall',
      venueAddress: 'TTK Road, Alwarpet',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      startDate: daysFromNow(24, 18),
      endDate: daysFromNow(24, 21),
      ticketPrice: 899,
      totalCapacity: 420,
      availableSeats: 420,
      bannerUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isTrending: false,
      tags: ['carnatic', 'fusion', 'concert']
    },
    {
      eventCode: 'EVT-DES-HYD2',
      title: 'Ceramic Glazing & Botanical Print Studio',
      description:
        'Demo Event — Beginner-friendly studio session covering wheel throwing basics, mineral glazes, and take-home stoneware pieces.',
      category: categories['Design & Workshops']._id,
      organizer: organizer._id,
      venueName: 'Jubilee Clay Atelier',
      venueAddress: 'Road No. 36, Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      startDate: daysFromNow(13, 14),
      endDate: daysFromNow(13, 18),
      ticketPrice: 1199,
      totalCapacity: 24,
      availableSeats: 24,
      bannerUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['ceramics', 'craft', 'workshop']
    },
    {
      eventCode: 'EVT-BIZ-GGN2',
      title: 'B2B FinTech & Payments Infrastructure Roundtable',
      description:
        'Demo Event — Curated afternoon summit on UPI innovations, fraud prevention, settlement reliability, and cross-border compliance.',
      category: categories['Business & Leadership']._id,
      organizer: organizer._id,
      venueName: 'Oberoi Business Suites',
      venueAddress: 'Udyog Vihar Phase V',
      city: 'Gurugram',
      state: 'Haryana',
      country: 'India',
      startDate: daysFromNow(19, 13),
      endDate: daysFromNow(19, 18),
      ticketPrice: 2999,
      totalCapacity: 90,
      availableSeats: 90,
      bannerUrl: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['fintech', 'payments', 'leadership']
    },
    {
      eventCode: 'EVT-COM-BLR3',
      title: 'Indiranagar Crowd-Work & Improv Jam',
      description:
        'Demo Event — Unscripted comedy night driven by live audience suggestions and rapid-fire ensemble sketches.',
      category: categories['Stand-up Comedy']._id,
      organizer: organizer._id,
      venueName: 'Underground Comedy Cellar',
      venueAddress: '100 Feet Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      startDate: daysFromNow(7, 20),
      endDate: daysFromNow(7, 22),
      ticketPrice: 499,
      totalCapacity: 110,
      availableSeats: 110,
      bannerUrl: 'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['comedy', 'improv', 'indiranagar']
    },
    {
      eventCode: 'EVT-FOOD-MUM3',
      title: 'Monsoon Coastal Culinary Tasting Table',
      description:
        'Demo Event — Seven-course coastal tasting menu exploring Konkan, Malvan, and Malabar heritage spices with zero-proof pairings.',
      category: categories['Food & Festivals']._id,
      organizer: organizer._id,
      venueName: 'Bandra Culinary Conservatory',
      venueAddress: 'Pali Hill, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      startDate: daysFromNow(12, 19),
      endDate: daysFromNow(12, 22),
      ticketPrice: 1899,
      totalCapacity: 48,
      availableSeats: 48,
      bannerUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['culinary', 'tasting', 'food']
    },
    {
      eventCode: 'EVT-ART-LKO2',
      title: 'Awadhi Storytelling & Mehfil-e-Ghazal Night',
      description:
        'Demo Event — Evening of Urdu poetry recitals, classical dastangoi storytelling, and acoustic sitar accompaniment.',
      category: categories['Arts & Culture']._id,
      organizer: organizer._id,
      venueName: 'Sangeet Natak Akademi Theatre',
      venueAddress: 'Gomti Nagar',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      country: 'India',
      startDate: daysFromNow(15, 18),
      endDate: daysFromNow(15, 21),
      ticketPrice: 399,
      totalCapacity: 220,
      availableSeats: 220,
      bannerUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['poetry', 'theatre', 'lucknow']
    },
    {
      eventCode: 'EVT-SPT-PUN2',
      title: 'Sahyadri Monsoon 10K Trail & Endurance Run',
      description:
        'Demo Event — Timed 5K & 10K scenic ridge run with hydration stations, finisher medals, and recovery brunch.',
      category: categories['Sports & Wellness']._id,
      organizer: organizer._id,
      venueName: 'Vetal Tekdi Trailhead',
      venueAddress: 'Senapati Bapat Road',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      startDate: daysFromNow(22, 6),
      endDate: daysFromNow(22, 10),
      ticketPrice: 799,
      totalCapacity: 450,
      availableSeats: 450,
      bannerUrl: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: true,
      tags: ['marathon', 'running', 'trail']
    },
    {
      eventCode: 'EVT-EDU-NOI2',
      title: 'Product Management Teardown & Demo Day (Free)',
      description:
        'Demo Event — Open community product tear-downs, user research case studies, and early-stage founder demo pitches.',
      category: categories['Education & Networking']._id,
      organizer: organizer._id,
      venueName: 'Noida Startup Hub Auditorium',
      venueAddress: 'Sector 18 Business District',
      city: 'Noida',
      state: 'Uttar Pradesh',
      country: 'India',
      startDate: daysFromNow(17, 16),
      endDate: daysFromNow(17, 19),
      ticketPrice: 0,
      totalCapacity: 140,
      availableSeats: 140,
      bannerUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['product', 'networking', 'free']
    },
    {
      eventCode: 'EVT-GAM-HYD3',
      title: 'Retro Console & Indie Dev Playtest Night (Free)',
      description:
        'Demo Event — Try upcoming South Asian indie builds, meet game designers, and compete in classic arcade bracket challenges.',
      category: categories['Gaming & Esports']._id,
      organizer: organizer._id,
      venueName: 'Banjara Creative Loft',
      venueAddress: 'Road No. 12, Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      startDate: daysFromNow(20, 17),
      endDate: daysFromNow(20, 22),
      ticketPrice: 0,
      totalCapacity: 100,
      availableSeats: 100,
      bannerUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['indie', 'gaming', 'free']
    },
    {
      eventCode: 'EVT-ART-DEL2',
      title: 'Contemporary Light & Sound Theatre Premiere',
      description:
        'Demo Event — Multimedia stage production combining live percussion, shadow theatre, and architectural light design.',
      category: categories['Arts & Culture']._id,
      organizer: organizer._id,
      venueName: 'Kamani Auditorium',
      venueAddress: 'Copernicus Marg, Mandi House',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      startDate: daysFromNow(25, 19),
      endDate: daysFromNow(25, 21),
      ticketPrice: 950,
      totalCapacity: 320,
      availableSeats: 320,
      bannerUrl: 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['theatre', 'stage', 'delhi']
    },
    {
      eventCode: 'EVT-DES-JAI2',
      title: 'Block-Print Textile & Natural Dye Workshop',
      description:
        'Demo Event — Hands-on workshop led by Bagru master artisans covering wooden block carving and indigo dyeing techniques.',
      category: categories['Design & Workshops']._id,
      organizer: organizer._id,
      venueName: 'Amber Craft Courtyard',
      venueAddress: 'MI Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      startDate: daysFromNow(27, 10),
      endDate: daysFromNow(27, 15),
      ticketPrice: 1299,
      totalCapacity: 30,
      availableSeats: 30,
      bannerUrl: 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['craft', 'textile', 'jaipur']
    },
    {
      eventCode: 'EVT-FOOD-BLR4',
      title: 'Bangalore Craft Bakery & Fermentation Fest',
      description:
        'Demo Event — Sourdough bakers, kombucha brewers, and artisanal cheesemakers unite for tastings and live kitchen demos.',
      category: categories['Food & Festivals']._id,
      organizer: organizer._id,
      venueName: 'Jayamahal Palace Grounds',
      venueAddress: 'Jayamahal Main Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      startDate: daysFromNow(29, 11),
      endDate: daysFromNow(29, 20),
      ticketPrice: 399,
      totalCapacity: 350,
      availableSeats: 350,
      bannerUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['bakery', 'food', 'festival']
    },
    {
      eventCode: 'EVT-BIZ-DEL3',
      title: 'Climate Tech & Clean Energy Investors Forum',
      description:
        'Demo Event — Policy panels, battery storage showcases, and curated founder-investor pitch tables.',
      category: categories['Business & Leadership']._id,
      organizer: organizer._id,
      venueName: 'Taj Diplomatic Enclave Hall',
      venueAddress: 'Sardar Patel Marg',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      startDate: daysFromNow(32, 9),
      endDate: daysFromNow(32, 17),
      ticketPrice: 3999,
      totalCapacity: 160,
      availableSeats: 160,
      bannerUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isTrending: false,
      tags: ['climatetech', 'business', 'delhi']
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
    { upsert: true, returnDocument: 'after' }
  );

  console.log('Seed completed successfully.');
  console.log(
    `Seeded accounts: admin (${adminEmail}), organizer (organizer@eventify.com), customer (customer@eventify.com).`
  );
  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});

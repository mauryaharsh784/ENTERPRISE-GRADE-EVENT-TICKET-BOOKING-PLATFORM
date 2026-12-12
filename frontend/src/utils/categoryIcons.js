import {
  BriefcaseBusiness,
  Cpu,
  Gamepad2,
  GraduationCap,
  Laugh,
  Music2,
  Palette,
  Sparkles,
  Theater,
  Trophy,
  Utensils
} from 'lucide-react';

const ICON_MAP = {
  Music2,
  Music: Music2,
  Cpu,
  Palette,
  BriefcaseBusiness,
  Briefcase: BriefcaseBusiness,
  Theater,
  Sparkles,
  Trophy,
  Activity: Trophy,
  Laugh,
  Gamepad2,
  Utensils,
  GraduationCap
};

// Distinct category photography separated from seeded individual event banners and hero shots
const SLUG_VISUALS = {
  'music-concerts': {
    Icon: Music2,
    image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=900&q=80',
    tagline: 'Concerts, symphony nights & indie tours',
    tint: '#6D4AFF'
  },
  'tech-ai-summits': {
    Icon: Cpu,
    image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
    tagline: 'Cloud conferences, AI summits & dev meetups',
    tint: '#2563EB'
  },
  'design-workshops': {
    Icon: Palette,
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
    tagline: 'UI/UX workshops, pottery & creative studios',
    tint: '#DB2777'
  },
  'business-leadership': {
    Icon: BriefcaseBusiness,
    image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=80',
    tagline: 'Founder forums, product & fintech salons',
    tint: '#059669'
  },
  'arts-culture': {
    Icon: Theater,
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
    tagline: 'Theatre, galleries, poetry & heritage walks',
    tint: '#D97706'
  },
  'sports-wellness': {
    Icon: Trophy,
    image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
    tagline: 'City runs, trail races & sunrise yoga',
    tint: '#16A34A'
  },
  'stand-up-comedy': {
    Icon: Laugh,
    image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80',
    tagline: 'Stand-up specials, open mics & improv jams',
    tint: '#EA580C'
  },
  'gaming-esports': {
    Icon: Gamepad2,
    image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=900&q=80',
    tagline: 'LAN tournaments, expos & indie playtests',
    tint: '#7C3AED'
  },
  'food-festivals': {
    Icon: Utensils,
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
    tagline: 'Tasting tables, craft coffee & culinary markets',
    tint: '#DC2626'
  },
  'education-networking': {
    Icon: GraduationCap,
    image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=900&q=80',
    tagline: 'Career clinics, founder demos & alumni mixers',
    tint: '#0284C7'
  }
};

export function getCategoryVisual(category = {}) {
  const slug = String(category.slug || '').toLowerCase();
  const bySlug = SLUG_VISUALS[slug];
  const Icon = ICON_MAP[category.icon] || bySlug?.Icon || Sparkles;
  const image =
    bySlug?.image ||
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80';
  const tagline = bySlug?.tagline || 'Curated upcoming experiences';
  const tint = category.color || bySlug?.tint || '#6D4AFF';
  return { Icon, image, tagline, tint };
}

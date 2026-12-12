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

const SLUG_VISUALS = {
  'music-concerts': {
    Icon: Music2,
    image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80',
    tagline: 'Concerts, symphony nights & indie tours'
  },
  'tech-ai-summits': {
    Icon: Cpu,
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
    tagline: 'Cloud conferences, AI summits & dev meetups'
  },
  'design-workshops': {
    Icon: Palette,
    image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=900&q=80',
    tagline: 'UI/UX workshops, pottery & creative studios'
  },
  'business-leadership': {
    Icon: BriefcaseBusiness,
    image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=900&q=80',
    tagline: 'Founder forums, product & fintech salons'
  },
  'arts-culture': {
    Icon: Theater,
    image: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=900&q=80',
    tagline: 'Theatre, galleries, poetry & heritage walks'
  },
  'sports-wellness': {
    Icon: Trophy,
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=80',
    tagline: 'City runs, trail races & sunrise yoga'
  },
  'stand-up-comedy': {
    Icon: Laugh,
    image: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=900&q=80',
    tagline: 'Stand-up specials, open mics & improv jams'
  },
  'gaming-esports': {
    Icon: Gamepad2,
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80',
    tagline: 'LAN tournaments, expos & indie playtests'
  },
  'food-festivals': {
    Icon: Utensils,
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    tagline: 'Tasting tables, craft coffee & culinary markets'
  },
  'education-networking': {
    Icon: GraduationCap,
    image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
    tagline: 'Career clinics, founder demos & alumni mixers'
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
  return { Icon, image, tagline };
}

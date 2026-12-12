import { useQuery } from '@tanstack/react-query';
import { Award, Flame, Mail, MapPin, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { eventsApi } from '../../api/services';
import { EventCard } from '../../components/events/EventCard';
import { Button, Card, EmptyState, Skeleton } from '../../components/ui/Primitives';

export function FeaturedEventsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['events', 'featured', 'all'],
    queryFn: () => eventsApi.featured({ limit: 18 })
  });
  const events = data?.data || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Editor Spotlight</p>
        <h1 className="text-3xl font-bold text-[#111827] mt-1">Featured Events</h1>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 w-full" />)}
        </div>
      ) : events.length === 0 ? (
        <EmptyState icon={Award} title="No featured events" description="Check back soon for curated picks." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => <EventCard key={ev._id} event={ev} />)}
        </div>
      )}
    </div>
  );
}

export function TrendingEventsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['events', 'trending', 'all'],
    queryFn: () => eventsApi.trending({ limit: 18 })
  });
  const events = data?.data || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">High Demand</p>
        <h1 className="text-3xl font-bold text-[#111827] mt-1">Trending Events</h1>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 w-full" />)}
        </div>
      ) : events.length === 0 ? (
        <EmptyState icon={Flame} title="No trending events" description="Browse all events in Explore." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((ev) => <EventCard key={ev._id} event={ev} />)}
        </div>
      )}
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D4AFF]/10 text-[#6D4AFF] text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" /> About Eventify
        </span>
        <h1 className="text-4xl font-bold text-[#111827]">
          Built for trustworthy, high-concurrency live event ticketing
        </h1>
        <p className="text-base text-[#64748B] leading-relaxed">
          Eventify unites modern event discovery with enterprise-grade transactional integrity. Every seat hold, Razorpay payment verification, refund workflow, and cryptographic QR pass is enforced server-side.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-2">
          <ShieldCheck className="w-6 h-6 text-[#6D4AFF]" />
          <h3 className="font-semibold text-[#111827]">Strict Security &amp; RBAC</h3>
          <p className="text-sm text-[#64748B]">
            Role-based access controls, HTTP-only refresh token rotation, server-verified signatures, and organizer ownership isolation.
          </p>
        </Card>
        <Card className="p-6 space-y-2">
          <Award className="w-6 h-6 text-[#16A34A]" />
          <h3 className="font-semibold text-[#111827]">Organizer &amp; Admin Tooling</h3>
          <p className="text-sm text-[#64748B]">
            Real-time analytics, CSV attendee exports, QR check-in validation, and comprehensive administrative governance.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Support message received. Our team will respond within 24 hours.');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 gap-10">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Contact Us</p>
        <h1 className="text-3xl font-bold text-[#111827]">We are here to help</h1>
        <p className="text-sm text-[#64748B]">
          Questions about ticket bookings, organizer onboarding, or enterprise partnerships? Reach out anytime.
        </p>
        <div className="space-y-3 pt-4 text-sm text-[#111827]">
          <p className="flex items-center gap-2.5"><Mail className="w-4 h-4 text-[#6D4AFF]" /> support@eventify.com</p>
          <p className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-[#6D4AFF]" /> +91 80 4567 8900</p>
          <p className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-[#6D4AFF]" /> Bengaluru, India</p>
        </div>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1">Message</label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <Button type="submit" className="w-full">Send Message</Button>
        </form>
      </Card>
    </div>
  );
}

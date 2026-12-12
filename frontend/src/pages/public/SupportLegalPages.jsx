import { FileText, HelpCircle, Lock, RefreshCw, ShieldCheck, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FaqAccordion } from '../../components/ui/FaqAccordion';
import { Button, Card } from '../../components/ui/Primitives';

const GENERAL_FAQS = [
  {
    q: 'How do I receive my tickets after completing a booking?',
    a: 'As soon as your booking is confirmed—either right away for free events or after payment verification—your digital passes and downloadable PDF tickets appear in the Digital Tickets section of your Customer Portal.'
  },
  {
    q: 'Can I cancel my tickets if my plans change?',
    a: 'Yes. Eligible bookings can be cancelled directly from My Bookings at any time before the event starts. Once cancelled, your seats are immediately released back to the event.'
  },
  {
    q: 'How are refunds handled for paid bookings?',
    a: 'When you cancel a confirmed paid booking before the event start time, it enters our refund queue and transitions from Refund Pending to Refunded once processed by platform support.'
  },
  {
    q: 'What happens if my payment fails or is interrupted during checkout?',
    a: 'Any temporary seat reservation is released automatically when a payment fails or expires, ensuring you are never charged for unconfirmed seats.'
  },
  {
    q: 'How does venue check-in with QR tickets work?',
    a: 'Show your digital pass QR code (in the app or downloaded PDF) at the venue entrance. Organizers scan the code once to verify validity and prevent duplicate entry.'
  }
];

function PolicyShell({ badge, title, subtitle, icon: Icon, children }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3 border-b border-[#E5E7EB] pb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D4AFF]/10 text-[#6D4AFF] text-xs font-semibold">
          {Icon && <Icon className="w-3.5 h-3.5" />}
          {badge}
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#111827]">{title}</h1>
        <p className="text-sm sm:text-base text-[#64748B]">{subtitle}</p>
      </div>
      <div className="space-y-6">{children}</div>
    </div>
  );
}

export function HelpCenterPage() {
  return (
    <PolicyShell
      badge="Help Center"
      title="How can we help you today?"
      subtitle="Guides for ticket booking, digital passes, cancellations, refunds, and hosting events on Eventify."
      icon={HelpCircle}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Card className="p-6 space-y-2">
          <Ticket className="w-6 h-6 text-[#6D4AFF]" />
          <h2 className="font-semibold text-[#111827]">Managing Your Tickets</h2>
          <p className="text-sm text-[#64748B]">
            View booking history, open scannable QR codes, and download PDF event passes from your dashboard.
          </p>
          <Link to="/dashboard/tickets" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-block pt-1">
            Open Digital Tickets
          </Link>
        </Card>
        <Card className="p-6 space-y-2">
          <RefreshCw className="w-6 h-6 text-[#16A34A]" />
          <h2 className="font-semibold text-[#111827]">Cancellations &amp; Refunds</h2>
          <p className="text-sm text-[#64748B]">
            Cancel eligible bookings before event start time and monitor refund processing updates transparently.
          </p>
          <Link to="/cancellation-policy" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-block pt-1">
            Read Cancellation Policy
          </Link>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#111827]">Common Questions</h2>
        <FaqAccordion items={GENERAL_FAQS} />
      </div>

      <Card className="p-6 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-[#111827]">Still need assistance?</h3>
          <p className="text-sm text-[#64748B]">Reach our support team for booking or organizer questions.</p>
        </div>
        <Link to="/contact">
          <Button>Contact Support</Button>
        </Link>
      </Card>
    </PolicyShell>
  );
}

export function FaqPage() {
  return (
    <PolicyShell
      badge="Frequently Asked Questions"
      title="Answers for attendees and event organizers"
      subtitle="Everything you need to know about discovering events, booking seats, payments, and check-in."
      icon={HelpCircle}
    >
      <FaqAccordion items={GENERAL_FAQS} />
      <div className="flex flex-wrap gap-3 pt-2">
        <Link to="/events">
          <Button>Explore Upcoming Events</Button>
        </Link>
        <Link to="/contact">
          <Button variant="outline">Contact Support</Button>
        </Link>
      </div>
    </PolicyShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyShell
      badge="Legal"
      title="Privacy Policy"
      subtitle="How Eventify handles account details, booking records, and digital ticket verification data."
      icon={Lock}
    >
      <Card className="p-6 space-y-4 text-sm text-[#374151] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">1. Information We Collect</h2>
          <p>
            When you create an account or book tickets, Eventify collects your name, email address, optional phone number, and booking transaction references needed to issue tickets and manage event attendance.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">2. Passwords, Sessions &amp; QR Codes</h2>
          <p>
            Passwords are hashed prior to storage, refresh sessions use HTTP-only cookies, and QR codes contain only signed ticket verification identifiers—never personal payment details or plaintext credentials.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">3. Payment Security</h2>
          <p>
            Online payments are processed through Razorpay checkout with server-side signature verification. Card and UPI credentials are never stored on Eventify servers.
          </p>
        </section>
      </Card>
    </PolicyShell>
  );
}

export function TermsPage() {
  return (
    <PolicyShell
      badge="Legal"
      title="Terms and Conditions"
      subtitle="Guidelines governing customer bookings, organizer listings, and platform usage."
      icon={FileText}
    >
      <Card className="p-6 space-y-4 text-sm text-[#374151] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">1. Ticket Bookings &amp; Pricing</h2>
          <p>
            All ticket prices, discounts, and seat availability are confirmed by the server at booking time. Unpaid checkout holds automatically expire after the reservation window so seats return to inventory.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">2. Event Admission</h2>
          <p>
            Each digital QR ticket permits single admission unless stated otherwise by the organizer. Duplicate scans at the gate are automatically blocked.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">3. Organizer Responsibilities</h2>
          <p>
            Organizers are responsible for accurate event schedules, venue details, and capacity management. Platform administrators reserve the right to review or suspend listings that violate guidelines.
          </p>
        </section>
      </Card>
    </PolicyShell>
  );
}

export function CancellationPolicyPage() {
  return (
    <PolicyShell
      badge="Policy"
      title="Cancellation Policy"
      subtitle="Clear rules on when and how confirmed bookings can be cancelled."
      icon={ShieldCheck}
    >
      <Card className="p-6 space-y-4 text-sm text-[#374151] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">Before Event Start</h2>
          <p>
            Confirmed and pending bookings may be cancelled by the booking owner at any time prior to the event&apos;s scheduled start date and time via My Bookings.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">After Event Start</h2>
          <p>
            Once an event has started, self-service cancellations are locked to ensure accurate final attendance and venue reconciliation.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">Seat &amp; Ticket Status</h2>
          <p>
            Cancelling a booking immediately invalidates associated QR passes and returns the cancelled seats to public availability.
          </p>
        </section>
      </Card>
    </PolicyShell>
  );
}

export function RefundPolicyPage() {
  return (
    <PolicyShell
      badge="Policy"
      title="Refund Policy"
      subtitle="How paid booking refunds are initiated, tracked, and settled."
      icon={RefreshCw}
    >
      <Card className="p-6 space-y-4 text-sm text-[#374151] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">Refund Initiation</h2>
          <p>
            When an eligible paid booking is cancelled before the event start time, Eventify creates a refund record marked Refund Pending for administrative processing.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#111827]">Status Tracking</h2>
          <p>
            You can view your booking&apos;s live status (`REFUND_PENDING` or `REFUNDED`) inside Booking Details at any time. Free bookings do not generate monetary refunds.
          </p>
        </section>
      </Card>
    </PolicyShell>
  );
}

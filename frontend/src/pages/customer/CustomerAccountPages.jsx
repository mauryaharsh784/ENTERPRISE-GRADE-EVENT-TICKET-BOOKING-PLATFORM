import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Clock, Heart, ShieldCheck, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi, notificationsApi, usersApi, wishlistApi } from '../../api/services';
import { EventCard } from '../../components/events/EventCard';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PasswordInput,
  Skeleton,
  statusBadgeTone
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime, getApiErrorMessage } from '../../utils/formatters';

export function CustomerProfilePage() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  });
  const [orgForm, setOrgForm] = useState({
    organizationName: '',
    businessEmail: user?.email || '',
    phone: user?.phone || '',
    website: '',
    description: ''
  });

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '', bio: user.bio || '' });
    }
  }, [user]);

  const { data: appsRes } = useQuery({
    queryKey: ['users', 'organizer-applications'],
    queryFn: () => usersApi.myApplications(),
    enabled: user?.role === 'CUSTOMER'
  });

  const updateMutation = useMutation({
    mutationFn: () => usersApi.updateProfile(profileForm),
    onSuccess: () => {
      toast.success('Profile updated');
      refreshUser();
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const applyMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return usersApi.applyOrganizer(orgForm);
    },
    onSuccess: () => {
      toast.success('Organizer application submitted for admin review!');
      queryClient.invalidateQueries({ queryKey: ['users', 'organizer-applications'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const applications = appsRes?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">My Profile</h1>
        <p className="text-sm text-[#64748B]">Update your personal details or apply for organizer privileges.</p>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[#111827]">Personal Information</h2>
          <Badge tone="primary">{user?.role}</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1">Full Name</label>
            <input
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1">Phone</label>
            <input
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111827] mb-1">Bio</label>
          <textarea
            rows={3}
            value={profileForm.bio}
            onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>

        <Button loading={updateMutation.isPending} onClick={() => updateMutation.mutate()}>
          Save Profile
        </Button>
      </Card>

      {user?.role === 'CUSTOMER' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#6D4AFF]" />
            <h2 className="font-semibold text-[#111827]">Become an Event Organizer</h2>
          </div>

          {applications.length > 0 && (
            <div className="space-y-2">
              {applications.map((app) => (
                <div key={app._id} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{app.organizationName}</p>
                    <p className="text-xs text-[#64748B]">Submitted {formatDateTime(app.createdAt)}</p>
                  </div>
                  <Badge tone={statusBadgeTone(app.status)}>{app.status}</Badge>
                </div>
              ))}
            </div>
          )}

          {!applications.some((a) => a.status === 'PENDING') && (
            <form onSubmit={(e) => applyMutation.mutate(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Organization Name"
                  value={orgForm.organizationName}
                  onChange={(e) => setOrgForm({ ...orgForm, organizationName: e.target.value })}
                  className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
                <input
                  required
                  type="email"
                  placeholder="Business Email"
                  value={orgForm.businessEmail}
                  onChange={(e) => setOrgForm({ ...orgForm, businessEmail: e.target.value })}
                  className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
                <input
                  required
                  placeholder="Contact Phone"
                  value={orgForm.phone}
                  onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })}
                  className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
                <input
                  placeholder="Website (optional)"
                  value={orgForm.website}
                  onChange={(e) => setOrgForm({ ...orgForm, website: e.target.value })}
                  className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <textarea
                required
                minLength={10}
                rows={3}
                placeholder="Tell us about the events you plan to host..."
                value={orgForm.description}
                onChange={(e) => setOrgForm({ ...orgForm, description: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <Button type="submit" loading={applyMutation.isPending}>
                Submit Organizer Application
              </Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}

export function WishlistPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.list()
  });

  const toggleMutation = useMutation({
    mutationFn: (eventId) => wishlistApi.toggle(eventId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] })
  });

  const items = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Saved Wishlist</h1>
        <p className="text-sm text-[#64748B]">Events you bookmarked for later.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-52 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any event card to save it here."
          action={<Link to="/events"><Button>Browse Events</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((w) => (
            <EventCard
              key={w._id}
              event={w.event}
              wishlisted
              onToggleWishlist={(id) => toggleMutation.mutate(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list()
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      toast.success('All notifications marked read');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  const notifications = data?.data?.notifications || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Notifications</h1>
          <p className="text-sm text-[#64748B]">Booking confirmations, cancellations, and platform alerts.</p>
        </div>
        {notifications.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()}>
            <CheckCheck className="w-4 h-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : notifications.length === 0 ? (
        <EmptyState icon={Bell} title="You are all caught up" description="No notifications yet." />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n._id}
              className={`p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 ${
                n.isRead ? 'opacity-75' : 'border-[#6D4AFF]/40 bg-[#6D4AFF]/[0.02]'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#111827]">{n.title}</h3>
                  {!n.isRead && <Badge tone="primary">New</Badge>}
                </div>
                <p className="text-sm text-[#64748B]">{n.message}</p>
                <p className="text-[11px] text-[#94A3B8]">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <Button variant="ghost" size="sm" onClick={() => markReadMutation.mutate(n._id)}>
                  Mark read
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecentlyViewedPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['users', 'recently-viewed'],
    queryFn: () => usersApi.recentlyViewed()
  });

  const entries = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Recently Viewed Events</h1>
        <p className="text-sm text-[#64748B]">Quickly jump back to events you explored.</p>
      </div>
      {isLoading ? (
        <Skeleton className="h-52 w-full" />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No recently viewed events"
          description="Explore upcoming events and they will appear here."
          action={<Link to="/events"><Button>Explore Events</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {entries.map((item) => (
            <EventCard key={item.event._id} event={item.event} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountSettingsPage() {
  const { user, invalidateSession } = useAuth();
  const navigate = useNavigate();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const changePwdMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return authApi.changePassword(passwords);
    },
    onSuccess: () => {
      toast.success('Password updated. Please sign in again.');
      setPasswords({ currentPassword: '', newPassword: '' });
      invalidateSession();
      navigate('/login', { replace: true });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const verifyMutation = useMutation({
    mutationFn: () => authApi.resendVerification(),
    onSuccess: (res) => toast.success(res.message)
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Account Settings</h1>
        <p className="text-sm text-[#64748B]">Security, email verification, and password management.</p>
      </div>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="font-semibold text-[#111827] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#6D4AFF] shrink-0" /> Email Verification Status
          </h2>
          <p className="text-sm text-[#64748B] truncate">{user?.email}</p>
        </div>
        {user?.isEmailVerified ? (
          <Badge tone="success">Verified</Badge>
        ) : (
          <Button variant="outline" size="sm" loading={verifyMutation.isPending} onClick={() => verifyMutation.mutate()}>
            Resend Verification Email
          </Button>
        )}
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-[#111827]">Change Password</h2>
        <form onSubmit={(e) => changePwdMutation.mutate(e)} className="space-y-3 max-w-md">
          <div>
            <label htmlFor="settings-current-password" className="block text-xs font-medium text-[#111827] mb-1">
              Current Password
            </label>
            <PasswordInput
              id="settings-current-password"
              required
              autoComplete="current-password"
              placeholder="Current Password"
              showLabel="Show current characters"
              hideLabel="Hide current characters"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="settings-new-password" className="block text-xs font-medium text-[#111827] mb-1">
              New Password
            </label>
            <PasswordInput
              id="settings-new-password"
              required
              autoComplete="new-password"
              placeholder="New Strong Password"
              showLabel="Show new characters"
              hideLabel="Hide new characters"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
          </div>
          <Button type="submit" loading={changePwdMutation.isPending}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}

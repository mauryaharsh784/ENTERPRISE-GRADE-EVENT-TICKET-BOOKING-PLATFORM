import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Layers, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { adminApi, categoriesApi, eventsApi } from '../../api/services';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  statusBadgeTone,
  TableSkeleton
} from '../../components/ui/Primitives';
import { formatDateOnly, formatMoney, getApiErrorMessage } from '../../utils/formatters';

export function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [confirmUser, setConfirmUser] = useState(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', { search, role, page }],
    queryFn: () =>
      adminApi.users({
        page,
        limit: 15,
        ...(search ? { q: search } : {}),
        ...(role ? { role } : {})
      })
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateUserStatus(id, status),
    onSuccess: () => {
      toast.success('User status updated');
      setConfirmUser(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const users = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Users Management</h1>
        <p className="text-sm text-[#64748B]">Search accounts, inspect roles, and suspend or activate access.</p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
          <input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>
        <select
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl bg-white"
        >
          <option value="">All Roles</option>
          <option value="CUSTOMER">Customer</option>
          <option value="ORGANIZER">Organizer</option>
          <option value="ADMIN">Admin</option>
        </select>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {users.map((u) => (
              <Card key={u._id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#111827] truncate">{u.name}</p>
                    <p className="text-xs text-[#64748B] truncate">{u.email}</p>
                  </div>
                  <Badge tone={statusBadgeTone(u.status)}>{u.status}</Badge>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
                  <Badge tone="primary">{u.role}</Badge>
                  {u.role !== 'ADMIN' && (
                    <Button
                      variant={u.status === 'ACTIVE' ? 'danger' : 'outline'}
                      size="sm"
                      onClick={() => setConfirmUser(u)}
                    >
                      {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto space-y-4">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 pr-4 font-medium">{u.name}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{u.email}</td>
                    <td className="py-3 pr-4"><Badge tone="primary">{u.role}</Badge></td>
                    <td className="py-3 pr-4"><Badge tone={statusBadgeTone(u.status)}>{u.status}</Badge></td>
                    <td className="py-3">
                      {u.role !== 'ADMIN' && (
                        <Button
                          variant={u.status === 'ACTIVE' ? 'danger' : 'outline'}
                          size="sm"
                          onClick={() => setConfirmUser(u)}
                        >
                          {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(confirmUser)}
        onClose={() => setConfirmUser(null)}
        title="Confirm Account Status Change"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmUser(null)}>Cancel</Button>
            <Button
              variant={confirmUser?.status === 'ACTIVE' ? 'danger' : 'primary'}
              loading={statusMutation.isPending}
              onClick={() =>
                statusMutation.mutate({
                  id: confirmUser._id,
                  status: confirmUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
                })
              }
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#64748B]">
          Change status of <strong className="text-[#111827]">{confirmUser?.email}</strong> to{' '}
          <strong>{confirmUser?.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'}</strong>?
        </p>
      </Modal>
    </div>
  );
}

export function AdminOrganizersPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'organizer-applications'],
    queryFn: () => adminApi.applications()
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.reviewApplication(id, { status }),
    onSuccess: () => {
      toast.success('Application reviewed');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const applications = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Organizer Onboarding &amp; Applications</h1>
        <p className="text-sm text-[#64748B]">Approve or reject organizer role requests with audit logging.</p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : applications.length === 0 ? (
        <EmptyState title="No organizer applications" description="Customer applications to become organizers will appear here." />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <Card key={app._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-[#111827]">{app.organizationName}</h2>
                  <Badge tone={statusBadgeTone(app.status)}>{app.status}</Badge>
                </div>
                <p className="text-xs text-[#64748B]">
                  Applicant: {app.user?.name} ({app.businessEmail}) • {app.phone}
                </p>
                <p className="text-sm text-[#374151]">{app.description}</p>
              </div>
              {app.status === 'PENDING' && (
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => reviewMutation.mutate({ id: app._id, status: 'APPROVED' })}
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => reviewMutation.mutate({ id: app._id, status: 'REJECTED' })}
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminEventsPage() {
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'events', page],
    queryFn: () => adminApi.events({ page, limit: 15 })
  });

  const flagMutation = useMutation({
    mutationFn: ({ id, payload }) => adminApi.updateEventFlags(id, payload),
    onSuccess: () => {
      toast.success('Event updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => eventsApi.remove(id),
    onSuccess: () => {
      toast.success('Event deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const events = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Platform Events Management</h1>
        <p className="text-sm text-[#64748B]">Moderate events, promote featured/trending placements, or cancel events.</p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {events.map((ev) => (
              <Card key={ev._id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-[#64748B]">{ev.eventCode}</p>
                    <p className="font-semibold text-sm text-[#111827] mt-0.5">{ev.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {ev.organizer?.organizationName || ev.organizer?.name} • {ev.availableSeats}/{ev.totalCapacity} seats
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB]">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={statusBadgeTone(ev.status)}>{ev.status}</Badge>
                    {ev.isFeatured && <Badge tone="primary">Featured</Badge>}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        flagMutation.mutate({ id: ev._id, payload: { isFeatured: !ev.isFeatured } })
                      }
                    >
                      <Star className="w-3.5 h-3.5" /> {ev.isFeatured ? 'Unfeature' : 'Feature'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      aria-label={`Delete ${ev.title}`}
                      onClick={() => setDeleteTarget(ev)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto space-y-4">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Organizer</th>
                  <th className="py-2 pr-4">Seats</th>
                  <th className="py-2 pr-4">Flags</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {events.map((ev) => (
                  <tr key={ev._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{ev.eventCode}</td>
                    <td className="py-3 pr-4 font-medium">{ev.title}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{ev.organizer?.organizationName || ev.organizer?.name}</td>
                    <td className="py-3 pr-4">{ev.availableSeats}/{ev.totalCapacity}</td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-1.5">
                        <Badge tone={statusBadgeTone(ev.status)}>{ev.status}</Badge>
                        {ev.isFeatured && <Badge tone="primary">Featured</Badge>}
                      </div>
                    </td>
                    <td className="py-3">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            flagMutation.mutate({ id: ev._id, payload: { isFeatured: !ev.isFeatured } })
                          }
                        >
                          <Star className="w-3.5 h-3.5" /> {ev.isFeatured ? 'Unfeature' : 'Feature'}
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => setDeleteTarget(ev)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Event"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deleteTarget._id)}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#64748B]">Delete {deleteTarget?.title}?</p>
      </Modal>
    </div>
  );
}

export function AdminBookingsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'bookings', page],
    queryFn: () => adminApi.bookings({ page, limit: 15 })
  });

  const bookings = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">All Bookings</h1>
        <p className="text-sm text-[#64748B]">Monitor bookings and payment states across all organizers.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet" description="Bookings across platform events will appear here." />
      ) : (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {bookings.map((b) => (
              <Card key={b._id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#64748B]">{b.bookingReference}</span>
                  <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                </div>
                <p className="font-semibold text-sm text-[#111827]">{b.event?.title}</p>
                <p className="text-xs text-[#64748B] truncate">{b.user?.email}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] text-xs">
                  <span className="text-[#64748B]">
                    {b.quantity} ticket(s) • {formatDateOnly(b.createdAt)}
                  </span>
                  <span className="font-bold text-sm text-[#111827]">{formatMoney(b.totalAmount)}</span>
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto space-y-4">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Qty</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{b.bookingReference}</td>
                    <td className="py-3 pr-4">{b.user?.email}</td>
                    <td className="py-3 pr-4 font-medium">{b.event?.title}</td>
                    <td className="py-3 pr-4">{b.quantity}</td>
                    <td className="py-3 pr-4 font-semibold">{formatMoney(b.totalAmount)}</td>
                    <td className="py-3 pr-4"><Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge></td>
                    <td className="py-3 text-[#64748B]">{formatDateOnly(b.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', description: '', color: '#6D4AFF' });

  const { data, isLoading } = useQuery({
    queryKey: ['categories', 'admin'],
    queryFn: () => categoriesApi.list({ includeInactive: true })
  });

  const createMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return categoriesApi.create(form);
    },
    onSuccess: () => {
      toast.success('Category created');
      setForm({ name: '', description: '', color: '#6D4AFF' });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => categoriesApi.remove(id),
    onSuccess: () => {
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const categories = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Categories Management</h1>
        <p className="text-sm text-[#64748B]">Create and organize event discovery categories.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={(e) => createMutation.mutate(e)} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            placeholder="Category Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
          <input
            placeholder="Short Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-2 px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
          <Button type="submit" loading={createMutation.isPending}>
            <Plus className="w-4 h-4" /> Add Category
          </Button>
        </form>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : categories.length === 0 ? (
        <EmptyState icon={Layers} title="No categories yet" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <Card key={cat._id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#111827]">{cat.name}</p>
                <p className="text-xs text-[#64748B]">{cat.description || cat.slug}</p>
              </div>
              <Button variant="danger" size="sm" onClick={() => deleteMutation.mutate(cat._id)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

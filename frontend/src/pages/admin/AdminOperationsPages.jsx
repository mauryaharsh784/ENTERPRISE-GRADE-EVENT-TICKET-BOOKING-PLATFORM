import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Send, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminApi } from '../../api/services';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Pagination,
  statusBadgeTone,
  TableSkeleton
} from '../../components/ui/Primitives';
import {
  formatDateTime,
  formatMoney,
  getApiErrorMessage,
  triggerBlobDownload
} from '../../utils/formatters';

export function AdminPaymentsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'payments', page],
    queryFn: () => adminApi.payments({ page, limit: 15 })
  });
  const payments = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Payments &amp; Transactions</h1>
        <p className="text-sm text-[#64748B]">Audit Razorpay orders, captured payments, and failures.</p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : payments.length === 0 ? (
        <EmptyState title="No payments recorded" description="Payment records appear as checkouts initiate." />
      ) : (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {payments.map((p) => (
              <Card key={p._id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#64748B] truncate">{p.razorpayOrderId}</span>
                  <Badge tone={statusBadgeTone(p.status)}>{p.status}</Badge>
                </div>
                <p className="text-xs text-[#64748B] truncate">{p.user?.email}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] text-xs">
                  <span className="font-mono text-[#64748B] truncate">{p.razorpayPaymentId || 'Awaiting payment'}</span>
                  <span className="font-bold text-sm text-[#111827]">{formatMoney(p.amount, p.currency)}</span>
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto space-y-4">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Order ID</th>
                  <th className="py-2 pr-4">Payment ID</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{p.razorpayOrderId}</td>
                    <td className="py-3 pr-4 font-mono text-xs">{p.razorpayPaymentId || '—'}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{p.user?.email}</td>
                    <td className="py-3 pr-4 font-semibold">{formatMoney(p.amount, p.currency)}</td>
                    <td className="py-3"><Badge tone={statusBadgeTone(p.status)}>{p.status}</Badge></td>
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

export function AdminRefundsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'refunds'],
    queryFn: () => adminApi.refunds()
  });

  const processMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.processRefund(id, { status }),
    onSuccess: () => {
      toast.success('Refund updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const refunds = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Refund Management</h1>
        <p className="text-sm text-[#64748B]">Approve and settle pending customer refund requests.</p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : refunds.length === 0 ? (
        <EmptyState title="No refund requests" description="Refund requests appear when confirmed paid bookings are cancelled." />
      ) : (
        <div className="space-y-4">
          {refunds.map((r) => (
            <Card key={r._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#64748B]">{r.booking?.bookingReference}</span>
                  <Badge tone={statusBadgeTone(r.status)}>{r.status}</Badge>
                </div>
                <p className="font-semibold text-[#111827] mt-1">
                  {formatMoney(r.amount, r.currency)} — {r.user?.email}
                </p>
                <p className="text-xs text-[#64748B]">{r.reason || 'Customer cancellation'}</p>
              </div>
              {r.status === 'PENDING' && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    loading={processMutation.isPending}
                    onClick={() => processMutation.mutate({ id: r._id, status: 'PROCESSED' })}
                  >
                    Mark Refunded
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => processMutation.mutate({ id: r._id, status: 'FAILED' })}
                  >
                    Reject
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

export function AdminNotificationsPage() {
  const [form, setForm] = useState({ title: '', message: '', targetRole: '' });

  const sendMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return adminApi.broadcast({
        title: form.title,
        message: form.message,
        ...(form.targetRole ? { targetRole: form.targetRole } : {})
      });
    },
    onSuccess: (res) => {
      toast.success(`Broadcast delivered to ${res.data?.sentCount || 0} users`);
      setForm({ title: '', message: '', targetRole: '' });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Broadcast Notifications</h1>
        <p className="text-sm text-[#64748B]">Send platform-wide announcements or targeted role alerts.</p>
      </div>

      <Card className="p-6 max-w-2xl">
        <form onSubmit={(e) => sendMutation.mutate(e)} className="space-y-4">
          <input
            required
            placeholder="Announcement Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
          <select
            value={form.targetRole}
            onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl bg-white"
          >
            <option value="">All Active Users</option>
            <option value="CUSTOMER">Customers Only</option>
            <option value="ORGANIZER">Organizers Only</option>
          </select>
          <textarea
            required
            rows={4}
            placeholder="Message content..."
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
          <Button type="submit" loading={sendMutation.isPending}>
            <Send className="w-4 h-4" /> Send Broadcast
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function AdminReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: () => adminApi.reports()
  });

  const handleDownloadCsv = async () => {
    try {
      const blob = await adminApi.exportReportsCsv();
      triggerBlobDownload(blob, 'eventify-platform-report.csv');
    } catch {
      toast.error('Failed to export report');
    }
  };

  const rows = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Reports &amp; Revenue Analytics</h1>
          <p className="text-sm text-[#64748B]">Event-by-event confirmed revenue and capacity utilization.</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleDownloadCsv}>
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : rows.length === 0 ? (
        <EmptyState title="No report data yet" description="Event revenue reports will appear once events are created." />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {rows.map((r) => (
              <Card key={r._id} className="p-4 space-y-2">
                <p className="font-mono text-[11px] text-[#64748B]">{r.eventCode}</p>
                <p className="font-semibold text-sm text-[#111827]">{r.title}</p>
                <p className="text-xs text-[#64748B]">{r.city}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] text-xs">
                  <span className="text-[#64748B]">
                    Sold: {r.ticketsSold} / {r.totalCapacity}
                  </span>
                  <span className="font-bold text-sm text-[#111827]">{formatMoney(r.confirmedRevenue)}</span>
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">City</th>
                  <th className="py-2 pr-4">Tickets Sold</th>
                  <th className="py-2">Confirmed Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {rows.map((r) => (
                  <tr key={r._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{r.eventCode}</td>
                    <td className="py-3 pr-4 font-medium">{r.title}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{r.city}</td>
                    <td className="py-3 pr-4">{r.ticketsSold} / {r.totalCapacity}</td>
                    <td className="py-3 font-semibold">{formatMoney(r.confirmedRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    platformName: 'Eventify',
    supportEmail: 'support@eventify.com',
    bookingReservationMinutes: 15,
    allowOrganizerApplications: true
  });

  const { data: settingsRes } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminApi.settings()
  });

  const { data: logsRes } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => adminApi.auditLogs({ limit: 15 })
  });

  useEffect(() => {
    if (settingsRes?.data) {
      setForm({
        platformName: settingsRes.data.platformName || 'Eventify',
        supportEmail: settingsRes.data.supportEmail || 'support@eventify.com',
        bookingReservationMinutes: settingsRes.data.bookingReservationMinutes || 15,
        allowOrganizerApplications: Boolean(settingsRes.data.allowOrganizerApplications)
      });
    }
  }, [settingsRes]);

  const saveMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return adminApi.updateSettings(form);
    },
    onSuccess: () => {
      toast.success('Platform settings saved');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const logs = logsRes?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Platform Settings &amp; Audit Logs</h1>
        <p className="text-sm text-[#64748B]">Configure global reservation timeouts and review sensitive admin actions.</p>
      </div>

      <Card className="p-6 max-w-2xl">
        <form onSubmit={(e) => saveMutation.mutate(e)} className="space-y-4">
          <h2 className="font-semibold text-[#111827] flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#6D4AFF]" /> Global Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Platform Name</label>
              <input
                value={form.platformName}
                onChange={(e) => setForm({ ...form, platformName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Support Email</label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reservation Timeout (minutes)</label>
              <input
                type="number"
                min="5"
                max="60"
                value={form.bookingReservationMinutes}
                onChange={(e) => setForm({ ...form, bookingReservationMinutes: Number(e.target.value) })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <label className="flex items-center gap-2 text-sm pt-5">
              <input
                type="checkbox"
                checked={form.allowOrganizerApplications}
                onChange={(e) => setForm({ ...form, allowOrganizerApplications: e.target.checked })}
              />
              Allow Organizer Applications
            </label>
          </div>
          <Button type="submit" loading={saveMutation.isPending}>Save Settings</Button>
        </form>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-[#111827]">Recent Audit Logs</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-[#64748B]">No administrative actions logged yet.</p>
        ) : (
          <div className="divide-y divide-[#E5E7EB] text-sm">
            {logs.map((log) => (
              <div key={log._id} className="py-2.5 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#6D4AFF]">{log.action}</span>
                  <span className="text-[#64748B] ml-2">
                    by {log.actor?.email || 'Admin'} ({log.targetType})
                  </span>
                </div>
                <span className="text-xs text-[#94A3B8]">{formatDateTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

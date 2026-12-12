import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Lock, Mail, Phone, QrCode, ShieldCheck, Sparkles, Ticket, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { authApi } from '../../api/services';
import { Button, Card } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../utils/formatters';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required')
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/[0-9]/, 'Include at least one number')
});

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address')
});

const resetSchema = z.object({
  password: registerSchema.shape.password
});

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-gradient-to-br from-[#F3F1FF]/60 via-white to-[#F8FAFC] flex items-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Desktop Editorial Trust Panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-8 rounded-3xl bg-white border border-[#E5E7EB] shadow-soft space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F1FF] text-[#6D4AFF] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Eventify Member Access
            </span>
            <h2 className="text-3xl font-extrabold text-[#111827] tracking-[-0.025em] leading-tight">
              Your front-row pass to concerts, summits &amp; workshops.
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Manage bookings, open instant QR passes, track refunds, or apply to host live experiences from one clean account.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] aspect-[16/9] bg-[#F8FAFC]">
            <img
              src="https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80"
              alt="Guests enjoying an evening concert experience"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            {[
              { icon: QrCode, label: 'QR Passes' },
              { icon: ShieldCheck, label: 'Safe Checkout' },
              { icon: Ticket, label: 'Easy Cancels' }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-center space-y-1">
                  <Icon className="w-4 h-4 text-[#6D4AFF] mx-auto" />
                  <p className="text-xs font-semibold text-[#111827]">{item.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <Card className="w-full p-7 sm:p-8 space-y-5 shadow-elevated">
            <div className="text-center space-y-1.5">
              <div className="w-11 h-11 rounded-2xl bg-[#F3F1FF] text-[#6D4AFF] flex items-center justify-center mx-auto">
                <Sparkles className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-bold text-[#111827]">{title}</h1>
              <p className="text-sm text-[#64748B]">{subtitle}</p>
            </div>
            {children}
          </Card>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name}`);
      const redirectTo = location.state?.from || (user.role === 'ADMIN' ? '/admin' : user.role === 'ORGANIZER' ? '/organizer' : '/dashboard');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to access your Eventify tickets and dashboard">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-[#111827] mb-1">
            Email address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="login-email"
              type="email"
              {...register('email')}
              placeholder="you@company.com"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          {errors.email && <p className="text-xs text-[#DC2626] mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#111827]">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-[#6D4AFF] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="login-password"
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          {errors.password && <p className="text-xs text-[#DC2626] mt-1">{errors.password.message}</p>}
        </div>

        <Button type="submit" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>

      <p className="text-center text-xs text-[#64748B]">
        New to Eventify?{' '}
        <Link to="/register" className="text-[#6D4AFF] font-semibold hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await registerUser(values);
      toast.success('Account created! Welcome to Eventify.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Discover events and book verified tickets in seconds">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-[#111827] mb-1">
            Full Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="reg-name"
              type="text"
              {...register('name')}
              placeholder="Aarav Sharma"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          {errors.name && <p className="text-xs text-[#DC2626] mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-[#111827] mb-1">
            Email address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="reg-email"
              type="email"
              {...register('email')}
              placeholder="aarav@example.com"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          {errors.email && <p className="text-xs text-[#DC2626] mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-phone" className="block text-xs font-medium text-[#111827] mb-1">
            Phone (optional)
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="reg-phone"
              type="tel"
              {...register('phone')}
              placeholder="+91 98765 43210"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-xs font-medium text-[#111827] mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="reg-password"
              type="password"
              {...register('password')}
              placeholder="Min 8 chars, upper, lower & number"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          {errors.password && <p className="text-xs text-[#DC2626] mt-1">{errors.password.message}</p>}
        </div>

        <Button type="submit" loading={submitting} className="w-full">
          Create Account
        </Button>
      </form>

      <p className="text-center text-xs text-[#64748B]">
        Already have an account?{' '}
        <Link to="/login" className="text-[#6D4AFF] font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(forgotSchema)
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await authApi.forgotPassword(values);
      setSent(true);
      toast.success('Reset instructions sent if the account exists.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Forgot password" subtitle="Enter your email to receive a password reset link">
      {sent ? (
        <div className="text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
          <p className="text-sm text-[#64748B]">
            If an account matches that email, password reset instructions have been sent.
          </p>
          <Link to="/login"><Button variant="outline" className="w-full">Back to Sign in</Button></Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[#111827] mb-1">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
              <input
                id="forgot-email"
                type="email"
                {...register('email')}
                placeholder="you@company.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>
            {errors.email && <p className="text-xs text-[#DC2626] mt-1">{errors.email.message}</p>}
          </div>
          <Button type="submit" loading={submitting} className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(resetSchema)
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, values);
      toast.success('Password reset successfully. Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Reset password" subtitle="Choose a new strong password for your account">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="reset-password" className="block text-xs font-medium text-[#111827] mb-1">
            New Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              id="reset-password"
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          {errors.password && <p className="text-xs text-[#DC2626] mt-1">{errors.password.message}</p>}
        </div>
        <Button type="submit" loading={submitting} className="w-full">
          Update Password
        </Button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('verifying');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }
    authApi
      .verifyEmail(token)
      .then(() => setStatus('verified'))
      .catch(() => setStatus('error'));
  }, [token]);

  return (
    <AuthShell title="Email Verification" subtitle="Confirming your Eventify email address">
      <div className="text-center space-y-4">
        {status === 'verifying' && <p className="text-sm text-[#64748B]">Verifying your token...</p>}
        {status === 'verified' && (
          <>
            <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
            <p className="text-sm text-[#111827]">Your email has been verified!</p>
            <Link to="/dashboard"><Button className="w-full">Go to Dashboard</Button></Link>
          </>
        )}
        {status === 'error' && (
          <>
            <p className="text-sm text-[#DC2626]">Verification link is invalid or expired.</p>
            <Link to="/login"><Button variant="outline" className="w-full">Return to Login</Button></Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}

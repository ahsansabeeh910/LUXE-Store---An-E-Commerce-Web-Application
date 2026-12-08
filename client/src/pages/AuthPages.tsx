import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { authApi } from '../api/endpoints';
import { useAuthStore } from '../store/useAuthStore';
import { useUiStore } from '../store/useUiStore';
import { Button } from '../components/ui/Button';
import { SeoHead } from '../components/ui/SeoHead';

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  minLength,
  required = true
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
  required?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 pr-11 text-sm focus:border-[var(--accent)] focus:outline-none"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  const addToast = useUiStore((s) => s.addToast);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirect = params.get('redirect') || '/account';

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login({ email: loginEmail, password: loginPass });
      setSession(res.user, res.accessToken);
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      addToast(`Welcome back, ${res.user.firstName}`, 'success');
      navigate(res.user.role === 'ADMIN' && redirect === '/account' ? '/admin' : redirect);
    } catch (err) {
      setError((err as Error).message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <SeoHead title="Sign In" />
      <div className="border border-[var(--border)] bg-[var(--surface)] p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Client Access</p>
        <h1 className="mt-2 font-serif-display text-3xl">Sign In</h1>

        {error && (
          <div role="alert" className="mt-4 border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitLogin(email, password);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label htmlFor="login-email" className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs uppercase tracking-wider text-[var(--muted)]">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs text-[var(--accent)] hover:underline">
                Forgot?
              </Link>
            </div>
            <PasswordInput id="login-password" value={password} onChange={setPassword} />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 border-t border-[var(--border)] pt-5 text-center text-xs text-[var(--muted)]">
          New to LUXE?{' '}
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-[var(--accent)] underline">
            Create an Account
          </Link>
        </div>

        {/* Seeded Sandbox Credentials Helper */}
        <div className="mt-6 border border-[var(--border)] bg-[var(--card)] p-4 space-y-2 text-xs">
          <p className="uppercase tracking-wider text-[var(--accent)] font-medium">Demo Accounts</p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--muted)]">Customer: arjun@luxestore.com</span>
            <button
              type="button"
              onClick={() => void submitLogin('arjun@luxestore.com', 'Luxe@2026!')}
              className="text-[var(--accent)] hover:underline"
            >
              Fill &amp; Sign In
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--muted)]">Admin: admin@luxestore.com</span>
            <button
              type="button"
              onClick={() => void submitLogin('admin@luxestore.com', 'Admin@Luxe2026!')}
              className="text-[var(--accent)] hover:underline"
            >
              Admin Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  const addToast = useUiStore((s) => s.addToast);

  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const redirect = params.get('redirect') || '/account';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password
      });
      setSession(res.user, res.accessToken);
      qc.invalidateQueries({ queryKey: ['cart'] });
      addToast('Account created — welcome to LUXE Store', 'success');
      navigate(redirect);
    } catch (err) {
      setError((err as Error).message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <SeoHead title="Create Account" />
      <div className="border border-[var(--border)] bg-[var(--surface)] p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Membership</p>
        <h1 className="mt-2 font-serif-display text-3xl">Create Account</h1>

        {error && (
          <div role="alert" className="mt-4 border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="First name"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              required
              placeholder="Last name"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className="border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <input
            type="email"
            required
            placeholder="Email address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
          <input
            type="tel"
            placeholder="Phone number (optional)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
          <div>
            <PasswordInput
              id="register-password"
              minLength={8}
              placeholder="Password (8+ chars, uppercase, lowercase, number)"
              value={form.password}
              onChange={(val) => setForm({ ...form, password: val })}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-6 border-t border-[var(--border)] pt-5 text-center text-xs text-[var(--muted)]">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--accent)] underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email);
      setSent(true);
      setDevToken(res.devResetToken);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <SeoHead title="Recover Password" />
      <div className="border border-[var(--border)] bg-[var(--surface)] p-8">
        <h1 className="font-serif-display text-3xl">Recover Password</h1>
        {sent ? (
          <div className="mt-4 space-y-4 text-sm text-[var(--muted)]">
            <p>If an account exists for {email}, a 30-minute reset link has been dispatched.</p>
            {devToken && (
              <Link
                to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                className="block border border-[var(--accent)] p-3 text-center text-xs text-[var(--accent)]"
              >
                Development Mode: Proceed to Reset Password
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your account email"
              className="w-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Dispatching...' : 'Send Reset Link'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const addToast = useUiStore((s) => s.addToast);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = params.get('token') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authApi.resetPassword(token, password);
      addToast('Password updated — please sign in', 'success');
      navigate('/login');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <SeoHead title="Reset Password" />
      <div className="border border-[var(--border)] bg-[var(--surface)] p-8">
        <h1 className="font-serif-display text-3xl">Set New Password</h1>
        {error && <p className="mt-3 text-xs text-[var(--danger)]">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <PasswordInput
            id="reset-password"
            minLength={8}
            value={password}
            onChange={setPassword}
            placeholder="New password (8+ chars, uppercase & number)"
          />
          <Button type="submit" size="lg" className="w-full" disabled={loading || !token}>
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>
    </div>
  );
}

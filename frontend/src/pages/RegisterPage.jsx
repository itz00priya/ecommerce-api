import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { extractFieldErrors, parseApiError } from '../utils/errors';

export default function RegisterPage() {
  const { register, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    username: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!form.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!form.username.trim()) {
      errors.username = 'Username is required.';
    } else if (form.username.trim().length < 2) {
      errors.username = 'Username must be at least 2 characters.';
    }
    if (!form.password) {
      errors.password = 'Password is required.';
    } else if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        email: form.email.trim(),
        username: form.username.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      toast.success('Account created! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      const apiFields = extractFieldErrors(err);
      if (Object.keys(apiFields).length > 0) {
        setFieldErrors(apiFields);
      }
      const msg = parseApiError(err, 'Registration failed. Please check your details.');
      setServerError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (fieldName) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 transition focus:outline-none focus:ring-2 ${
      fieldErrors[fieldName]
        ? 'border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
        : 'border-slate-200 bg-slate-50 focus:border-brand-500 focus:bg-white focus:ring-brand-500/20'
    }`;

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center py-6 sm:py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <UserPlus className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Create an account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Join ShopKart to save your cart and track orders.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Email address *
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="you@example.com"
              className={inputClass('email')}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-username" className="mb-1.5 block text-sm font-medium text-slate-700">
              Username *
            </label>
            <input
              id="reg-username"
              type="text"
              autoComplete="username"
              value={form.username}
              onChange={(e) => updateField('username', e.target.value)}
              placeholder="johndoe"
              className={inputClass('username')}
            />
            {fieldErrors.username && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.username}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-medium text-slate-700">
              Phone <span className="text-slate-400">(optional)</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="+91 98765 43210"
              className={inputClass('phone')}
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password *
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="At least 8 characters"
              className={inputClass('password')}
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="mb-1.5 block text-sm font-medium text-slate-700">
              Confirm password *
            </label>
            <input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              placeholder="Re-enter password"
              className={inputClass('confirmPassword')}
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Spinner size="sm" />
                <span>Creating account...</span>
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}


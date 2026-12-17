import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowRight, Loader2, Lock, Mail } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { MachineXLogo } from '../../components/common/EngineeringIcons';

export function LoginPage() {
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const user = await login(data);
      toast.success('Welcome back', `Signed in as ${user.name}`);
      if (user.role === 'admin') navigate('/admin/dashboard');
      else if (user.role === 'manufacturer') navigate('/manufacturer/dashboard');
      else navigate('/app/dashboard');
    } catch (err) {
      toast.error('Sign in failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'Demo@1234');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 cad-grid-bg">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <MachineXLogo className="w-9 h-9" />
          <span className="text-xl font-bold text-slate-900 font-heading">MachineX CAD</span>
        </Link>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <h1 className="text-xl font-bold text-slate-900 font-heading">Sign in to your workspace</h1>
          <p className="text-xs text-slate-500 mt-1">
            Access 3D CAD DFM inspection, instant manufacturing quotes, and supplier portals.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="login-email">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  {...register('email', { required: 'Email is required' })}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="engineer@company.in"
                />
              </div>
              {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="login-password">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password', { required: 'Password is required' })}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="••••••••"
                />
              </div>
              {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              Sign In
            </button>
          </form>

          {/* Quick Demo Accounts (hidden in production unless VITE_SHOW_DEMO_LOGIN=true) */}
          {(import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_LOGIN === 'true') && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Quick Demo Credentials (Password: Demo@1234)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('customer@machinex.in')}
                  className="px-2 py-1.5 rounded-md border border-slate-200 hover:border-blue-500 text-xs font-medium text-slate-700"
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('manufacturer@machinex.in')}
                  className="px-2 py-1.5 rounded-md border border-slate-200 hover:border-blue-500 text-xs font-medium text-slate-700"
                >
                  Manufacturer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@machinex.in')}
                  className="px-2 py-1.5 rounded-md border border-slate-200 hover:border-blue-500 text-xs font-medium text-slate-700"
                >
                  Admin
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-slate-500">
            New to MachineX CAD?{' '}
            <Link to="/register" className="text-blue-600 font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}


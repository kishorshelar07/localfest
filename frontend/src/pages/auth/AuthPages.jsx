import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ArrowLeft, Loader2, Mail, Lock, User, Phone, Zap, MapPin, Ticket, Calendar, CheckCircle } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { authAPI, userAPI } from '../../api';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils';

// ─── Auth Layout ──────────────────────────────────────────────
const AuthLayout = ({ children, title, subtitle }) => (
  <div className="min-h-screen bg-[#F5F4FF] flex">
    {/* Left Panel */}
    <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden flex-col items-center justify-center p-12"
      style={{ background: 'linear-gradient(135deg, #0D0D1A 0%, #1A0D35 50%, #0D1A2E 100%)' }}>
      <div className="absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: 'linear-gradient(rgba(108,71,255,0.8) 1px,transparent 1px),linear-gradient(90deg,rgba(108,71,255,0.8) 1px,transparent 1px)', backgroundSize: '48px 48px' }} />
      <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full opacity-20"
        style={{ background: 'radial-gradient(circle, #6C47FF, transparent 70%)', filter: 'blur(50px)' }} />
      <div className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #FF6B35, transparent 70%)', filter: 'blur(50px)' }} />

      <div className="relative text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-12">
          <div className="w-11 h-11 rounded-xl bg-[#6C47FF] flex items-center justify-center shadow-lg shadow-[#6C47FF]/40">
            <Zap size={20} className="text-white fill-white" />
          </div>
          <span className="text-white text-2xl font-black">Local<span className="text-[#8B6FFF]">Fest</span></span>
        </Link>

        <h2 className="text-4xl font-black text-white mb-4 leading-tight">
          Discover India's<br />
          <span style={{ background: 'linear-gradient(135deg, #8B6FFF, #FF6B35)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            Best Local Events
          </span>
        </h2>
        <p className="text-white/50 text-base leading-relaxed max-w-xs mx-auto">
          Comedy shows, food festivals, workshops and more — all in your city.
        </p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mt-10">
          {[
            { icon: MapPin,   n: '500+',  l: 'Cities' },
            { icon: Calendar, n: '10K+',  l: 'Events' },
            { icon: Ticket,   n: '2L+',   l: 'Attendees' },
            { icon: Zap,      n: '₹0',    l: 'Fee on Free Events' },
          ].map((s) => (
            <div key={s.l} className="bg-white/5 border border-white/10 rounded-xl p-4">
              <s.icon size={16} className="text-[#8B6FFF] mb-2 mx-auto" />
              <div className="text-xl font-black text-white">{s.n}</div>
              <div className="text-white/40 text-xs mt-0.5">{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Right Panel — Form */}
    <div className="flex-1 flex items-center justify-center p-6 lg:p-10 overflow-y-auto">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-[#9B9BB5] hover:text-[#1A1A2E] text-sm font-semibold mb-8 transition-colors">
          <ArrowLeft size={14} /> Back to LocalFest
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-3xl font-black text-[#1A1A2E] mb-1">{title}</h1>
          <p className="text-[#9B9BB5] mb-8 font-medium">{subtitle}</p>
          {children}
        </motion.div>
      </div>
    </div>
  </div>
);

// ─── Input helper ─────────────────────────────────────────────
const Field = ({ label, error, children }) => (
  <div>
    {label && <label className="block text-sm font-bold text-[#1A1A2E] mb-1.5">{label}</label>}
    {children}
    {error && <p className="mt-1.5 text-xs text-red-500 font-semibold flex items-center gap-1">
      <span className="inline-block w-3 h-3 rounded-full bg-red-500 text-white text-[8px] flex items-center justify-center font-black">!</span>
      {error}
    </p>}
  </div>
);

// ══════════════════════════════════════════════════════════════
// LOGIN PAGE
// ══════════════════════════════════════════════════════════════
export function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();

  const schema = z.object({
    email:    z.string().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required'),
  });

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const from = location.state?.from?.pathname || null;

  const onSubmit = async (values) => {
    try {
      const { user } = await login(values);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}! 👋`);
      if (from) return navigate(from, { replace: true });
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'organizer') navigate('/organizer-dashboard');
      else navigate('/dashboard');
    } catch (err) {
      const errData = err?.response?.data;
      if (errData?.data?.requiresVerification) {
        navigate('/verify-email', { state: { userId: errData.data.userId, email: values.email } });
        toast('Please verify your email first.', { icon: '✉️' });
      } else {
        toast.error(getErrorMessage(err));
      }
    }
  };

  return (
    <AuthLayout title="Welcome back!" subtitle="Sign in to your LocalFest account.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Email address" error={errors.email?.message}>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
            <input {...register('email')} type="email" placeholder="you@example.com"
              className="input-field pl-10" autoComplete="email" />
          </div>
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
            <input {...register('password')} type={showPass ? 'text' : 'password'} placeholder="••••••••"
              className="input-field pl-10 pr-10" autoComplete="current-password" />
            <button type="button" onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9B9BB5] hover:text-[#1A1A2E]">
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        <div className="flex justify-end -mt-2">
          <Link to="/forgot-password" className="text-sm text-[#6C47FF] font-bold hover:underline">
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5 text-base mt-2">
          {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Sign In'}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-[#ECEAF8]" />
        <span className="text-xs font-semibold text-[#9B9BB5]">Don't have an account?</span>
        <div className="flex-1 h-px bg-[#ECEAF8]" />
      </div>

      <Link to="/register"
        className="flex items-center justify-center w-full py-3 rounded-xl border-2 border-[#ECEAF8] text-sm font-bold text-[#1A1A2E] hover:border-[#6C47FF] hover:text-[#6C47FF] hover:bg-[#F0ECFF] transition-all">
        Create Free Account
      </Link>
    </AuthLayout>
  );
}

// ══════════════════════════════════════════════════════════════
// REGISTER PAGE — with Role Selection
// ══════════════════════════════════════════════════════════════
export function RegisterPage() {
  const [showPass, setShowPass]   = useState(false);
  const [selectedRole, setSelectedRole] = useState('attendee'); // 'attendee' | 'organizer'
  const navigate = useNavigate();

  const schema = z.object({
    name:     z.string().min(2, 'Name must be at least 2 characters').max(100),
    email:    z.string().email('Enter a valid email'),
    password: z.string().min(8, 'Min 8 characters').regex(/[A-Z]/, 'Must have uppercase').regex(/[0-9]/, 'Must have a number'),
    phone:    z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit number').optional().or(z.literal('')),
    city:     z.string().optional(),
    // Organizer fields (optional unless organizer role)
    organizationName: z.string().optional(),
    orgDescription:   z.string().optional(),
  });

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      // Step 1: Register user (always as attendee first)
      const { data } = await authAPI.register({
        name:  values.name.trim(),
        email: values.email.toLowerCase().trim(),
        password: values.password,
        phone:    values.phone || undefined,
        city:     values.city || undefined,
      });

      const { userId } = data.data;

      // Step 2: If organizer chosen, submit application right after registration
      // (This is stored & applied after email verification)
      if (selectedRole === 'organizer') {
        // Store org details in sessionStorage to apply after verification
        sessionStorage.setItem('pendingOrgApp', JSON.stringify({
          organizationName: values.organizationName || values.name + "'s Events",
          description:      values.orgDescription || 'Event organizer on LocalFest',
        }));
      }

      toast.success('Account created! Check your email for OTP 📧');
      navigate('/verify-email', { state: { userId, email: values.email, intendedRole: selectedRole } });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const roleOptions = [
    {
      id:    'attendee',
      title: 'I want to attend events',
      desc:  'Discover & book tickets for local events',
      icon:  Ticket,
      color: '#6C47FF',
    },
    {
      id:    'organizer',
      title: 'I want to host events',
      desc:  'Create events & sell tickets on LocalFest',
      icon:  Calendar,
      color: '#FF6B35',
    },
  ];

  return (
    <AuthLayout title="Join LocalFest" subtitle="Create your free account in seconds.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

        {/* ── Role Selection ─────────────────────── */}
        <div>
          <label className="block text-sm font-bold text-[#1A1A2E] mb-2">I want to...</label>
          <div className="grid grid-cols-2 gap-3">
            {roleOptions.map((role) => (
              <button key={role.id} type="button"
                onClick={() => setSelectedRole(role.id)}
                className={`relative p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                  selectedRole === role.id
                    ? 'border-[#6C47FF] bg-[#F0ECFF]'
                    : 'border-[#ECEAF8] bg-white hover:border-[#6C47FF]/40'
                }`}>
                {selectedRole === role.id && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-[#6C47FF] rounded-full flex items-center justify-center">
                    <CheckCircle size={12} className="text-white fill-white" />
                  </div>
                )}
                <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-2"
                  style={{ background: `${role.color}15` }}>
                  <role.icon size={16} style={{ color: role.color }} />
                </div>
                <p className="text-xs font-black text-[#1A1A2E] leading-tight">{role.title}</p>
                <p className="text-[10px] text-[#9B9BB5] mt-0.5 leading-tight">{role.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* ── Basic fields ────────────────────────── */}
        <Field label="Full name" error={errors.name?.message}>
          <div className="relative">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
            <input {...register('name')} type="text" placeholder="Arjun Sharma"
              className="input-field pl-10" autoComplete="name" />
          </div>
        </Field>

        <Field label="Email address" error={errors.email?.message}>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
            <input {...register('email')} type="email" placeholder="you@example.com"
              className="input-field pl-10" autoComplete="email" />
          </div>
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
            <input {...register('password')} type={showPass ? 'text' : 'password'}
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              className="input-field pl-10 pr-10" autoComplete="new-password" />
            <button type="button" onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9B9BB5] hover:text-[#1A1A2E]">
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Mobile (optional)" error={errors.phone?.message}>
            <input {...register('phone')} type="tel" placeholder="9876543210" className="input-field text-sm" />
          </Field>
          <Field label="City (optional)">
            <input {...register('city')} type="text" placeholder="Pune" className="input-field text-sm" />
          </Field>
        </div>

        {/* ── Organizer extra fields ──────────────── */}
        <AnimatePresence>
          {selectedRole === 'organizer' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden">
              <div className="bg-[#FFF8F0] border border-[#FF6B35]/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar size={14} className="text-[#FF6B35]" />
                  <p className="text-xs font-black text-[#FF6B35] uppercase tracking-wide">Organizer Details</p>
                </div>
                <Field label="Organization / Brand Name" error={errors.organizationName?.message}>
                  <input {...register('organizationName')} type="text"
                    placeholder="e.g. PuneFest Events, My Comedy Club"
                    className="input-field text-sm" />
                </Field>
                <Field label="Tell us about your events" error={errors.orgDescription?.message}>
                  <textarea {...register('orgDescription')} rows={2}
                    placeholder="What kind of events do you organize?"
                    className="input-field text-sm resize-none" />
                </Field>
                <div className="text-xs text-[#9B9BB5] bg-white rounded-lg p-3 border border-[#ECEAF8]">
                  <span className="font-bold text-[#FF6B35]">Note:</span> After verifying your email, your organizer application will be reviewed by our admin team (usually within 24 hours). You can still browse events as an attendee meanwhile.
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5 text-base mt-2">
          {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : (
            selectedRole === 'organizer' ? 'Create Organizer Account' : 'Create Free Account'
          )}
        </button>

        <p className="text-xs text-[#9B9BB5] text-center">
          By creating an account, you agree to our{' '}
          <a href="#" className="text-[#6C47FF] font-bold hover:underline">Terms</a> &{' '}
          <a href="#" className="text-[#6C47FF] font-bold hover:underline">Privacy Policy</a>
        </p>
      </form>

      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-[#ECEAF8]" />
        <span className="text-xs font-semibold text-[#9B9BB5]">Already have an account?</span>
        <div className="flex-1 h-px bg-[#ECEAF8]" />
      </div>
      <Link to="/login"
        className="flex items-center justify-center w-full py-3 rounded-xl border-2 border-[#ECEAF8] text-sm font-bold text-[#1A1A2E] hover:border-[#6C47FF] hover:text-[#6C47FF] hover:bg-[#F0ECFF] transition-all">
        Sign In Instead
      </Link>
    </AuthLayout>
  );
}

// ══════════════════════════════════════════════════════════════
// VERIFY EMAIL — with organizer auto-apply
// ══════════════════════════════════════════════════════════════
export function VerifyEmailPage() {
  const [otp, setOtp]         = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const navigate   = useNavigate();
  const location   = useLocation();
  const { setUser, setAccessToken } = useAuthStore();

  const { userId, email, intendedRole } = location.state || {};

  if (!userId) { navigate('/register'); return null; }

  const handleInput = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < 5) document.getElementById(`otp-${idx + 1}`)?.focus();
    if (next.every((d) => d) && next.join('').length === 6) doVerify(next.join(''));
  };

  const handleKey = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) document.getElementById(`otp-${idx - 1}`)?.focus();
  };

  const doVerify = async (code) => {
    setLoading(true);
    try {
      const { data } = await authAPI.verifyEmail({ userId, otp: code });
      const accessToken = data.data.accessToken;
      const user        = data.data.user;

      // ── Set token IMMEDIATELY before any further API calls ──
      localStorage.setItem('accessToken', accessToken);
      api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      setAccessToken(accessToken);
      setUser(user);

      // ── Organizer: apply pending application ───────────────
      if (intendedRole === 'organizer') {
        const pending = sessionStorage.getItem('pendingOrgApp');
        if (pending) {
          try {
            const orgData = JSON.parse(pending);
            // Token is now set → this call will succeed
            await userAPI.applyAsOrganizer(orgData);
            sessionStorage.removeItem('pendingOrgApp');
            toast.success('Email verified! Organizer application submitted. Admin will review within 24 hours ✅');
          } catch (applyErr) {
            // Apply failed — show message, user can reapply from profile
            console.error('Org apply error:', applyErr);
            toast('Email verified! Please re-submit organizer application from your profile.', { icon: '📋', duration: 5000 });
          }
        }
        navigate('/dashboard');
      } else {
        toast.success('Email verified! Welcome to LocalFest 🎉');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setOtp(['', '', '', '', '', '']);
      document.getElementById('otp-0')?.focus();
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await authAPI.resendOtp(userId);
      toast.success('New OTP sent!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally { setResending(false); }
  };

  return (
    <AuthLayout title="Check Your Email" subtitle={`We sent a 6-digit OTP to ${email || 'your email'}`}>
      <div className="bg-[#F0ECFF] rounded-2xl p-5 mb-6 text-center">
        <div className="w-14 h-14 bg-[#6C47FF] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#6C47FF]/30">
          <Mail size={24} className="text-white" />
        </div>
        <p className="text-sm font-bold text-[#1A1A2E]">OTP sent to</p>
        <p className="text-[#6C47FF] font-black text-sm mt-0.5">{email}</p>
      </div>

      <div className="flex justify-center gap-3 mb-6">
        {otp.map((digit, idx) => (
          <input key={idx} id={`otp-${idx}`} type="text" inputMode="numeric"
            maxLength={1} value={digit}
            onChange={(e) => handleInput(e.target.value, idx)}
            onKeyDown={(e) => handleKey(e, idx)}
            className={`w-12 h-14 text-center text-2xl font-black border-2 rounded-xl outline-none transition-all
              ${digit ? 'border-[#6C47FF] bg-[#F0ECFF] text-[#6C47FF]' : 'border-[#ECEAF8] text-[#1A1A2E]'}
              focus:border-[#6C47FF] focus:ring-4 focus:ring-[#6C47FF]/15`} />
        ))}
      </div>

      <button onClick={() => otp.join('').length === 6 && doVerify(otp.join(''))}
        disabled={loading || otp.join('').length < 6}
        className="btn-primary w-full py-3.5 text-base mb-4">
        {loading ? <Loader2 size={18} className="animate-spin" /> : 'Verify & Continue'}
      </button>

      <p className="text-center text-sm text-[#9B9BB5] font-medium">
        Didn't receive it?{' '}
        <button onClick={resend} disabled={resending}
          className="text-[#6C47FF] font-black hover:underline disabled:opacity-50">
          {resending ? 'Sending...' : 'Resend OTP'}
        </button>
      </p>
    </AuthLayout>
  );
}

// ══════════════════════════════════════════════════════════════
// FORGOT PASSWORD
// ══════════════════════════════════════════════════════════════
export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const { register, handleSubmit, watch, formState: { isSubmitting, errors } } = useForm({
    resolver: zodResolver(z.object({ email: z.string().email('Enter a valid email') })),
  });

  const onSubmit = async (values) => {
    try {
      await authAPI.forgotPassword(values.email);
      setEmail(values.email);
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AuthLayout title="Forgot Password?" subtitle="No worries — we'll send a reset link to your email.">
      {sent ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="text-center py-4">
          <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border-2 border-green-100">
            <CheckCircle size={32} className="text-green-500" />
          </div>
          <h3 className="font-black text-xl mb-2 text-[#1A1A2E]">Email Sent!</h3>
          <p className="text-[#9B9BB5] text-sm mb-1">We sent a reset link to</p>
          <p className="text-[#6C47FF] font-black text-sm mb-6">{email}</p>
          <p className="text-xs text-[#9B9BB5]">Check your spam folder if you don't see it.</p>
          <Link to="/login" className="btn-primary mt-6 inline-flex">Back to Sign In</Link>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label="Email address" error={errors.email?.message}>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
              <input {...register('email')} type="email" placeholder="you@example.com" className="input-field pl-10" />
            </div>
          </Field>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5 text-base">
            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Send Reset Link'}
          </button>
          <Link to="/login" className="flex items-center justify-center gap-1.5 text-sm text-[#9B9BB5] hover:text-[#1A1A2E] mt-2 font-semibold">
            <ArrowLeft size={14} />Back to Sign In
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}

// ══════════════════════════════════════════════════════════════
// RESET PASSWORD
// ══════════════════════════════════════════════════════════════
export function ResetPasswordPage() {
  const [showPass, setShowPass] = useState(false);
  const [done, setDone]         = useState(false);
  const navigate = useNavigate();
  const token = window.location.pathname.split('/').pop();

  const schema = z.object({
    password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
    confirm:  z.string(),
  }).refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ password }) => {
    try {
      await authAPI.resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AuthLayout title="Create New Password" subtitle="Choose a strong password for your account.">
      {done ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6">
          <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-500" />
          </div>
          <h3 className="font-black text-xl mb-2">Password Updated!</h3>
          <p className="text-[#9B9BB5] text-sm">Redirecting to sign in...</p>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label="New Password" error={errors.password?.message}>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
              <input {...register('password')} type={showPass ? 'text' : 'password'}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                className="input-field pl-10 pr-10" autoComplete="new-password" />
              <button type="button" onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9B9BB5] hover:text-[#1A1A2E]">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>
          <Field label="Confirm Password" error={errors.confirm?.message}>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
              <input {...register('confirm')} type={showPass ? 'text' : 'password'}
                placeholder="Repeat your new password"
                className="input-field pl-10" autoComplete="new-password" />
            </div>
          </Field>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5 text-base">
            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Update Password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
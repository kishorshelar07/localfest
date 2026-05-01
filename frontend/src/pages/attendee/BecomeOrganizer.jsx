import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, CheckCircle, Clock, ArrowRight, Loader2,
  Building2, Globe, Instagram, Twitter, Facebook,
  AlertCircle, Ticket, BarChart3, QrCode, IndianRupee
} from 'lucide-react';
import { userAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils';

const schema = z.object({
  organizationName: z.string().min(2, 'Organization name is required').max(200),
  description:      z.string().min(30, 'Please write at least 30 characters').max(2000),
  website:          z.string().url('Enter a valid URL (https://...)').optional().or(z.literal('')),
  instagram:        z.string().optional(),
  facebook:         z.string().optional(),
  twitter:          z.string().optional(),
});

const BENEFITS = [
  { icon: Ticket,      title: 'Sell Tickets',     desc: 'Free + paid tickets with Razorpay' },
  { icon: BarChart3,   title: 'Live Analytics',    desc: 'Real-time sales & revenue dashboard' },
  { icon: QrCode,      title: 'QR Check-in',       desc: 'Instant attendee check-in system' },
  { icon: IndianRupee, title: '95% Revenue',        desc: 'Only 5% platform fee on paid events' },
];

export default function BecomeOrganizer() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuthStore();
  const [submitted, setSubmitted] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  // Already an organizer — redirect
  if (user?.role === 'organizer') {
    navigate('/organizer-dashboard');
    return null;
  }

  const onSubmit = async (values) => {
    try {
      await userAPI.applyAsOrganizer({
        organizationName: values.organizationName.trim(),
        description:      values.description.trim(),
        website:          values.website || undefined,
        socialLinks: {
          instagram: values.instagram || undefined,
          facebook:  values.facebook  || undefined,
          twitter:   values.twitter   || undefined,
        },
      });

      setSubmitted(true);
      toast.success('Application submitted! Admin will review within 24 hours.');
    } catch (err) {
      const msg = err?.response?.data?.message || getErrorMessage(err);
      // Already applied — show as success
      if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('pending')) {
        setSubmitted(true);
        toast('Your application is already under review.', { icon: '📋' });
      } else {
        toast.error(msg);
      }
    }
  };

  // ── Success State ──────────────────────────────────────────
  if (submitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg mx-auto">
        <div className="bg-white rounded-2xl border border-[#ECEAF8] overflow-hidden"
          style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
          {/* Success banner */}
          <div className="bg-gradient-to-br from-[#6C47FF] to-[#4824DC] px-8 py-10 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
              className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={40} className="text-white" />
            </motion.div>
            <h2 className="text-2xl font-black text-white mb-2">Application Submitted!</h2>
            <p className="text-white/70 text-sm">Your organizer application is under review</p>
          </div>

          <div className="p-8">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 mb-6">
              <Clock size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-amber-800 text-sm">Review in progress</p>
                <p className="text-amber-700 text-xs mt-0.5 leading-relaxed">
                  Our admin team reviews applications within <strong>24 hours</strong>.
                  You'll receive an email once approved.
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {[
                'Your account stays active as an attendee',
                'You can still book tickets and explore events',
                'Once approved, organizer dashboard unlocks automatically',
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle size={12} className="text-green-600" />
                  </div>
                  <p className="text-sm text-[#6B6B8A] font-medium">{item}</p>
                </div>
              ))}
            </div>

            <button onClick={() => navigate('/dashboard')}
              className="btn-primary w-full py-3">
              Back to Dashboard
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // ── Application Form ────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1 h-6 rounded-full bg-[#FF6B35]" />
          <span className="text-xs font-black text-[#FF6B35] uppercase tracking-widest">Organizer Program</span>
        </div>
        <h1 className="text-3xl font-black text-[#1A1A2E]">Host Events on LocalFest</h1>
        <p className="text-[#6B6B8A] mt-1.5 text-base">
          Apply to become an organizer and reach thousands of locals in your city.
        </p>
      </div>

      {/* Benefits */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        {BENEFITS.map((b, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="bg-white rounded-xl border border-[#ECEAF8] p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F0ECFF] flex items-center justify-center flex-shrink-0">
              <b.icon size={18} className="text-[#6C47FF]" />
            </div>
            <div>
              <p className="font-black text-sm text-[#1A1A2E]">{b.title}</p>
              <p className="text-xs text-[#9B9BB5] mt-0.5">{b.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}
        className="bg-white rounded-2xl border border-[#ECEAF8] overflow-hidden"
        style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>

        {/* Form header */}
        <div className="px-6 py-4 border-b border-[#ECEAF8] bg-[#F5F4FF]">
          <h2 className="font-black text-[#1A1A2E]">Organizer Application</h2>
          <p className="text-xs text-[#9B9BB5] mt-0.5">All fields marked * are required</p>
        </div>

        <div className="p-6 space-y-5">

          {/* Organization name */}
          <div>
            <label className="block text-sm font-black text-[#1A1A2E] mb-1.5">
              Organization / Brand Name *
            </label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
              <input {...register('organizationName')}
                placeholder="e.g. PuneFest Events, Nashik Comedy Club"
                className={`input-field pl-10 ${errors.organizationName ? 'error' : ''}`} />
            </div>
            {errors.organizationName && (
              <p className="mt-1.5 text-xs text-red-500 font-semibold flex items-center gap-1">
                <AlertCircle size={11} />{errors.organizationName.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-black text-[#1A1A2E] mb-1.5">
              Tell us about your events *
            </label>
            <textarea {...register('description')} rows={4}
              placeholder="What kind of events do you organize? Who is your target audience? What cities do you operate in?"
              className={`input-field resize-none ${errors.description ? 'error' : ''}`} />
            {errors.description ? (
              <p className="mt-1.5 text-xs text-red-500 font-semibold flex items-center gap-1">
                <AlertCircle size={11} />{errors.description.message}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#9B9BB5]">Minimum 30 characters</p>
            )}
          </div>

          {/* Website */}
          <div>
            <label className="block text-sm font-black text-[#1A1A2E] mb-1.5">
              Website <span className="text-[#9B9BB5] font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]" />
              <input {...register('website')}
                placeholder="https://yourwebsite.com"
                className={`input-field pl-10 ${errors.website ? 'error' : ''}`} />
            </div>
            {errors.website && (
              <p className="mt-1.5 text-xs text-red-500 font-semibold flex items-center gap-1">
                <AlertCircle size={11} />{errors.website.message}
              </p>
            )}
          </div>

          {/* Social links */}
          <div>
            <label className="block text-sm font-black text-[#1A1A2E] mb-2">
              Social Links <span className="text-[#9B9BB5] font-normal">(optional)</span>
            </label>
            <div className="space-y-2.5">
              {[
                { icon: Instagram, field: 'instagram', placeholder: 'https://instagram.com/yourpage', color: '#E1306C' },
                { icon: Facebook,  field: 'facebook',  placeholder: 'https://facebook.com/yourpage',  color: '#1877F2' },
                { icon: Twitter,   field: 'twitter',   placeholder: 'https://twitter.com/yourhandle', color: '#1DA1F2' },
              ].map(({ icon: Icon, field, placeholder, color }) => (
                <div key={field} className="relative">
                  <Icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color }} />
                  <input {...register(field)} placeholder={placeholder} className="input-field pl-10 text-sm" />
                </div>
              ))}
            </div>
          </div>

          {/* Info note */}
          <div className="bg-[#F0ECFF] border border-[#6C47FF]/15 rounded-xl p-4 flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#6C47FF] flex items-center justify-center flex-shrink-0">
              <Zap size={15} className="text-white fill-white" />
            </div>
            <div>
              <p className="text-sm font-black text-[#6C47FF]">What happens next?</p>
              <p className="text-xs text-[#6B6B8A] mt-1 leading-relaxed">
                Our team reviews your application within <strong>24 hours</strong>.
                Once approved, you'll get full access to the organizer dashboard —
                create events, sell tickets, track revenue, and check in attendees via QR.
              </p>
            </div>
          </div>

          {/* Submit */}
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5 text-base">
            {isSubmitting ? (
              <><Loader2 size={18} className="animate-spin" /> Submitting Application...</>
            ) : (
              <>Submit Application <ArrowRight size={16} /></>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

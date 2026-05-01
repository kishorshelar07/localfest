import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, ChevronRight, ChevronLeft, Check, Loader2, Upload, X } from 'lucide-react';
import { organizerAPI } from '../../api';
import { CATEGORIES } from '../../constants';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils';

const STEPS = ['Basic Info', 'Date & Venue', 'Tickets', 'Images', 'Review'];

const stepSchemas = [
  z.object({
    title: z.string().min(5, 'Title must be at least 5 characters').max(200),
    category: z.string().min(1, 'Please select a category'),
    description: z.string().min(50, 'Please add a description (min 50 characters)'),
    tags: z.string().optional(),
  }),
  z.object({
    startDate: z.string().min(1, 'Start date required'),
    endDate: z.string().min(1, 'End date required'),
    startTime: z.string().min(1, 'Start time required'),
    endTime: z.string().min(1, 'End time required'),
    venueName: z.string().min(1, 'Venue name required'),
    venueAddress: z.string().min(1, 'Address required'),
    venueCity: z.string().min(1, 'City required'),
    venueState: z.string().min(1, 'State required'),
    venuePincode: z.string().optional(),
  }),
  z.object({}),
  z.object({}),
];

const defaultTicket = { name: 'General', price: 0, totalQuantity: 100, maxPerPerson: 4, description: '', perks: '' };

export default function CreateEvent() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [tickets, setTickets] = useState([{ ...defaultTicket, id: Date.now() }]);
  const [coverImage, setCoverImage] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, trigger, getValues, watch, formState: { errors } } = useForm({
    resolver: zodResolver(stepSchemas[Math.min(step, stepSchemas.length - 1)]),
    mode: 'onBlur',
  });

  const addTicket = () => setTickets([...tickets, { ...defaultTicket, name: 'VIP', id: Date.now() }]);
  const removeTicket = (id) => tickets.length > 1 && setTickets(tickets.filter((t) => t.id !== id));
  const updateTicket = (id, field, value) => setTickets(tickets.map((t) => t.id === id ? { ...t, [field]: value } : t));

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image too large (max 5MB)'); return; }
    setCoverImage(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleImagesChange = (e) => {
    const files = Array.from(e.target.files);
    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024).slice(0, 8);
    setImages((prev) => [...prev, ...valid].slice(0, 8));
    setImagePreviews((prev) => [...prev, ...valid.map((f) => URL.createObjectURL(f))].slice(0, 8));
  };

  const nextStep = async () => {
    if (step < stepSchemas.length - 1) {
      const valid = await trigger();
      if (!valid && step < 2) return;
    }
    if (step < STEPS.length - 1) setStep(step + 1);
  };

  const handleFinalSubmit = async () => {
    const values = getValues();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('category', values.category);
      formData.append('description', values.description);
      formData.append('tags', JSON.stringify(values.tags?.split(',').map((t) => t.trim()).filter(Boolean) || []));
      formData.append('startDate', values.startDate);
      formData.append('endDate', values.endDate);
      formData.append('startTime', values.startTime);
      formData.append('endTime', values.endTime);
      formData.append('venue[name]', values.venueName);
      formData.append('venue[address]', values.venueAddress);
      formData.append('venue[city]', values.venueCity);
      formData.append('venue[state]', values.venueState);
      formData.append('venue[pincode]', values.venuePincode || '');
      formData.append('isOnline', 'false');
      formData.append('ticketTypes', JSON.stringify(tickets.map((t) => ({
        name: t.name,
        price: parseFloat(t.price) || 0,
        totalQuantity: parseInt(t.totalQuantity) || 100,
        maxPerPerson: parseInt(t.maxPerPerson) || 4,
        description: t.description,
        perks: t.perks ? t.perks.split(',').map((p) => p.trim()).filter(Boolean) : [],
      }))));

      if (coverImage) formData.append('coverImage', coverImage);
      images.forEach((img) => formData.append('images', img));

      const { data } = await organizerAPI.createEvent(formData);
      toast.success('Event created as draft!');
      navigate('/organizer-dashboard/events');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const values = getValues();

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-bold text-2xl mb-2">Create New Event</h1>
      <p className="text-text-muted text-sm mb-6">Fill in the details and submit for admin review.</p>

      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center gap-2 flex-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all ${i < step ? 'bg-primary text-white' : i === step ? 'bg-primary text-white ring-4 ring-primary/20' : 'bg-gray-100 text-text-hint'}`}>
                {i < step ? <Check size={13} /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-1 rounded-full transition-all ${i < step ? 'bg-primary' : 'bg-gray-100'}`} />
              )}
            </div>
          ))}
        </div>
        <p className="text-sm font-semibold text-text-primary">{STEPS[step]}</p>
        <p className="text-xs text-text-hint">Step {step + 1} of {STEPS.length}</p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
          <div className="bg-white rounded-2xl shadow-card p-6 space-y-5">

            {/* STEP 1: Basic Info */}
            {step === 0 && (
              <>
                <div>
                  <label className="input-label">Event Title *</label>
                  <input {...register('title')} placeholder="e.g. Summer Comedy Night 2025" className="input-field" />
                  {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
                </div>
                <div>
                  <label className="input-label">Category *</label>
                  <select {...register('category')} className="input-field">
                    <option value="">Select a category</option>
                    {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
                  </select>
                  {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
                </div>
                <div>
                  <label className="input-label">Description *</label>
                  <textarea {...register('description')} rows={6} placeholder="Tell attendees what makes your event special..." className="input-field resize-none" />
                  {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
                </div>
                <div>
                  <label className="input-label">Tags <span className="text-text-hint font-normal">(comma separated)</span></label>
                  <input {...register('tags')} placeholder="comedy, standup, pune, weekend" className="input-field" />
                </div>
              </>
            )}

            {/* STEP 2: Date & Venue */}
            {step === 1 && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="input-label">Start Date *</label>
                    <input {...register('startDate')} type="date" min={new Date().toISOString().split('T')[0]} className="input-field" />
                    {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate.message}</p>}
                  </div>
                  <div>
                    <label className="input-label">End Date *</label>
                    <input {...register('endDate')} type="date" className="input-field" />
                    {errors.endDate && <p className="text-red-500 text-xs mt-1">{errors.endDate.message}</p>}
                  </div>
                  <div>
                    <label className="input-label">Start Time *</label>
                    <input {...register('startTime')} type="time" className="input-field" />
                  </div>
                  <div>
                    <label className="input-label">End Time *</label>
                    <input {...register('endTime')} type="time" className="input-field" />
                  </div>
                </div>
                <div className="border-t border-[var(--border)] pt-4">
                  <p className="font-semibold text-sm mb-3">Venue Details</p>
                  <div className="space-y-3">
                    <div>
                      <label className="input-label">Venue Name *</label>
                      <input {...register('venueName')} placeholder="e.g. The Comedy Store, Phoenix Mall" className="input-field" />
                      {errors.venueName && <p className="text-red-500 text-xs mt-1">{errors.venueName.message}</p>}
                    </div>
                    <div>
                      <label className="input-label">Address *</label>
                      <input {...register('venueAddress')} placeholder="Full address" className="input-field" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="input-label">City *</label>
                        <input {...register('venueCity')} placeholder="Pune" className="input-field" />
                        {errors.venueCity && <p className="text-red-500 text-xs mt-1">{errors.venueCity.message}</p>}
                      </div>
                      <div>
                        <label className="input-label">State *</label>
                        <input {...register('venueState')} placeholder="Maharashtra" className="input-field" />
                      </div>
                      <div>
                        <label className="input-label">Pincode</label>
                        <input {...register('venuePincode')} placeholder="411001" className="input-field" />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STEP 3: Ticket Types */}
            {step === 2 && (
              <div className="space-y-4">
                {tickets.map((ticket, idx) => (
                  <div key={ticket.id} className="border-2 border-[var(--border)] rounded-xl p-4 relative">
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-semibold text-sm">Ticket Type {idx + 1}</p>
                      {tickets.length > 1 && (
                        <button onClick={() => removeTicket(ticket.id)} className="text-red-400 hover:text-red-600">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="input-label">Name *</label>
                        <input value={ticket.name} onChange={(e) => updateTicket(ticket.id, 'name', e.target.value)} placeholder="General / VIP / Early Bird" className="input-field" />
                      </div>
                      <div>
                        <label className="input-label">Price (₹) — 0 for free</label>
                        <input value={ticket.price} onChange={(e) => updateTicket(ticket.id, 'price', e.target.value)} type="number" min="0" step="1" placeholder="0" className="input-field" />
                      </div>
                      <div>
                        <label className="input-label">Total Quantity</label>
                        <input value={ticket.totalQuantity} onChange={(e) => updateTicket(ticket.id, 'totalQuantity', e.target.value)} type="number" min="1" className="input-field" />
                      </div>
                      <div>
                        <label className="input-label">Max Per Person</label>
                        <input value={ticket.maxPerPerson} onChange={(e) => updateTicket(ticket.id, 'maxPerPerson', e.target.value)} type="number" min="1" max="10" className="input-field" />
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="input-label">Perks <span className="text-text-hint font-normal">(comma separated)</span></label>
                      <input value={ticket.perks} onChange={(e) => updateTicket(ticket.id, 'perks', e.target.value)} placeholder="Free entry, Backstage access, Goodie bag" className="input-field" />
                    </div>
                  </div>
                ))}
                <button onClick={addTicket} className="btn-secondary w-full">
                  <Plus size={16} /> Add Another Ticket Type
                </button>
              </div>
            )}

            {/* STEP 4: Images */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <label className="input-label">Cover Image * <span className="text-text-hint font-normal">(main event photo)</span></label>
                  {coverPreview ? (
                    <div className="relative">
                      <img src={coverPreview} className="w-full h-48 object-cover rounded-xl" />
                      <button onClick={() => { setCoverImage(null); setCoverPreview(null); }}
                        className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow hover:bg-red-50">
                        <X size={14} className="text-red-500" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-40 border-2 border-dashed border-[var(--border)] rounded-xl cursor-pointer hover:border-primary hover:bg-primary-50 transition-all">
                      <Upload size={24} className="text-text-hint mb-2" />
                      <p className="text-sm text-text-muted font-medium">Click to upload cover image</p>
                      <p className="text-xs text-text-hint mt-1">JPG, PNG, WebP · Max 5MB</p>
                      <input type="file" className="hidden" accept="image/*" onChange={handleCoverChange} />
                    </label>
                  )}
                </div>
                <div>
                  <label className="input-label">Gallery Images <span className="text-text-hint font-normal">(up to 8)</span></label>
                  <div className="grid grid-cols-4 gap-2">
                    {imagePreviews.map((src, i) => (
                      <div key={i} className="relative aspect-square">
                        <img src={src} className="w-full h-full object-cover rounded-lg" />
                        <button onClick={() => { setImages((prev) => prev.filter((_, j) => j !== i)); setImagePreviews((prev) => prev.filter((_, j) => j !== i)); }}
                          className="absolute top-1 right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow">
                          <X size={10} className="text-red-500" />
                        </button>
                      </div>
                    ))}
                    {imagePreviews.length < 8 && (
                      <label className="aspect-square border-2 border-dashed border-[var(--border)] rounded-lg flex items-center justify-center cursor-pointer hover:border-primary hover:bg-primary-50 transition-all">
                        <Plus size={20} className="text-text-hint" />
                        <input type="file" className="hidden" accept="image/*" multiple onChange={handleImagesChange} />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: Review */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="bg-primary-50 rounded-xl p-4">
                  <h3 className="font-bold mb-3 text-primary">Event Summary</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-text-hint">Title:</span> <span className="font-medium">{values.title}</span></p>
                    <p><span className="text-text-hint">Category:</span> <span className="font-medium capitalize">{values.category}</span></p>
                    <p><span className="text-text-hint">Date:</span> <span className="font-medium">{values.startDate} to {values.endDate}</span></p>
                    <p><span className="text-text-hint">Venue:</span> <span className="font-medium">{values.venueName}, {values.venueCity}</span></p>
                    <p><span className="text-text-hint">Tickets:</span> <span className="font-medium">{tickets.length} type(s): {tickets.map((t) => `${t.name} (₹${t.price})`).join(', ')}</span></p>
                    <p><span className="text-text-hint">Cover:</span> <span className="font-medium">{coverImage ? '✓ Uploaded' : '⚠ Missing'}</span></p>
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                  <p className="font-semibold mb-1">📋 What happens next?</p>
                  <p>Your event will be saved as a draft. Click "Submit for Review" on the events page to send it to our admin team. Events are typically reviewed within 24 hours.</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-6">
        <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}
          className="btn-secondary px-5 disabled:opacity-40">
          <ChevronLeft size={16} /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button onClick={nextStep} className="btn-primary px-6">
            Next <ChevronRight size={16} />
          </button>
        ) : (
          <button onClick={handleFinalSubmit} disabled={submitting} className="btn-primary px-6">
            {submitting ? <Loader2 size={16} className="animate-spin" /> : '✓ Create Event'}
          </button>
        )}
      </div>
    </div>
  );
}

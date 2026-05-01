import { format, formatDistanceToNow, isAfter, isBefore } from 'date-fns';

// ─── Class Name helper ─────────────────────────────────────────────────────────
export const cn = (...classes) => classes.filter(Boolean).join(' ');

// ─── Date utilities ────────────────────────────────────────────────────────────
export const formatDate = (date, fmt = 'dd MMM yyyy') => {
  if (!date) return '';
  return format(new Date(date), fmt);
};

export const formatDateTime = (date, time) => {
  if (!date) return '';
  const d = new Date(date);
  const dateStr = format(d, 'EEE, dd MMM yyyy');
  return time ? `${dateStr} • ${time}` : dateStr;
};

export const formatRelativeTime = (date) => {
  if (!date) return '';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const isEventUpcoming = (startDate) => isAfter(new Date(startDate), new Date());
export const isEventPast = (endDate) => isBefore(new Date(endDate), new Date());

// ─── Currency ─────────────────────────────────────────────────────────────────
export const formatCurrency = (amount) => {
  if (amount === 0) return 'Free';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
};

// ─── Distance ─────────────────────────────────────────────────────────────────
export const formatDistance = (meters) => {
  if (!meters) return '';
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
};

// ─── Truncate text ────────────────────────────────────────────────────────────
export const truncate = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
};

// ─── Get initials ─────────────────────────────────────────────────────────────
export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
};

// ─── Cloudinary URL transformer ───────────────────────────────────────────────
export const getCloudinaryUrl = (url, options = {}) => {
  if (!url || !url.includes('cloudinary.com')) return url;
  const { width = 800, height, quality = 'auto', format = 'auto' } = options;
  const transformations = [`w_${width}`, `q_${quality}`, `f_${format}`];
  if (height) transformations.push(`h_${height}`);
  return url.replace('/upload/', `/upload/${transformations.join(',')}/`);
};

// ─── Status badge colors ──────────────────────────────────────────────────────
export const getStatusColor = (status) => {
  const map = {
    approved: 'success',
    pending_approval: 'warning',
    draft: 'muted',
    rejected: 'error',
    cancelled: 'error',
    completed: 'muted',
    paid: 'success',
    pending: 'warning',
    failed: 'error',
    refunded: 'muted',
    confirmed: 'success',
  };
  return map[status] || 'muted';
};

// ─── Get error message ────────────────────────────────────────────────────────
export const getErrorMessage = (error) => {
  return error?.response?.data?.message || error?.message || 'Something went wrong';
};

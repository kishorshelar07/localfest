export const CATEGORIES = [
  { id: 'music', label: 'Music', emoji: '🎵', color: '#6C47FF' },
  { id: 'comedy', label: 'Comedy', emoji: '😂', color: '#FF6B35' },
  { id: 'workshop', label: 'Workshop', emoji: '🛠️', color: '#0EA5E9' },
  { id: 'food', label: 'Food & Drink', emoji: '🍔', color: '#22C55E' },
  { id: 'sports', label: 'Sports', emoji: '⚽', color: '#F59E0B' },
  { id: 'art', label: 'Art', emoji: '🎨', color: '#EC4899' },
  { id: 'cultural', label: 'Cultural', emoji: '🎭', color: '#8B5CF6' },
  { id: 'networking', label: 'Networking', emoji: '🤝', color: '#14B8A6' },
  { id: 'kids', label: 'Kids', emoji: '🎡', color: '#F43F5E' },
  { id: 'fitness', label: 'Fitness', emoji: '💪', color: '#10B981' },
  { id: 'tech', label: 'Tech', emoji: '💻', color: '#3B82F6' },
  { id: 'other', label: 'Other', emoji: '✨', color: '#6B7280' },
];

export const POPULAR_CITIES = [
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { name: 'Nashik', state: 'Maharashtra', lat: 19.9975, lng: 73.7898 },
  { name: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { name: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { name: 'Vadodara', state: 'Gujarat', lat: 22.3072, lng: 73.1812 },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { name: 'Mangalore', state: 'Karnataka', lat: 12.9141, lng: 74.8560 },
  { name: 'Agra', state: 'Uttar Pradesh', lat: 27.1767, lng: 78.0081 },
  { name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { name: 'Ranchi', state: 'Jharkhand', lat: 23.3441, lng: 85.3096 },
];

export const EVENT_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
};

export const BOOKING_STATUS = {
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  ATTENDED: 'attended',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

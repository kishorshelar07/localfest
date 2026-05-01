import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import { eventAPI, userAPI, bookingAPI } from '../api';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../utils';

// ─── Geolocation hook ─────────────────────────────────────────────────────────
export const useGeolocation = () => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
      { timeout: 10000 }
    );
  }, []);

  return { location, error, loading, getLocation };
};

// ─── Events hooks ─────────────────────────────────────────────────────────────
export const useFeaturedEvents = () => {
  return useQuery({
    queryKey: ['events', 'featured'],
    queryFn: async () => {
      const { data } = await eventAPI.getFeatured();
      return data.data.events;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useTrendingEvents = (city) => {
  return useQuery({
    queryKey: ['events', 'trending', city],
    queryFn: async () => {
      const { data } = await eventAPI.getTrending({ city });
      return data.data.events;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useEventBySlug = (slug) => {
  return useQuery({
    queryKey: ['event', slug],
    queryFn: async () => {
      const { data } = await eventAPI.getBySlug(slug);
      return data.data;
    },
    enabled: !!slug,
    staleTime: 2 * 60 * 1000,
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await eventAPI.getCategories();
      return data.data.categories;
    },
    staleTime: 30 * 60 * 1000,
  });
};

// ─── Save/Unsave event ────────────────────────────────────────────────────────
export const useSaveEvent = () => {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const saveMutation = useMutation({
    mutationFn: (eventId) => userAPI.saveEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries(['savedEvents']);
      toast.success('Event saved! ❤️');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const unsaveMutation = useMutation({
    mutationFn: (eventId) => userAPI.unsaveEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries(['savedEvents']);
      toast.success('Removed from saved');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return { saveMutation, unsaveMutation, isAuthenticated };
};

// ─── My Bookings ──────────────────────────────────────────────────────────────
export const useMyBookings = (params = {}) => {
  return useQuery({
    queryKey: ['myBookings', params],
    queryFn: async () => {
      const { data } = await userAPI.getMyBookings(params);
      return data;
    },
    staleTime: 1 * 60 * 1000,
  });
};

// ─── Intersection Observer (infinite scroll) ──────────────────────────────────
export const useIntersectionObserver = (callback, options = {}) => {
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) callback();
    }, { threshold: 0.1, ...options });

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [callback]);

  return ref;
};

// ─── Debounce hook ────────────────────────────────────────────────────────────
export const useDebounce = (value, delay = 300) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
};

// ─── Local city selection ─────────────────────────────────────────────────────
export const useSelectedCity = () => {
  const [city, setCity] = useState(() => localStorage.getItem('selectedCity') || '');

  const updateCity = useCallback((newCity) => {
    setCity(newCity);
    localStorage.setItem('selectedCity', newCity);
  }, []);

  return { city, setCity: updateCity };
};

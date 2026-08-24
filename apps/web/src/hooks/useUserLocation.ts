import { useState } from 'react';
import { CITY_CENTROIDS, calculateHaversineDistanceKm } from '@ticket-booking/shared';

export interface UserLocationState {
  lat: number | null;
  lng: number | null;
  cityName: string | null;
  isDetected: boolean;
  loading: boolean;
  error: string | null;
}

const STORAGE_KEY = 'ticketvault_user_location';

export function useUserLocation() {
  const [location, setLocation] = useState<UserLocationState>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {}
    return {
      lat: null,
      lng: null,
      cityName: null,
      isDetected: false,
      loading: false,
      error: null
    };
  });

  const detectLocation = (onSuccess?: (cityName: string) => void) => {
    if (!navigator.geolocation) {
      setLocation((prev) => ({
        ...prev,
        loading: false,
        error: 'Geolocation is not supported by your browser.'
      }));
      return;
    }

    setLocation((prev) => ({ ...prev, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        let detectedCity = 'Mumbai';

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
            {
              headers: {
                'Accept-Language': 'en'
              }
            }
          );

          if (res.ok) {
            const data = await res.json();
            const rawCity =
              data.address?.city ||
              data.address?.town ||
              data.address?.state_district ||
              data.address?.state;

            if (rawCity) {
              const matchedKey = Object.keys(CITY_CENTROIDS).find(
                (k) => rawCity.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(rawCity.toLowerCase())
              );
              detectedCity = matchedKey || rawCity;
            }
          }
        } catch {
          let closestCity = 'Mumbai';
          let minDistance = Infinity;

          Object.entries(CITY_CENTROIDS).forEach(([city, coords]) => {
            const dist = calculateHaversineDistanceKm(lat, lng, coords.lat, coords.lng);
            if (dist < minDistance) {
              minDistance = dist;
              closestCity = city;
            }
          });

          detectedCity = closestCity;
        }

        const newState: UserLocationState = {
          lat,
          lng,
          cityName: detectedCity,
          isDetected: true,
          loading: false,
          error: null
        };

        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
        } catch {}

        setLocation(newState);
        onSuccess?.(detectedCity);
      },
      (err) => {
        let msg = 'Could not detect your current location. Defaulting to manual selection.';
        if (err.code === err.PERMISSION_DENIED) {
          msg = 'Location permission denied. Please select your city manually.';
        }
        setLocation((prev) => ({
          ...prev,
          loading: false,
          error: msg
        }));
      },
      { timeout: 8000 }
    );
  };

  return {
    location,
    detectLocation
  };
}

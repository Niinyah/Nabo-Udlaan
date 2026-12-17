import * as Location from 'expo-location';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { COPENHAGEN, MAX_DISTANCE_FROM_COPENHAGEN_M, distanceMeters, type LatLng } from '@/utils/geo';
import { useAuth } from './AuthContext';

type LocationState = {
  coords: LatLng;
  /** 'device' = real GPS, 'fallback' = no permission, no GPS or outside Copenhagen */
  source: 'device' | 'fallback';
  /** False until we've tried to get the location. */
  ready: boolean;
};

const START: LocationState = { coords: COPENHAGEN, source: 'fallback', ready: false };

/** Ask for permission and read the phone's position. Falls back to Copenhagen. */
async function getLocation(): Promise<LocationState> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { ...START, ready: true };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
    // The app is only for Copenhagen. Far away (or a simulator in California), use Copenhagen.
    if (distanceMeters(coords, COPENHAGEN) > MAX_DISTANCE_FROM_COPENHAGEN_M) {
      return { ...START, ready: true };
    }
    return { coords, source: 'device', ready: true };
  } catch {
    return { ...START, ready: true };
  }
}

const LocationContext = createContext<LocationState>(START);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LocationState>(START);
  const { user } = useAuth();

  // Ask for the location once someone is logged in (not on the login screen).
  useEffect(() => {
    if (!user) return;
    let active = true;
    getLocation().then((result) => {
      if (active) setState(result);
    });
    return () => {
      active = false;
    };
  }, [user]);

  return <LocationContext.Provider value={state}>{children}</LocationContext.Provider>;
}

export function useUserLocation() {
  return useContext(LocationContext);
}

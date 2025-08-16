import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import type { TempUnit } from '../app/weatherConfig';

const OPENWEATHER_API_KEY = 'a1dcc1e91fd05d05529715d14742093c'; // <-- Replace with your OpenWeatherMap API key
const CACHE_KEY = 'last_temp_cache';

export function useCurrentTemperature(unit: TempUnit = 'metric') {
  const [temp, setTemp] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      // Try to load cached value first
      try {
        const cacheStr = await AsyncStorage.getItem(CACHE_KEY + unit);
        if (cacheStr) {
          const cache = JSON.parse(cacheStr);
          setTemp(cache.temp);
          setLastUpdated(cache.timestamp);
        }
      } catch {}
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Location permission denied');
          setLoading(false);
          return;
        }
        const loc = await Location.getLastKnownPositionAsync();
        let lat, lon;
        if (loc && Date.now() - loc.timestamp < 5 * 60 * 1000) {
          lat = loc.coords.latitude;
          lon = loc.coords.longitude;
        } else {
          const freshLoc = await Location.getCurrentPositionAsync({});
          lat = freshLoc.coords.latitude;
          lon = freshLoc.coords.longitude;
        }
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${unit}&appid=${OPENWEATHER_API_KEY}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Weather fetch failed');
        const data = await res.json();
        setTemp(data.main.temp);
        setLastUpdated(Date.now());
        await AsyncStorage.setItem(CACHE_KEY + unit, JSON.stringify({ temp: data.main.temp, timestamp: Date.now() }));
      } catch (e: any) {
        setError(e.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    })();
  }, [unit]);

  return { temp, error, loading, lastUpdated };
}

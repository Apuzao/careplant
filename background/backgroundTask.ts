import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundFetch from 'expo-background-fetch';
import { BackgroundFetchResult } from 'expo-background-fetch';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
// no react-native imports needed here

import { STORAGE_KEYS } from '../constants/Storage';

export const BACKGROUND_TASK_NAME = 'temperature-check-task';

const OPENWEATHER_API_KEY = 'a1dcc1e91fd05d05529715d14742093c';

async function fetchCurrentTemp(unit: 'metric' | 'imperial') {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') return { temp: null, error: 'no-permission' } as const;
    const last = await Location.getLastKnownPositionAsync();
    let lat: number, lon: number;
    if (last && Date.now() - last.timestamp < 10 * 60 * 1000) {
      lat = last.coords.latitude;
      lon = last.coords.longitude;
    } else {
      const fresh = await Location.getCurrentPositionAsync({});
      lat = fresh.coords.latitude;
      lon = fresh.coords.longitude;
    }
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${unit}&appid=${OPENWEATHER_API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return { temp: null, error: 'fetch-failed' } as const;
    const data = await res.json();
    return { temp: data.main?.temp ?? null, error: null } as const;
  } catch {
    return { temp: null, error: 'exception' } as const;
  }
}

async function sendTempNotification(current: number | null, threshold: number | null, unit: 'metric' | 'imperial', cause: 'threshold' | 'cold') {
  if (Constants.appOwnership === 'expo') return; // skip in Expo Go
  const unitLabel = unit === 'metric' ? 'C' : 'F';
  const title = cause === 'cold' ? '🥶 Cold Weather Alert' : '🌡️ Temperature Alert';
  const body =
    cause === 'cold'
      ? `It's ${current}°${unitLabel} (≤ ${unit === 'metric' ? 10 : 50}°${unitLabel}). Bring your plant inside!`
      : `It's ${current}°${unitLabel} (below ${threshold}°${unitLabel}). Bring your plant inside!`;
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      data: { type: 'temperature', current, threshold, unit: unitLabel },
      color: '#388e3c',
    },
    trigger: null,
  });
}

TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
  try {
    const [minTempStr, unit, plantInsideStr] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.MIN_TEMP),
      AsyncStorage.getItem(STORAGE_KEYS.UNIT),
      AsyncStorage.getItem(STORAGE_KEYS.PLANT_INSIDE),
    ]);
    const minTemp = minTempStr ? Number(minTempStr) : null;
    const plantInside = plantInsideStr === 'true';
    const u = (unit === 'imperial' ? 'imperial' : 'metric') as 'metric' | 'imperial';

  if (plantInside) return BackgroundFetchResult.NoData;

    const { temp, error } = await fetchCurrentTemp(u);
  if (error || temp == null) return BackgroundFetchResult.Failed;

    const tempF = u === 'metric' ? (temp * 9) / 5 + 32 : temp;
    if (minTemp !== null && temp < minTemp) {
      await sendTempNotification(temp, minTemp, u, 'threshold');
    }
    if (tempF <= 50) {
      await sendTempNotification(temp, u === 'metric' ? 10 : 50, u, 'cold');
    }
  return BackgroundFetchResult.NewData;
  } catch {
  return BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundTaskAsync(intervalMinutes: number) {
  try {
    // Android requires minimum ~15 minutes. We'll clamp values.
    const minimumInterval = 15; // minutes
    const minutes = Math.max(intervalMinutes, minimumInterval);
    await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK_NAME, {
      minimumInterval: minutes * 60, // seconds
      stopOnTerminate: false,
      startOnBoot: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function unregisterBackgroundTaskAsync() {
  try {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_TASK_NAME);
    return true;
  } catch {
    return false;
  }
}

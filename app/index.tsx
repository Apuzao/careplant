import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LogBox, Platform, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Appbar, Button, DefaultTheme, Modal, Provider as PaperProvider, Portal, Snackbar, Switch, Text } from 'react-native-paper';
import { registerBackgroundTaskAsync, unregisterBackgroundTaskAsync } from '../background/backgroundTask';
import { STORAGE_KEYS } from '../constants/Storage';
import { useCurrentTemperature } from '../hooks/useCurrentTemperature';
import WeatherConfig, { TempUnit } from './weatherConfig';

// Hide Expo Go warning about remote push notifications removal in SDK 53
LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications (remote notifications) functionality provided by expo-notifications was removed from Expo Go with the release of SDK 53',
  'Use a development build instead of Expo Go',
]);

const plantTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#388e3c', // Green
    accent: '#a5d6a7', // Light green
    background: '#e8f5e9', // Very light green
    surface: '#ffffff',
    text: '#1b5e20',
    onSurface: '#388e3c',
    placeholder: '#81c784',
    notification: '#43a047',
  },
};

export default function Home() {
  const [minTemp, setMinTemp] = useState<number | null>(null);
  const [unit, setUnit] = useState<TempUnit>('metric');
  const { temp, loading, error, lastUpdated } = useCurrentTemperature(unit);
  const notifiedRef = useRef(false);
  const coldNotifiedRef = useRef(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [plantInside, setPlantInside] = useState(false);
  const [frequency, setFrequency] = useState('5'); // in minutes, default 5
  const [pendingFrequency, setPendingFrequency] = useState(frequency);
  const notificationInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const isExpoGo = Constants.appOwnership === 'expo';

  const sendTemperatureNotification = useCallback((current: number | null, threshold: number | null, cause: 'threshold' | 'set' | 'cold') => {
    if (isExpoGo) return; // skip notifications on Expo Go to avoid warnings
    const unitLabel = unit === 'metric' ? 'C' : 'F';
    const title =
      cause === 'set' ? '🌱 Alert Saved' :
      cause === 'cold' ? '🥶 Cold Weather Alert' : '🌡️ Temperature Alert';
    const body =
      cause === 'set'
        ? `Alert at ${threshold}°${unitLabel} stored.${current !== null ? ` Current: ${current}°${unitLabel}.` : ''}`
        : cause === 'cold'
        ? `It's ${current}°${unitLabel} (≤ ${unit === 'metric' ? 10 : 50}°${unitLabel}). Bring your plant inside!`
        : `It's ${current}°${unitLabel} (below ${threshold}°${unitLabel}). Bring your plant inside!`;
    Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { type: 'temperature', current, threshold, unit: unitLabel },
        color: '#388e3c',
        ...(Platform.OS === 'android' ? { channelId: 'temperature-alerts' } : {}),
      },
      trigger: null,
    });
  }, [unit, isExpoGo]);

  // Request notification permissions on mount
  useEffect(() => {
    if (isExpoGo) return;
    Notifications.requestPermissionsAsync();
  }, [isExpoGo]);

  // Hydrate saved settings on mount
  useEffect(() => {
    (async () => {
      try {
        const [minStr, unitStr, insideStr, freqStr] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.MIN_TEMP),
          AsyncStorage.getItem(STORAGE_KEYS.UNIT),
          AsyncStorage.getItem(STORAGE_KEYS.PLANT_INSIDE),
          AsyncStorage.getItem(STORAGE_KEYS.FREQUENCY),
        ]);
        if (minStr !== null) setMinTemp(Number(minStr));
        if (unitStr === 'imperial' || unitStr === 'metric') setUnit(unitStr as TempUnit);
        if (insideStr !== null) setPlantInside(insideStr === 'true');
        if (freqStr) {
          setFrequency(freqStr);
          setPendingFrequency(freqStr);
        }
      } catch {}
    })();
  }, []);

  // Clear interval on unmount
  useEffect(() => {
    return () => {
      if (notificationInterval.current) clearInterval(notificationInterval.current);
    };
  }, []);

  // Set up periodic notification check
  useEffect(() => {
    if (plantInside) {
      if (notificationInterval.current) clearInterval(notificationInterval.current);
      return;
    }
    if (notificationInterval.current) clearInterval(notificationInterval.current);
    notificationInterval.current = setInterval(() => {
      const tempF = temp == null ? null : (unit === 'metric' ? (temp * 9) / 5 + 32 : temp);
      if (
        minTemp !== null &&
        temp !== null &&
        !loading &&
        !error &&
        !plantInside &&
        temp < minTemp &&
        !notifiedRef.current
      ) {
        sendTemperatureNotification(temp, minTemp, 'threshold');
        notifiedRef.current = true;
      }
      // Auto-cold alert at ≤ 50°F (≈10°C) regardless of user threshold
      if (
        tempF !== null &&
        tempF <= 50 &&
        !loading &&
        !error &&
        !plantInside &&
        !coldNotifiedRef.current
      ) {
        sendTemperatureNotification(temp, unit === 'metric' ? 10 : 50, 'cold');
        coldNotifiedRef.current = true;
      }
      if (minTemp !== null && temp !== null && temp >= minTemp) {
        notifiedRef.current = false;
      }
      if (tempF !== null && tempF > 50) {
        coldNotifiedRef.current = false;
      }
    }, parseInt(frequency, 10) * 60 * 1000);
    return () => {
      if (notificationInterval.current) clearInterval(notificationInterval.current);
    };
  }, [plantInside, frequency, minTemp, temp, loading, error, unit, sendTemperatureNotification]);

  // Immediate notification on first load if needed
  useEffect(() => {
    if (
      !plantInside &&
      minTemp !== null &&
      temp !== null &&
      !loading &&
      !error &&
      temp < minTemp &&
      !notifiedRef.current
    ) {
      sendTemperatureNotification(temp, minTemp, 'threshold');
      notifiedRef.current = true;
    }
    const tempF = temp == null ? null : (unit === 'metric' ? (temp * 9) / 5 + 32 : temp);
    if (!plantInside && tempF !== null && tempF <= 50 && !loading && !error && !coldNotifiedRef.current) {
      sendTemperatureNotification(temp, unit === 'metric' ? 10 : 50, 'cold');
      coldNotifiedRef.current = true;
    }
    if (minTemp !== null && temp !== null && temp >= minTemp) {
      notifiedRef.current = false;
    }
  }, [plantInside, minTemp, temp, loading, error, unit, sendTemperatureNotification]);

  // Ensure notifications display when app is foregrounded (skip on Expo Go)
  useEffect(() => {
    if (isExpoGo) return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }, [isExpoGo]);

  // Create Android notification channel once
  useEffect(() => {
    (async () => {
      if (isExpoGo) return;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('temperature-alerts', {
          name: 'Temperature Alerts',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#388e3c',
        });
      }
    })();
  }, [isExpoGo]);

  const handleSetMinTemp = (value: number | null) => {
    setMinTemp(value);
    if (value === null) {
      AsyncStorage.removeItem(STORAGE_KEYS.MIN_TEMP);
    } else {
      AsyncStorage.setItem(STORAGE_KEYS.MIN_TEMP, String(value));
    }
    if (value !== null) {
      setSnackbarMessage(`Alert set: ${value}°${unit === 'metric' ? 'C' : 'F'}`);
      setSnackbarVisible(true);
      // Do not send an OS notification on set; only show in-app confirmation
    }
  };

  // Persist unit changes
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.UNIT, unit).catch(() => {});
  }, [unit]);

  // Persist plantInside changes
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.PLANT_INSIDE, String(plantInside)).catch(() => {});
  }, [plantInside]);

  // Persist frequency; register/unregister background task accordingly
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.FREQUENCY, frequency).catch(() => {});
    if (isExpoGo) return;
    if (Platform.OS !== 'android') return;
    // Register background task when plant is outside; unregister otherwise
    (async () => {
      if (plantInside) {
        await unregisterBackgroundTaskAsync();
      } else {
        await registerBackgroundTaskAsync(parseInt(frequency, 10));
      }
    })();
  }, [frequency, plantInside, isExpoGo]);

  return (
    <PaperProvider theme={plantTheme}>
      <View style={styles.root}>
        <Appbar.Header style={{ backgroundColor: plantTheme.colors.primary }}>
          <Appbar.Content title="CarePlant" titleStyle={{ color: '#fff', fontWeight: 'bold', fontSize: 22 }} />
          <Appbar.Action icon="cog" color="#fff" onPress={() => setSettingsVisible(true)} />
        </Appbar.Header>
        {minTemp !== null && (
          <Text style={styles.alertSet}>
            Temperature set: {minTemp}°{unit === 'metric' ? 'C' : 'F'}
          </Text>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
          <Text style={{ marginRight: 12, color: plantTheme.colors.text, fontSize: 16 }}>Plant is inside</Text>
          <Switch value={plantInside} onValueChange={setPlantInside} color={plantTheme.colors.primary} />
        </View>
        <View style={styles.container}>
          <WeatherConfig onSet={handleSetMinTemp} onUnitChange={setUnit} unit={unit} />
          {loading ? (
            <ActivityIndicator animating={true} size="large" color={plantTheme.colors.primary} style={{ marginTop: 24 }} />
          ) : (
            <>
              <Text style={styles.info}>
                {error ? `Error: ${error}` :
                  temp !== null ? `Current temperature: ${temp}°${unit === 'metric' ? 'C' : 'F'}` : ''}
              </Text>
              {lastUpdated && (
                <Text style={styles.updated}>
                  Last updated: {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                </Text>
              )}
            </>
          )}
        </View>
        <Snackbar
          visible={snackbarVisible}
          onDismiss={() => setSnackbarVisible(false)}
          duration={2000}
          style={{ backgroundColor: plantTheme.colors.primary }}
        >
          {snackbarMessage}
        </Snackbar>
        <Portal>
          <Modal visible={settingsVisible} onDismiss={() => setSettingsVisible(false)} contentContainerStyle={styles.modal}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: plantTheme.colors.primary, marginBottom: 16 }}>Settings</Text>
            <View style={{ width: '100%', marginBottom: 16 }}>
              <Text style={{ fontSize: 16, color: plantTheme.colors.text, marginBottom: 8, textAlign: 'left', marginLeft: 2 }}>Notification Frequency</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Button
                  mode="outlined"
                  onPress={() => {
                    // Cycle through options
                    const options = ['5', '15', '30', '60'];
                    const idx = options.indexOf(pendingFrequency);
                    setPendingFrequency(options[(idx + 1) % options.length]);
                  }}
                  style={{ borderRadius: 20, minWidth: 170, marginRight: 32 }}
                >
                  {pendingFrequency === '60' ? '1 hour' : `${pendingFrequency} min`}
                </Button>
                <Button
                  mode="contained"
                  onPress={() => {
                    setFrequency(pendingFrequency);
                    const label = pendingFrequency === '60' ? '1 hour' : `${pendingFrequency} min`;
                    setSnackbarMessage(`Frequency set: ${label}`);
                    setSnackbarVisible(true);
                  }}
                  style={{ borderRadius: 20, minWidth: 70 }}
                >
                  Set
                </Button>
              </View>
            </View>
            <Button mode="contained" onPress={() => setSettingsVisible(false)} style={{ marginTop: 16 }}>
              Close
            </Button>
          </Modal>
        </Portal>
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: plantTheme.colors.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: plantTheme.colors.background,
    paddingHorizontal: 24,
  },
  info: {
    marginTop: 16,
    fontSize: 16,
    color: plantTheme.colors.text,
    textAlign: 'center',
  },
  updated: {
    marginTop: 4,
    fontSize: 13,
    color: plantTheme.colors.placeholder,
    textAlign: 'center',
  },
  modal: {
    backgroundColor: plantTheme.colors.surface,
    padding: 24,
    margin: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  alertSet: {
    backgroundColor: plantTheme.colors.accent,
    color: plantTheme.colors.primary,
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
    paddingVertical: 6,
    marginTop: 4,
    marginBottom: 0,
    borderRadius: 8,
    alignSelf: 'center',
    minWidth: 120,
  },
});

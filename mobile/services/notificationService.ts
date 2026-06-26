/**
 * Push Notification Service
 * 
 * Configures expo-notifications to receive alerts.
 * Requests user permissions and fetches the device push token for registration.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import * as Device from 'expo-device';

// Configure notification behavior when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  /**
   * Request notification permissions and fetch the device token
   */
  async registerForPushNotifications(): Promise<string | null> {
    let token: string | null = null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F78',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return null;
      }

      // Fetch Expo push token
      try {
        const expoToken = (await Notifications.getExpoPushTokenAsync({
          projectId: process.env.EXPO_PUBLIC_PROJECT_ID || undefined, // Set in app.json extra eas projectId
        })).data;
        token = expoToken;
        console.log('FCM/Expo Push Token:', token);
      } catch (error) {
        console.error('Error fetching Expo Push Token:', error);
      }
    } else {
      console.log('Must use physical device for Push Notifications');
    }

    return token;
  }

  /**
   * Configure notification listener callbacks
   */
  setupListeners(
    onNotificationReceived: (notification: Notifications.Notification) => void,
    onNotificationResponse: (response: Notifications.NotificationResponse) => void
  ) {
    const receivedSub = Notifications.addNotificationReceivedListener(onNotificationReceived);
    const responseSub = Notifications.addNotificationResponseReceivedListener(onNotificationResponse);

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }

  /**
   * Trigger a local immediate notification
   */
  async scheduleLocalNotification(title: string, body: string, data: Record<string, any> = {}) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null, // trigger immediately
    });
  }
}

export const notificationService = new NotificationService();

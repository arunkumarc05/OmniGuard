/**
 * Firebase Cloud Messaging (FCM) Service
 * 
 * Sends high-priority push notifications to emergency contacts.
 * Notifications include the emergency details and a live tracking link.
 */

import { getMessaging } from '../config/firebase';

interface PushNotificationPayload {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

interface EmergencyPushPayload {
  contactTokens: string[];
  userName: string;
  emergencyId: string;
  dashboardUrl: string;
  riskLevel?: string;
}

/**
 * Send a single push notification via FCM.
 */
export async function sendPushNotification(
  payload: PushNotificationPayload
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const messaging = getMessaging();
    const messageId = await messaging.send({
      token: payload.token,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data,
      android: {
        priority: 'high',
        notification: {
          channelId: 'emergency',
          priority: 'max',
          sound: 'default',
          vibrateTimingsMillis: [0, 500, 200, 500],
          color: '#E53E3E',
        },
      },
      apns: {
        headers: {
          'apns-priority': '10',
          'apns-push-type': 'alert',
        },
        payload: {
          aps: {
            alert: {
              title: payload.title,
              body: payload.body,
            },
            sound: 'default',
            badge: 1,
            'content-available': 1,
          },
        },
      },
    });

    console.log(`✅ Push sent — Message ID: ${messageId}`);
    return { success: true, messageId };
  } catch (error: any) {
    console.error(`❌ Push notification failed:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send emergency push notifications to all contacts with FCM tokens.
 * Uses multicast for efficiency when sending to multiple devices.
 */
export async function sendEmergencyPushToContacts(
  payload: EmergencyPushPayload
): Promise<{ successCount: number; failureCount: number }> {
  const { contactTokens, userName, emergencyId, dashboardUrl, riskLevel } = payload;

  if (contactTokens.length === 0) {
    console.log('⚠️  No FCM tokens available for push notifications');
    return { successCount: 0, failureCount: 0 };
  }

  const riskEmoji = {
    low: '⚠️',
    medium: '🟠',
    high: '🔴',
    critical: '🚨',
  }[riskLevel || 'medium'] || '🚨';

  const title = `${riskEmoji} EMERGENCY — ${userName} needs help!`;
  const body = `An SOS has been triggered. Tap to view live location and details.`;

  try {
    const messaging = getMessaging();
    const response = await messaging.sendEachForMulticast({
      tokens: contactTokens,
      notification: {
        title,
        body,
      },
      data: {
        type: 'emergency',
        emergencyId,
        dashboardUrl,
        riskLevel: riskLevel || 'medium',
        userName,
        timestamp: new Date().toISOString(),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'emergency',
          priority: 'max',
          sound: 'default',
          vibrateTimingsMillis: [0, 500, 200, 500],
          color: '#E53E3E',
        },
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
            'content-available': 1,
          },
        },
      },
    });

    console.log(`📬 Push multicast: ${response.successCount} success, ${response.failureCount} failed`);

    // Log individual failures for debugging
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        console.error(`   Failed for token index ${idx}:`, resp.error?.message);
      }
    });

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error: any) {
    console.error('❌ Push multicast failed:', error.message);
    return { successCount: 0, failureCount: contactTokens.length };
  }
}

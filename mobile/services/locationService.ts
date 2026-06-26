/**
 * Location Tracking Service
 * 
 * Manages foreground and background GPS tracking.
 * Captures high-accuracy coordinates and streams them to the Socket.io server.
 */

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { socketService } from './socketService';

export const LOCATION_TRACKING_TASK = 'background-location-tracking';

// Define the background task for location tracking
TaskManager.defineTask(LOCATION_TRACKING_TASK, async ({ data, error }) => {
  if (error) {
    console.error('❌ Background Location Task Error:', error);
    return;
  }
  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    if (locations && locations.length > 0) {
      const location = locations[0];
      const { latitude, longitude, accuracy, heading, speed } = location.coords;
      
      console.log(`📍 Background GPS Ping: ${latitude}, ${longitude}`);
      
      // Emit location update via Socket.io
      if (socketService.isConnected()) {
        socketService.emitLocationUpdate({
          latitude,
          longitude,
          accuracy: accuracy || 0,
          heading: heading || 0,
          speed: speed || 0,
          timestamp: new Date(location.timestamp).toISOString(),
        });
      }
    }
  }
});

class LocationService {
  private activeEmergencyId: string | null = null;

  /**
   * Request location permissions (foreground & background)
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        console.warn('Location foreground permission denied');
        return false;
      }

      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus !== 'granted') {
        console.warn('Location background permission denied');
        // On iOS, background permission may require secondary steps or user confirmation in settings
      }

      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  /**
   * Get current high-accuracy location
   */
  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      const hasPermission = await Location.getForegroundPermissionsAsync();
      if (!hasPermission.granted) {
        const granted = await this.requestPermissions();
        if (!granted) return null;
      }

      return await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  }

  /**
   * Translate coordinates to a readable address
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<string> {
    try {
      const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (addresses && addresses.length > 0) {
        const addr = addresses[0];
        const parts = [
          addr.name,
          addr.streetNumber,
          addr.street,
          addr.district,
          addr.city,
          addr.region,
          addr.country
        ].filter(Boolean);
        return parts.join(', ') || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      }
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    } catch (error) {
      console.error('Error reverse geocoding location:', error);
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }
  }

  /**
   * Start streaming background location updates
   */
  async startBackgroundTracking(emergencyId: string): Promise<boolean> {
    this.activeEmergencyId = emergencyId;
    
    try {
      const hasPermission = await Location.getBackgroundPermissionsAsync();
      if (!hasPermission.granted) {
        console.warn('⚠️ Background location permission not granted. Starting foreground tracking fallback.');
        // If background permission is not granted, we can stream using foreground updates
        await this.startForegroundTrackingOnly();
        return false;
      }

      const isTaskRegistered = await TaskManager.isTaskRegisteredAsync(LOCATION_TRACKING_TASK);
      if (!isTaskRegistered) {
        console.warn('Task manager task not registered yet.');
      }

      await Location.startLocationUpdatesAsync(LOCATION_TRACKING_TASK, {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 10000, // Update every 10 seconds
        distanceInterval: 5,  // Or every 5 meters
        foregroundService: {
          notificationTitle: 'OmniGuard Emergency Service Active',
          notificationBody: 'Streaming your live location to emergency contacts.',
          notificationColor: '#E53E3E',
        },
      });

      console.log('🚀 Background GPS tracking started for emergency:', emergencyId);
      return true;
    } catch (error) {
      console.error('Failed to start background tracking:', error);
      // Fallback to foreground tracking only
      await this.startForegroundTrackingOnly();
      return false;
    }
  }

  /**
   * Stop background location updates
   */
  async stopBackgroundTracking(): Promise<void> {
    try {
      const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TRACKING_TASK);
      if (isRunning) {
        await Location.stopLocationUpdatesAsync(LOCATION_TRACKING_TASK);
        console.log('⏹️ Background GPS tracking stopped.');
      }
      this.activeEmergencyId = null;
    } catch (error) {
      console.error('Failed to stop background tracking:', error);
    }
  }

  /**
   * Fallback: Foreground location polling when background service is unavailable
   */
  private foregroundInterval: NodeJS.Timeout | null = null;
  
  private async startForegroundTrackingOnly(): Promise<void> {
    if (this.foregroundInterval) clearInterval(this.foregroundInterval);
    
    console.log('⚠️ Foreground-only tracking started.');
    
    // Poll every 10 seconds
    this.foregroundInterval = setInterval(async () => {
      try {
        const loc = await this.getCurrentLocation();
        if (loc && socketService.isConnected()) {
          socketService.emitLocationUpdate({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            accuracy: loc.coords.accuracy || 0,
            heading: loc.coords.heading || 0,
            speed: loc.coords.speed || 0,
            timestamp: new Date(loc.timestamp).toISOString(),
          });
          console.log(`📍 Foreground GPS Ping: ${loc.coords.latitude}, ${loc.coords.longitude}`);
        }
      } catch (err) {
        console.error('Error in foreground tracking fallback:', err);
      }
    }, 10000);
  }

  stopForegroundTracking(): void {
    if (this.foregroundInterval) {
      clearInterval(this.foregroundInterval);
      this.foregroundInterval = null;
      console.log('⏹️ Foreground-only tracking stopped.');
    }
  }
}

export const locationService = new LocationService();

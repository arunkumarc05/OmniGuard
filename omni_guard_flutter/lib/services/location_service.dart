import 'dart:async';
import 'package:geolocator/geolocator.dart';
import 'package:geocoding/geocoding.dart';

class LocationService {
  static StreamSubscription<Position>? _positionStreamSub;

  static Future<bool> checkAndRequestPermissions() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      return false;
    }

    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        return false;
      }
    }

    if (permission == LocationPermission.deniedForever) {
      return false;
    }

    return true;
  }

  static Future<Position?> getCurrentPosition() async {
    try {
      final hasPerm = await checkAndRequestPermissions();
      if (!hasPerm) return null;

      return await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
        timeLimit: const Duration(seconds: 10),
      );
    } catch (e) {
      print('Location error: $e');
      return await Geolocator.getLastKnownPosition();
    }
  }

  static Future<String> getAddressFromCoordinates(double lat, double lng) async {
    try {
      final placemarks = await placemarkFromCoordinates(lat, lng);
      if (placemarks.isNotEmpty) {
        final place = placemarks.first;
        final parts = [
          place.street,
          place.subLocality,
          place.locality,
          place.administrativeArea,
          place.postalCode,
        ].where((p) => p != null && p.isNotEmpty).toList();
        return parts.join(', ');
      }
    } catch (e) {
      print('Geocoding error: $e');
    }
    return '${lat.toStringAsFixed(5)}, ${lng.toStringAsFixed(5)}';
  }

  static void startContinuousTracking({
    required Function(Position position) onLocationUpdate,
    int intervalSeconds = 3,
    int distanceFilterMeters = 2,
  }) {
    stopContinuousTracking();

    const LocationSettings locationSettings = LocationSettings(
      accuracy: LocationAccuracy.bestForNavigation,
      distanceFilter: 2,
    );

    _positionStreamSub = Geolocator.getPositionStream(
      locationSettings: locationSettings,
    ).listen(
      (Position position) {
        onLocationUpdate(position);
      },
      onError: (err) {
        print('GPS stream error: $err');
      },
    );
  }

  static void stopContinuousTracking() {
    _positionStreamSub?.cancel();
    _positionStreamSub = null;
  }
}

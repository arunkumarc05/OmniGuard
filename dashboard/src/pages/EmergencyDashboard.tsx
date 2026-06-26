import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { GoogleMap, useJsApiLoader, Marker, Circle } from '@react-google-maps/api';
import { AlertCircle, Clock, Navigation, Shield, Phone, Activity } from 'lucide-react';
import axios from 'axios';

interface LocationData {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: string;
}

interface EmergencyData {
  userId: string;
  triggerMethod: string;
  triggerPhrase: string;
  startTime: string;
  status: 'active' | 'resolved' | 'falseAlarm';
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  userProfile?: {
    name: string;
    phone: string;
    bloodType: string;
    allergies: string;
  };
}

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const SOCKET_SERVER_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// We use a placeholder key here. In production, this must be a restricted API key.
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'YOUR_GOOGLE_MAPS_API_KEY';

export default function EmergencyDashboard() {
  const { id } = useParams<{ id: string }>();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [emergencyData, setEmergencyData] = useState<EmergencyData | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  const fetchEmergencyDetails = useCallback(async () => {
    try {
      // In a real app, this endpoint would be authenticated via token
      const response = await axios.get(`${SOCKET_SERVER_URL}/emergency/${id}/evidence`);
      if (response.data && response.data.emergency) {
        setEmergencyData(response.data.emergency);
      }
    } catch (error) {
      console.error('Failed to fetch emergency details:', error);
    }
  }, [id]);

  useEffect(() => {
    fetchEmergencyDetails();

    const newSocket = io(SOCKET_SERVER_URL, {
      query: { emergencyId: id },
      transports: ['websocket'],
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      setConnectionStatus('connected');
      newSocket.emit('joinEmergencyRoom', id);
    });

    newSocket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    newSocket.on('locationUpdate', (data: LocationData) => {
      setLocation(data);
    });

    newSocket.on('emergencyStatusUpdate', (data: { status: string }) => {
      setEmergencyData(prev => prev ? { ...prev, status: data.status as any } : null);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [id, fetchEmergencyDetails]);

  if (!isLoaded || connectionStatus === 'connecting' && !location) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>Connecting to secure emergency stream...</p>
      </div>
    );
  }

  const defaultCenter = { lat: 0, lng: 0 };
  const center = location ? { lat: location.lat, lng: location.lng } : defaultCenter;

  return (
    <div className="dashboard-container">
      <header className="header">
        <div className="logo">
          <Shield size={28} />
          GuardianVoice
        </div>
        <div className={`status-badge ${emergencyData?.status === 'active' ? 'status-active' : ''}`}>
          {emergencyData?.status === 'active' && <div className="pulse-dot"></div>}
          {emergencyData?.status === 'active' ? 'ACTIVE EMERGENCY' : emergencyData?.status?.toUpperCase() || 'UNKNOWN STATUS'}
        </div>
      </header>

      <main className="main-content">
        <aside className="sidebar">
          <div className="card">
            <h2><AlertCircle size={20} color="var(--accent-red)" /> Incident Details</h2>
            <div className="info-row">
              <span className="info-label">Trigger</span>
              <span className="info-value">{emergencyData?.triggerMethod || 'Voice Activation'}</span>
            </div>
            {emergencyData?.triggerPhrase && (
              <div className="info-row">
                <span className="info-label">Phrase</span>
                <span className="info-value">"{emergencyData.triggerPhrase}"</span>
              </div>
            )}
            <div className="info-row">
              <span className="info-label">Risk Level</span>
              <span className="info-value" style={{ color: emergencyData?.riskLevel === 'Critical' ? 'var(--accent-red)' : 'inherit' }}>
                {emergencyData?.riskLevel || 'Evaluating...'}
              </span>
            </div>
            <div className="info-row">
              <span className="info-label">Started</span>
              <span className="info-value">
                {emergencyData?.startTime ? new Date(emergencyData.startTime).toLocaleTimeString() : 'N/A'}
              </span>
            </div>
          </div>

          <div className="card">
            <h2><Activity size={20} /> User Profile</h2>
            <div className="info-row">
              <span className="info-label">Name</span>
              <span className="info-value">{emergencyData?.userProfile?.name || 'Loading...'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Phone</span>
              <span className="info-value">{emergencyData?.userProfile?.phone || 'Loading...'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Blood Type</span>
              <span className="info-value">{emergencyData?.userProfile?.bloodType || 'N/A'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Allergies</span>
              <span className="info-value">{emergencyData?.userProfile?.allergies || 'N/A'}</span>
            </div>
          </div>

          <div className="card">
            <h2><Navigation size={20} /> Connection Status</h2>
            <div className="info-row">
              <span className="info-label">Stream</span>
              <span className="info-value" style={{ color: connectionStatus === 'connected' ? '#48BB78' : 'var(--accent-red)' }}>
                {connectionStatus === 'connected' ? 'Live' : 'Disconnected'}
              </span>
            </div>
            <div className="info-row">
              <span className="info-label">Last Update</span>
              <span className="info-value">
                {location?.timestamp ? new Date(location.timestamp).toLocaleTimeString() : 'Waiting for GPS...'}
              </span>
            </div>
          </div>
          
          {emergencyData?.status === 'active' && (
            <button style={{
              backgroundColor: 'var(--accent-red)',
              color: 'white',
              border: 'none',
              padding: '1rem',
              borderRadius: '8px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
              marginTop: 'auto'
            }}
            onClick={() => window.open(`tel:${emergencyData?.userProfile?.phone || ''}`)}>
              <Phone size={20} />
              Call User Now
            </button>
          )}
        </aside>

        <section className="map-container">
          {location ? (
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={center}
              zoom={16}
              options={{
                disableDefaultUI: true,
                zoomControl: true,
                styles: [
                  { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
                  { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
                  { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
                  {
                    featureType: "road",
                    elementType: "geometry",
                    stylers: [{ color: "#38414e" }]
                  },
                  {
                    featureType: "road",
                    elementType: "geometry.stroke",
                    stylers: [{ color: "#212a37" }]
                  },
                  {
                    featureType: "road",
                    elementType: "labels.text.fill",
                    stylers: [{ color: "#9ca5b3" }]
                  },
                  {
                    featureType: "water",
                    elementType: "geometry",
                    stylers: [{ color: "#17263c" }]
                  }
                ]
              }}
            >
              <Marker
                position={center}
                icon={{
                  path: window.google.maps.SymbolPath.CIRCLE,
                  scale: 8,
                  fillColor: "#E53E3E",
                  fillOpacity: 1,
                  strokeWeight: 2,
                  strokeColor: "#FFFFFF",
                }}
              />
              <Circle
                center={center}
                radius={location.accuracy || 20}
                options={{
                  fillColor: "#E53E3E",
                  fillOpacity: 0.15,
                  strokeColor: "#E53E3E",
                  strokeOpacity: 0.3,
                  strokeWeight: 1,
                }}
              />
            </GoogleMap>
          ) : (
            <div className="loading-container" style={{ backgroundColor: 'var(--bg-card)' }}>
              <Navigation size={48} color="var(--text-secondary)" opacity={0.5} />
              <p style={{ color: 'var(--text-secondary)' }}>Waiting for GPS signal...</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

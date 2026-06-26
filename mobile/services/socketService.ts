/**
 * Socket.io Client Service
 * 
 * Manages the WebSocket connection to the backend server.
 * Streams real-time GPS coordinates and listens for emergency status updates.
 */

import { io, Socket } from 'socket.io-client';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

class SocketService {
  private socket: Socket | null = null;
  private currentEmergencyId: string | null = null;
  private connectionListeners: Set<(connected: boolean) => void> = new Set();
  private riskListeners: Set<(data: any) => void> = new Set();
  private statusListeners: Set<(status: string) => void> = new Set();

  /**
   * Connect to Socket.io backend
   */
  connect(token: string): void {
    if (this.socket?.connected) return;

    this.socket = io(API_URL, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    this.socket.on('connect', () => {
      console.log('🔌 Socket.io connected to server');
      this.notifyConnection(true);
      if (this.currentEmergencyId) {
        this.joinEmergencyRoom(this.currentEmergencyId);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('🔌 Socket.io disconnected');
      this.notifyConnection(false);
    });

    this.socket.on('connect_error', (error) => {
      console.error('🔌 Socket.io connection error:', error.message);
      this.notifyConnection(false);
    });

    // Listen to real-time updates from server
    this.socket.on('risk-assessment-updated', (data) => {
      console.log('🔌 Live risk update:', data);
      this.riskListeners.forEach(listener => listener(data));
    });

    this.socket.on('emergency-status-updated', (data) => {
      console.log('🔌 Live status update:', data);
      if (data && data.status) {
        this.statusListeners.forEach(listener => listener(data.status));
      }
    });
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      console.log('🔌 Socket.io disconnected manually');
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Join emergency tracking room
   */
  joinEmergencyRoom(emergencyId: string): void {
    this.currentEmergencyId = emergencyId;
    if (this.socket?.connected) {
      this.socket.emit('join-emergency', { emergencyId });
      console.log(`🔌 Joined emergency room: ${emergencyId}`);
    }
  }

  /**
   * Leave emergency tracking room
   */
  leaveEmergencyRoom(): void {
    if (this.socket?.connected && this.currentEmergencyId) {
      this.socket.emit('leave-emergency', { emergencyId: this.currentEmergencyId });
      console.log(`🔌 Left emergency room: ${this.currentEmergencyId}`);
    }
    this.currentEmergencyId = null;
  }

  /**
   * Stream high-accuracy location ping
   */
  emitLocationUpdate(locationData: {
    latitude: number;
    longitude: number;
    accuracy: number;
    heading: number;
    speed: number;
    timestamp: string;
  }): void {
    if (this.socket?.connected && this.currentEmergencyId) {
      this.socket.emit('location-update', {
        emergencyId: this.currentEmergencyId,
        location: locationData,
      });
    } else {
      console.warn('⚠️ Cannot emit location update: socket not connected or no active emergency');
    }
  }

  // Listener subscriptions
  addConnectionListener(callback: (connected: boolean) => void): () => void {
    this.connectionListeners.add(callback);
    callback(this.isConnected());
    return () => this.connectionListeners.delete(callback);
  }

  addRiskListener(callback: (data: any) => void): () => void {
    this.riskListeners.add(callback);
    return () => this.riskListeners.delete(callback);
  }

  addStatusListener(callback: (status: string) => void): () => void {
    this.statusListeners.add(callback);
    return () => this.statusListeners.delete(callback);
  }

  private notifyConnection(connected: boolean) {
    this.connectionListeners.forEach(listener => listener(connected));
  }
}

export const socketService = new SocketService();

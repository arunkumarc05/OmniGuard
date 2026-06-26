/**
 * Socket.io Location Streaming
 * 
 * Manages real-time location streaming between the mobile app and contact dashboard.
 * Each emergency event creates a unique room that both parties join.
 * 
 * Flow:
 * 1. Mobile app triggers emergency → backend creates room
 * 2. Mobile app joins room and pushes location every 15 seconds
 * 3. Contact opens dashboard link → joins same room
 * 4. Dashboard receives live location updates
 * 5. Room closes when emergency is resolved
 */

import { Server as SocketIOServer, Socket } from 'socket.io';

interface LocationUpdate {
  emergencyId: string;
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: string;
  speed?: number;
  heading?: number;
}

interface RoomInfo {
  emergencyId: string;
  createdAt: Date;
  isActive: boolean;
  lastUpdate?: LocationUpdate;
  connectedClients: number;
}

// Track active emergency rooms
const activeRooms = new Map<string, RoomInfo>();

/**
 * Set up Socket.io event handlers for location streaming.
 */
export function setupLocationSocket(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    /**
     * Mobile app joins an emergency room to start streaming location.
     * Emitted by the mobile app when an emergency is triggered.
     */
    socket.on('join-emergency', (data: { roomId: string; emergencyId: string; role: 'sender' | 'viewer' }) => {
      const { roomId, emergencyId, role } = data;

      socket.join(roomId);

      // Create or update room info
      if (!activeRooms.has(roomId)) {
        activeRooms.set(roomId, {
          emergencyId,
          createdAt: new Date(),
          isActive: true,
          connectedClients: 1,
        });
        console.log(`🚨 Emergency room created: ${roomId}`);
      } else {
        const room = activeRooms.get(roomId)!;
        room.connectedClients++;
      }

      // Notify all room members of new connection
      socket.to(roomId).emit('participant-joined', {
        role,
        socketId: socket.id,
        timestamp: new Date().toISOString(),
      });

      // If a viewer joins, send them the last known location
      if (role === 'viewer') {
        const room = activeRooms.get(roomId);
        if (room?.lastUpdate) {
          socket.emit('location-update', room.lastUpdate);
        }
      }

      console.log(`   ${role} joined room ${roomId} (${activeRooms.get(roomId)?.connectedClients} clients)`);
    });

    /**
     * Receive location updates from the mobile app.
     * Rate-limited to 1 update per 10 seconds per room.
     */
    const lastUpdateTimes = new Map<string, number>();

    socket.on('location-update', (data: LocationUpdate & { roomId: string }) => {
      const { roomId, ...locationData } = data;

      // Rate limiting: max 1 update per 10 seconds
      const now = Date.now();
      const lastUpdate = lastUpdateTimes.get(roomId) || 0;
      if (now - lastUpdate < 10000) {
        return; // Skip this update — too soon
      }
      lastUpdateTimes.set(roomId, now);

      // Update room's last known location
      const room = activeRooms.get(roomId);
      if (room) {
        room.lastUpdate = locationData;
      }

      // Broadcast to all viewers in the room
      socket.to(roomId).emit('location-update', locationData);

      console.log(`📍 Location update in ${roomId}: ${locationData.lat.toFixed(6)}, ${locationData.lng.toFixed(6)}`);
    });

    /**
     * Emergency status change (resolved, false alarm).
     */
    socket.on('emergency-status', (data: { roomId: string; status: string; emergencyId: string }) => {
      const { roomId, status } = data;

      io.to(roomId).emit('emergency-status', {
        status,
        timestamp: new Date().toISOString(),
      });

      if (status === 'resolved' || status === 'falseAlarm') {
        const room = activeRooms.get(roomId);
        if (room) {
          room.isActive = false;
        }
        console.log(`✅ Emergency ${roomId} — status changed to: ${status}`);
      }
    });

    /**
     * Handle disconnection — clean up room membership.
     */
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);

      // Decrement connected clients in all rooms this socket was in
      for (const [roomId, room] of activeRooms.entries()) {
        room.connectedClients = Math.max(0, room.connectedClients - 1);

        // Clean up empty, inactive rooms after 1 hour
        if (room.connectedClients === 0 && !room.isActive) {
          setTimeout(() => {
            if (activeRooms.get(roomId)?.connectedClients === 0) {
              activeRooms.delete(roomId);
              console.log(`🗑️  Room ${roomId} cleaned up`);
            }
          }, 3600000); // 1 hour
        }
      }
    });
  });

  console.log('✅ Socket.io location streaming initialized');
}

/**
 * Get info about an active emergency room.
 */
export function getRoomInfo(roomId: string): RoomInfo | undefined {
  return activeRooms.get(roomId);
}

/**
 * Get count of active emergency rooms.
 */
export function getActiveRoomCount(): number {
  return Array.from(activeRooms.values()).filter(r => r.isActive).length;
}

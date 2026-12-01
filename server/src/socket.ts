import { Server as SocketIOServer, Socket } from 'socket.io';
import Donation from './models/Donation';
import User from './models/User';

interface DriverLocationPayload {
  donationId: string;
  lat: number;
  lng: number;
  timestamp?: number;
}

const driverLastUpdate = new Map<string, number>();
let globalIO: SocketIOServer | null = null;

export function setupSocketIO(io: SocketIOServer) {
  globalIO = io;

  io.on('connection', (socket: Socket) => {
    // Join personal user notification room
    socket.on('join_user', (data: { userId: string } | string) => {
      const uid = typeof data === 'string' ? data : data?.userId;
      if (uid) {
        socket.join(`user:${uid}`);
      }
    });

    // Join donation live room with authorization check
    socket.on('join_donation', async (data: { donationId: string; userId: string; role?: string }) => {
      try {
        const { donationId, userId, role } = data;
        const donation = await Donation.findById(donationId);
        if (!donation) {
          socket.emit('error', { code: 'DONATION_NOT_FOUND' });
          return;
        }

        // Only donor, claiming NGO, assigned driver and admin can join
        const isDonor = donation.donorId?.toString() === userId;
        const isNGO = donation.claimedByNGO?.toString() === userId;
        const isDriver = donation.assignedDriver?.toString() === userId;
        const isAdmin = role === 'admin';

        if (isDonor || isNGO || isDriver || isAdmin) {
          socket.join(`donation:${donationId}`);

          // Fetch latest known driver coordinates on join
          let lastCoord: [number, number] | null = null;
          if (donation.assignedDriver) {
            const driver = await User.findById(donation.assignedDriver);
            if (driver?.lastLocation?.coordinates) {
              lastCoord = [driver.lastLocation.coordinates[1], driver.lastLocation.coordinates[0]];
            }
          }

          socket.emit('joined_room', {
            donationId,
            status: donation.status,
            events: donation.events,
            driverLocation: lastCoord,
          });
        } else {
          socket.emit('error', { code: 'UNAUTHORIZED_ROOM' });
        }
      } catch (err: any) {
        socket.emit('error', { message: err.message });
      }
    });

    // Driver sends live location
    socket.on('driver_location', async (payload: DriverLocationPayload) => {
      try {
        const { donationId, lat, lng } = payload;
        const socketUserId = (socket as any).userId;

        const donation = await Donation.findById(donationId);
        if (!donation) return;

        // Verify active status (only during active delivery)
        const activeStatuses = ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION'];
        if (!activeStatuses.includes(donation.status)) {
          return;
        }

        // Check assigned driver if authenticated
        if (socketUserId && donation.assignedDriver?.toString() !== socketUserId) {
          return;
        }

        // Rate limit: at most once every 5 seconds
        const now = Date.now();
        const lastSent = driverLastUpdate.get(donationId) || 0;
        if (now - lastSent < 4500) {
          return; // Skip if sent under 5s
        }
        driverLastUpdate.set(donationId, now);

        // Update driver's last known location in DB
        if (donation.assignedDriver) {
          await User.findByIdAndUpdate(donation.assignedDriver, {
            lastLocation: {
              type: 'Point',
              coordinates: [lng, lat],
            },
            lastLocationAt: new Date(),
          });
        }

        // Broadcast to viewers in room
        io.to(`donation:${donationId}`).emit('location_update', {
          donationId,
          lat,
          lng,
          timestamp: now,
        });
      } catch (err: any) {
        console.error('Socket driver_location error:', err);
      }
    });

    socket.on('disconnect', () => {
      // Clean up
    });
  });

  console.log('Socket.IO real-time tracking handlers registered');
}

export function broadcastStatusChange(donationId: string, status: string, events?: any[]) {
  if (globalIO) {
    globalIO.to(`donation:${donationId}`).emit('status_change', {
      donationId,
      status,
      events,
    });
  }
}

export function sendUserUpdate(userId: string, event: string, data: any) {
  if (globalIO) {
    globalIO.to(`user:${userId}`).emit(event, data);
    // Also emit broadcast in case of single tab connection
    globalIO.emit(event, data);
  }
}

export function getIO(): SocketIOServer | null {
  return globalIO;
}

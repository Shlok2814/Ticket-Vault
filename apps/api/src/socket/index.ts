import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  SeatHoldPayload,
  SeatReleasePayload,
  SeatBookedPayload,
  WaitlistUpdatePayload,
  WaitlistOfferPayload
} from '@ticket-booking/shared';
import { env } from '../config/env.js';

export class SocketServer {
  private static io: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

  static initialize(httpServer: HttpServer): Server<ClientToServerEvents, ServerToClientEvents> {
    const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
      cors: {
        origin: env.CORS_ORIGIN,
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    const showsNamespace = io.of('/shows');

    showsNamespace.on('connection', (socket: Socket) => {
      socket.on('show:join', (showId: string) => {
        const roomName = `show:${showId}`;
        socket.join(roomName);
      });

      socket.on('show:leave', (showId: string) => {
        const roomName = `show:${showId}`;
        socket.leave(roomName);
      });
    });

    this.io = io;
    return io;
  }

  static getIO(): Server<ClientToServerEvents, ServerToClientEvents> {
    if (!this.io) {
      throw new Error('Socket.io server has not been initialized');
    }
    return this.io;
  }

  static emitSeatHold(payload: SeatHoldPayload): void {
    if (!this.io) return;
    this.io.of('/shows').to(`show:${payload.showId}`).emit('seat:held', payload);
  }

  static emitSeatRelease(payload: SeatReleasePayload): void {
    if (!this.io) return;
    this.io.of('/shows').to(`show:${payload.showId}`).emit('seat:released', payload);
  }

  static emitSeatBooked(payload: SeatBookedPayload): void {
    if (!this.io) return;
    this.io.of('/shows').to(`show:${payload.showId}`).emit('seat:booked', payload);
  }

  static emitWaitlistUpdate(payload: WaitlistUpdatePayload): void {
    if (!this.io) return;
    this.io.of('/shows').to(`show:${payload.showId}`).emit('waitlist:updated', payload);
  }

  static emitWaitlistOffered(payload: WaitlistOfferPayload): void {
    if (!this.io) return;
    this.io.of('/shows').to(`show:${payload.showId}`).emit('waitlist:offered', payload);
  }
}

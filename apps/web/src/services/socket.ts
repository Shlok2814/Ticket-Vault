import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '@ticket-booking/shared';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export function createShowsSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  return io(`${SOCKET_URL}/shows`, {
    autoConnect: false,
    withCredentials: true
  });
}

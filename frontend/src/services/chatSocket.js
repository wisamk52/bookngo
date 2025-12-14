import { io } from 'socket.io-client';
import { API_BASE_URL } from './api';

const deriveSocketUrl = () => {
  if (!API_BASE_URL) {
    return 'http://localhost:3000';
  }

  const trimmed = API_BASE_URL.replace(/\/$/, '');
  if (trimmed.toLowerCase().endsWith('/api')) {
    return trimmed.slice(0, -4);
  }
  return trimmed;
};

export const createChatSocket = (token) => {
  const url = deriveSocketUrl();
  return io(url, {
    transports: ['websocket'],
    auth: { token },
    autoConnect: false,
  });
};

export default createChatSocket;

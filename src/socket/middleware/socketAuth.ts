import { Socket } from 'socket.io';
import { firebaseAuth } from '../../config/firebaseAdmin';
import { usersModel } from '../../db/models/users.model';

export const socketAuth = async (
  socket: Socket,
  next: (err?: Error) => void,
): Promise<void> => {
  try {
    const token =
      socket.handshake.auth.token ||
      socket.handshake.headers.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication token missing'));
    }

    const decoded = await firebaseAuth.verifyIdToken(token);
    const user = await usersModel.findByFirebaseUid(decoded.uid);

    if (!user) {
      return next(new Error('User not found'));
    }

    // Attach user to socket for use in event handlers
    socket.data.user = user;
    next();
  } catch (err) {
    next(new Error('Invalid or expired token'));
  }
};

import type { DecodedIdToken } from 'firebase-admin/auth';
import type { PublicUser } from '../db/models/users.model';

declare global {
  namespace Express {
    interface Request {
      auth?: DecodedIdToken;
      user?: PublicUser;
    }
  }
}

export {};

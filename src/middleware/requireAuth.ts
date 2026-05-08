import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { firebaseAuth } from '../config/firebaseAdmin';
import { usersModel } from '../db/models/users.model';
import { AppError } from './errorHandler';

const getBearerToken = (authHeader?: string): string | null => {
  if (!authHeader) {
    return null;
  }

  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }

  return token;
};

const getDefaultName = (claims: {
  name?: string;
  phone_number?: string;
  email?: string;
}): string => {
  if (claims.name?.trim()) {
    return claims.name.trim();
  }

  if (claims.phone_number?.trim()) {
    return claims.phone_number.trim();
  }

  if (claims.email?.trim()) {
    return claims.email.trim();
  }

  return 'New User';
};

export const requireAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = getBearerToken(req.header('authorization'));
    if (!token) {
      throw new AppError('Missing or invalid Authorization header', 401);
    }

    const decoded = await firebaseAuth.verifyIdToken(token, true);
    const firebaseUid = decoded.uid;

    let user = await usersModel.findByFirebaseUid(firebaseUid);

    if (!user) {
      if (!decoded.phone_number) {
        throw new AppError(
          'Phone number is required for first-time account provisioning',
          400,
        );
      }

      user = await usersModel.create({
        id: randomUUID(),
        firebase_uid: firebaseUid,
        phone_number: decoded.phone_number,
        name: getDefaultName(decoded),
        is_verified: Boolean(decoded.email_verified || decoded.phone_number),
      });
    }

    req.auth = decoded;
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    next(new AppError('Unauthorized', 401));
  }
};

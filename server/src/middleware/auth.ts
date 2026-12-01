import { Request, Response, NextFunction } from 'express';
import { firebaseAuth } from '../config/firebase';
import User from '../models/User';

export interface AuthRequest extends Request {
  user?: any;
}

/**
 * Verifies the Firebase ID token or demo token.
 * Attaches decoded user and DB user to req.user.
 */
export async function verifyToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ code: 'AUTH_TOKEN_MISSING' });
    return;
  }

  const token = header.split(' ')[1];

  // Demo token support for local dev without requiring paid / active Firebase credentials
  if (token.startsWith('demo-')) {
    const role = token.replace('demo-', '').replace('-token', '');
    let dbUser = await User.findOne({ email: `${role}@foodbridge.org` });
    if (!dbUser) {
      dbUser = await User.create({
        firebaseUid: `demo-${role}`,
        email: `${role}@foodbridge.org`,
        name: `Demo ${role.toUpperCase()}`,
        phone: '9876543210',
        role: role as any,
        isVerified: true,
        driverStatus: role === 'driver' ? 'APPROVED' : undefined,
        consentTimestamp: new Date(),
        consentPolicyVersion: '1.0',
        preferredLanguage: 'en',
      });
    }
    req.user = dbUser;
    return next();
  }

  try {
    const decoded = await firebaseAuth.verifyIdToken(token);
    let dbUser = await User.findOne({ firebaseUid: decoded.uid });

    if (!dbUser) {
      dbUser = await User.create({
        firebaseUid: decoded.uid,
        email: decoded.email || `${decoded.uid}@foodbridge.org`,
        name: decoded.name || 'User',
        phone: decoded.phone_number || '9876543210',
        role: 'donor',
        isVerified: true,
        consentTimestamp: new Date(),
        consentPolicyVersion: '1.0',
        preferredLanguage: 'en',
      });
    }

    req.user = dbUser;
    next();
  } catch (err: any) {
    console.error('[auth] Token verification failed:', err.message);
    res.status(401).json({ code: 'AUTH_TOKEN_INVALID' });
  }
}

export const verifyAuth = verifyToken;

export function roleGuard(...allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !req.user.role) {
      res.status(401).json({ code: 'AUTH_NOT_AUTHENTICATED' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ code: 'AUTH_FORBIDDEN' });
      return;
    }

    next();
  };
}

export const requireRole = (roles: string[]) => roleGuard(...roles);

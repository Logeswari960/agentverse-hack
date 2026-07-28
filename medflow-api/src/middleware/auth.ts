import { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: string };
    }
  }
}

// Simple authentication middleware that extracts user info from headers
// Integrates with existing routes by populating req.user. In a real system
// this would validate a JWT or session token.

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const userId = req.header('x-user-id') || req.header('x-user');
  const role   = req.header('x-user-role') || req.header('x-role');
  if (!userId) {
    res.status(401).json({ message: 'Unauthorized: missing user header' });
    return;
  }
  req.user = { id: userId, role: role ?? 'clinician' };
  next();
}

export function authorize(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }
    next();
  };
}

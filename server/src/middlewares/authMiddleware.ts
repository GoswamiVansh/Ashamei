import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../utils/authToken';
import User from '../models/User';
import AuthSession from '../models/AuthSession';
import { userPayload } from '../utils/session';
declare global {
  namespace Express { interface Request { user?: JwtPayload } }
}
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  let decoded: JwtPayload;
  try { decoded = await verifyAccessToken(req.cookies?.accessToken); }
  catch { return res.status(401).json({ success: false, message: 'Authentication required' }); }
  try {
    const [user, session] = await Promise.all([
      User.findById(decoded._id).select('+authVersion'),
      AuthSession.findOne({ _id: decoded.sessionId, userId: decoded._id, expiresAt: { $gt: new Date() } }),
    ]);
    if (!user || !session || (session.authVersion || 0) !== (user.authVersion || 0)) return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    // Role changes and session revocations take effect on the next request.
    req.user = userPayload(user, decoded.sessionId);
    return next();
  } catch (error) { return next(error); }
};
export const adminAuthMiddleware = (req: Request, res: Response, next: NextFunction) =>
  authMiddleware(req, res, (error?: unknown) => {
    if (error) return next(error);
    if (req.user?.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin access required' });
    return next();
  });

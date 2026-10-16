import { createHash, randomUUID } from 'crypto';
import type { Response } from 'express';
import AuthSession from '../models/AuthSession';
import type { IUser } from '../models/User';
import { signAccessToken, signRefreshToken, type JwtPayload } from './authToken';
import { setCookie } from './setCookies';
import env from '../config/env';
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const userPayload = (user: IUser, sessionId: string): JwtPayload => ({
  _id: String(user._id), email: user.email, fullname: user.fullname, role: user.role, sessionId,
});
export async function createSession(res: Response, user: IUser) {
  const payload = userPayload(user, randomUUID());
  const refreshToken = await signRefreshToken(payload);
  await AuthSession.create({
    _id: payload.sessionId, userId: user._id, authVersion: user.authVersion || 0, refreshHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.refreshTokenMs),
  });
  setCookie(res, await signAccessToken(payload), refreshToken);
}

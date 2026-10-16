import jwt, { type SignOptions } from "jsonwebtoken";
import env from "../config/env";

export interface JwtPayload {
  _id: string;
  fullname: string;
  email: string;
  role: "user" | "admin";
  sessionId: string;
}

const sign = (payload: JwtPayload, secret: string, expiresIn: string): Promise<string> =>
  new Promise((resolve, reject) => {
    jwt.sign(payload, secret, { expiresIn } as SignOptions, (err, token) => {
      if (err || !token) return reject(err);
      resolve(token);
    });
  });

const verify = (token: string, secret: string): Promise<JwtPayload> =>
  new Promise((resolve, reject) => {
    jwt.verify(token, secret, { algorithms: ['HS256'] }, (err, decoded) => {
      if (err || !decoded || typeof decoded === 'string' ||
          typeof decoded._id !== 'string' || typeof decoded.sessionId !== 'string') {
        return reject(err || new Error('Invalid token payload'));
      }
      resolve(decoded as JwtPayload);
    });
  });

export const signAccessToken = (payload: JwtPayload): Promise<string> =>
  sign(payload, env.jwtAccessSecret, env.accessTokenTtl);

export const signRefreshToken = (payload: JwtPayload): Promise<string> =>
  sign(payload, env.jwtRefreshSecret, env.refreshTokenTtl);

export const verifyAccessToken = (token: string): Promise<JwtPayload> =>
  verify(token, env.jwtAccessSecret);

export const verifyRefreshToken = (token: string): Promise<JwtPayload> =>
  verify(token, env.jwtRefreshSecret);

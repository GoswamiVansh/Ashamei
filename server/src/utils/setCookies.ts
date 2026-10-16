import { Response, CookieOptions } from "express";
import env from "../config/env";

/**
 * Docker serves site and API on the same origin. Production cookies require
 * HTTPS. Separate-site deployments may opt into None, subject to browser
 * third-party-cookie restrictions; same-origin deployment is preferred.
 */
const baseOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.cookieSameSite,
  path: "/",
  ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
});

export const setAccessCookie = (res: Response, accessToken: string) => {
  res.cookie("accessToken", accessToken, { ...baseOptions(), maxAge: env.accessTokenMs });
};
export const setCookie = (res: Response, accessToken: string, refreshToken: string) => {
  setAccessCookie(res, accessToken);
  res.cookie("refreshToken", refreshToken, { ...baseOptions(), maxAge: env.refreshTokenMs });
};

export const clearCookie = (res: Response) => {
  // clearCookie only matches when every non-value attribute matches the
  // original Set-Cookie, so reuse the same options.
  res.clearCookie("accessToken", baseOptions());
  res.clearCookie("refreshToken", baseOptions());
};

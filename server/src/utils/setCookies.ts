import { Response, CookieOptions } from "express";
import env from "../config/env";

/**
 * The site and API are deployed on different hosts (Vercel + a Node host), so
 * the auth cookies must be SameSite=None to survive the cross-site XHR — and
 * SameSite=None is only honoured alongside Secure.
 */
const baseOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? "none" : "lax",
  path: "/",
  ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
});

export const setCookie = (res: Response, accessToken: string, refreshToken: string) => {
  res.cookie("accessToken", accessToken, { ...baseOptions(), maxAge: 15 * 60 * 1000 });
  res.cookie("refreshToken", refreshToken, { ...baseOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
};

export const clearCookie = (res: Response) => {
  // clearCookie only matches when every non-value attribute matches the
  // original Set-Cookie, so reuse the same options.
  res.clearCookie("accessToken", baseOptions());
  res.clearCookie("refreshToken", baseOptions());
};

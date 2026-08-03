import jwt from "jsonwebtoken";

export interface JwtPayload {
  _id: string;
  fullname: string;
  email: string;
  role: "user" | "admin";
}

const getAtSecret = () => process.env.JWT_AT_SECRET || "default_at_secret";
const getRtSecret = () => process.env.JWT_RT_SECRET || "default_rt_secret";

export const signAccessToken = (payload: JwtPayload): Promise<string> => {
  return new Promise((resolve, reject) => {
    jwt.sign(
      payload,
      getAtSecret(),
      { expiresIn: "15m" }, // short-lived access token
      (err, token) => {
        if (err || !token) return reject(err);
        resolve(token);
      }
    );
  });
};

export const signRefreshToken = (payload: JwtPayload): Promise<string> => {
  return new Promise((resolve, reject) => {
    jwt.sign(
      payload,
      getRtSecret(),
      { expiresIn: "7d" }, // longer-lived refresh token
      (err, token) => {
        if (err || !token) return reject(err);
        resolve(token);
      }
    );
  });
};

export const verifyAccessToken = (token: string): Promise<JwtPayload> => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, getAtSecret(), (err, decoded) => {
      if (err || !decoded) return reject(err);
      resolve(decoded as JwtPayload);
    });
  });
};

export const verifyRefreshToken = (token: string): Promise<JwtPayload> => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, getRtSecret(), (err, decoded) => {
      if (err || !decoded) return reject(err);
      resolve(decoded as JwtPayload);
    });
  });
};

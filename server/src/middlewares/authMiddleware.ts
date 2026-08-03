import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, JwtPayload } from "../utils/authToken";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { accessToken } = req.cookies;
    
    if (!accessToken) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const decoded = await verifyAccessToken(accessToken);
    req.user = decoded;
    next();
  } catch (error) {
    // If access token is expired, we might want a mechanism to refresh it via refreshToken
    // For simplicity, we just reject if AT is invalid/expired
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

export const adminAuthMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { accessToken } = req.cookies;
    
    if (!accessToken) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const decoded = await verifyAccessToken(accessToken);
    if (decoded.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access required" });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

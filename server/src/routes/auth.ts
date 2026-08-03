import { Router, Request, Response } from "express";
import User, { IUser } from "../models/User";
import { signAccessToken, signRefreshToken, verifyRefreshToken, JwtPayload } from "../utils/authToken";
import { setCookie, clearCookie } from "../utils/setCookies";
import { authMiddleware } from "../middlewares/authMiddleware";

const router = Router();

router.post("/signup", async (req: Request, res: Response) => {
  try {
    const { email, password, fullname } = req.body;
    
    if (!email || !password || !fullname) {
      return res.status(400).json({ success: false, message: "Please provide all required fields" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const role = "user"; // All web signups are regular users

    const user = await User.create({ email, password, fullname, role });
    
    const payload: JwtPayload = { _id: user._id.toString(), email: user.email, fullname: user.fullname, role: user.role };
    const accessToken = await signAccessToken(payload);
    const refreshToken = await signRefreshToken(payload);

    setCookie(res, accessToken, refreshToken);

    return res.status(201).json({
      success: true,
      user: { _id: user._id, email: user.email, fullname: user.fullname, role: user.role, picture: user.picture }
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Please provide email and password" });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const payload: JwtPayload = { _id: user._id.toString(), email: user.email, fullname: user.fullname, role: user.role };
    const accessToken = await signAccessToken(payload);
    const refreshToken = await signRefreshToken(payload);

    setCookie(res, accessToken, refreshToken);

    return res.status(200).json({
      success: true,
      user: { _id: user._id, email: user.email, fullname: user.fullname, role: user.role, picture: user.picture }
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

router.post("/logout", (req: Request, res: Response) => {
  clearCookie(res);
  return res.status(200).json({ success: true, message: "Logged out successfully" });
});

router.get("/me", authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user?._id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: "No refresh token provided" });
    }

    const decoded = await verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded._id);
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    const payload: JwtPayload = { _id: user._id.toString(), email: user.email, fullname: user.fullname, role: user.role };
    const newAccessToken = await signAccessToken(payload);
    const newRefreshToken = await signRefreshToken(payload);

    setCookie(res, newAccessToken, newRefreshToken);

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid refresh token" });
  }
});

export default router;

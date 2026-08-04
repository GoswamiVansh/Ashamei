import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import User, { IUser } from "../models/User";
import { signAccessToken, signRefreshToken, verifyRefreshToken, JwtPayload } from "../utils/authToken";
import { setCookie, clearCookie } from "../utils/setCookies";
import { authMiddleware } from "../middlewares/authMiddleware";

const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, `avatar-${Date.now()}-${file.originalname}`),
  }),
});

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

/* -------------------------------------------------------------------------- */
/*        PATCH /api/auth/me — Update the signed-in user's own profile         */
/* -------------------------------------------------------------------------- */
router.patch("/me", authMiddleware, avatarUpload.single("avatar"), async (req: Request, res: Response) => {
  try {
    // `select("+password")` so a password change can verify the current one.
    const user = await User.findById(req.user?._id).select("+password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const { fullname, picture, currentPassword, newPassword } = req.body;

    if (typeof fullname === "string" && fullname.trim()) {
      user.fullname = fullname.trim();
    }

    if (req.file) {
      user.picture = `/uploads/${req.file.filename}`;
    } else if (typeof picture === "string" && picture.trim()) {
      user.picture = picture.trim();
    }

    if (newPassword) {
      if (String(newPassword).length < 6) {
        return res.status(400).json({ success: false, message: "New password must be at least 6 characters" });
      }
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: "Current password is required to set a new one" });
      }
      const matches = await user.comparePassword(String(currentPassword));
      if (!matches) {
        return res.status(400).json({ success: false, message: "Current password is incorrect" });
      }
      user.password = String(newPassword); // hashed by the pre-save hook
    }

    await user.save();

    const safeUser = await User.findById(user._id).select("-password");
    return res.status(200).json({ success: true, user: safeUser });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Internal server error" });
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

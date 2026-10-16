import { Router, Request, Response, NextFunction } from "express";
import { randomBytes } from 'crypto';
import bcrypt from 'bcrypt';
import User from "../models/User";
import { signAccessToken, verifyRefreshToken } from "../utils/authToken";
import { setAccessCookie, clearCookie } from "../utils/setCookies";
import { authMiddleware } from "../middlewares/authMiddleware";
import { createUploader } from "../config/upload";
import { authLimiter, refreshLimiter, forgotPasswordLimiter, resetPasswordLimiter } from "../middleware/security";
import { isValidEmail, isNonEmptyString, passwordProblem, isSafeMediaUrl } from "../middleware/validation";

import AuthSession from '../models/AuthSession';
import { createSession, hashToken, userPayload } from '../utils/session';
import { passwordResetEmailConfigured, sendPasswordResetEmail } from '../utils/passwordResetEmail';
const avatarUpload = createUploader('avatar-', true);

const router = Router();

router.post("/signup", authLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, fullname } = req.body;

    if (!email || !password || !fullname) {
      return res.status(400).json({ success: false, message: "Please provide all required fields" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address" });
    }

    if (!isNonEmptyString(fullname) || fullname.trim().length > 120) {
      return res.status(400).json({ success: false, message: "Please provide a valid full name" });
    }

    const weakPassword = passwordProblem(password);
    if (weakPassword) {
      return res.status(400).json({ success: false, message: weakPassword });
    }

    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const role = "user"; // All web signups are regular users

    const user = await User.create({ email, password, fullname, role });
    
    await createSession(res, user);

    return res.status(201).json({
      success: true,
      user: { _id: user._id, email: user.email, fullname: user.fullname, role: user.role, picture: user.picture }
    });
  } catch (error) {
    // Never return `error.stack` — it leaks absolute paths and internals.
    console.error("Signup error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

router.post("/login", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Must be strings, not objects: `{"email":{"$ne":null}}` survives operator
    // stripping as `{}`, which Mongoose would reject as a CastError (a 500).
    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(400).json({ success: false, message: "Please provide email and password" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password +authVersion");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    await createSession(res, user);

    return res.status(200).json({
      success: true,
      user: { _id: user._id, email: user.email, fullname: user.fullname, role: user.role, picture: user.picture }
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

router.post('/forgot-password', forgotPasswordLimiter, async (req: Request, res: Response, next: NextFunction) => {
  if (!isValidEmail(req.body.email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }
  // Configuration failures must give the same result for every email address.
  if (!passwordResetEmailConfigured()) {
    return res.status(503).json({ success: false, message: 'Password reset email is temporarily unavailable. Please try again later.' });
  }
  try {
    const now = new Date();
    const token = randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    const user = await User.findOneAndUpdate({
      email: req.body.email.trim().toLowerCase(),
      $or: [
        { passwordResetRequestedAt: { $exists: false } },
        { passwordResetRequestedAt: { $lte: new Date(now.getTime() - 60_000) } },
      ],
    }, { $set: {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: new Date(now.getTime() + 15 * 60_000),
      passwordResetRequestedAt: now,
    } }).select('_id email');

    if (user) {
      // SMTP timing and rejection must not identify registered accounts. The
      // random token is only passed to the mailer, never logged or returned.
      void sendPasswordResetEmail(user.email, token).catch(async () => {
        console.error('Password reset email delivery failed. Check the configured SMTP service.');
        try {
          await User.updateOne({ _id: user._id, passwordResetTokenHash: tokenHash }, { $unset: {
            passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1,
          } });
        } catch {
          console.error('Could not invalidate an undelivered password reset link.');
        }
      });
    }
    return res.status(200).json({ success: true, message: 'If an account exists for this email, you will receive a password reset link shortly.' });
  } catch (error) { return next(error); }
});

router.post('/reset-password', resetPasswordLimiter, async (req: Request, res: Response, next: NextFunction) => {
  const { token, password } = req.body;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ success: false, message: 'This password reset link is invalid or has expired. Please request a new one.' });
  }
  const weakPassword = passwordProblem(password);
  if (weakPassword) return res.status(400).json({ success: false, message: weakPassword });
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    // Consume the token and change the password in one atomic write. Increment
    // the credential version at the same time so even a racing login using a
    // previously verified password cannot create a usable session afterward.
    const user = await User.findOneAndUpdate({
      passwordResetTokenHash: hashToken(token), passwordResetExpiresAt: { $gt: new Date() },
    }, {
      $set: { password: passwordHash }, $inc: { authVersion: 1 },
      $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1 },
    }, { new: true, runValidators: true }).select('_id');
    if (!user) {
      return res.status(400).json({ success: false, message: 'This password reset link is invalid or has expired. Please request a new one.' });
    }
    try {
      await AuthSession.deleteMany({ userId: user._id });
    } catch {
      // The atomic authVersion change has already revoked these sessions.
      // Their TTL can remove stale rows if this best-effort cleanup fails.
      console.error('Could not remove obsolete sessions after password reset.');
    }
    clearCookie(res);
    return res.status(200).json({ success: true, message: 'Your password has been reset. Please sign in with your new password.' });
  } catch (error) { return next(error); }
});

router.post("/logout", async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (typeof req.cookies?.refreshToken === 'string') {
      await AuthSession.deleteOne({ refreshHash: hashToken(req.cookies.refreshToken) });
    }
  } catch (error) { return next(error); }
  clearCookie(res);
  return res.status(200).json({ success: true, message: "Logged out successfully" });
});

// Public pages need to know whether a visitor has a session. Being signed out
// is normal here, while the protected /me endpoint still requires credentials.
router.get(['/session', '/me'], (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/session' && !req.cookies?.accessToken && !req.cookies?.refreshToken) {
    return res.json({ success: true, user: null });
  }
  return authMiddleware(req, res, next);
}, async (req: Request, res: Response) => {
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
router.patch("/me", authMiddleware, avatarUpload.single("avatar"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    // `select("+password")` so a password change can verify the current one.
    const user = await User.findById(req.user?._id).select("+password +authVersion");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const { fullname, picture, currentPassword, newPassword } = req.body;

    if (fullname !== undefined && (!isNonEmptyString(fullname) || fullname.trim().length > 120)) return res.status(400).json({ success: false, message: 'Full name must be 1 to 120 characters.' });
    if (picture !== undefined && (typeof picture !== 'string' || !isSafeMediaUrl(picture))) return res.status(400).json({ success: false, message: 'Invalid profile image URL.' });

    if (typeof fullname === "string" && fullname.trim()) {
      user.fullname = fullname.trim();
    }

    if (req.file) {
      user.picture = `/uploads/${req.file.filename}`;
    } else if (typeof picture === "string" && picture.trim()) {
      user.picture = picture.trim();
    }

    if (newPassword) {
      const weakPassword = passwordProblem(newPassword);
      if (weakPassword) {
        return res.status(400).json({ success: false, message: weakPassword });
      }
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: "Current password is required to set a new one" });
      }
      const matches = await user.comparePassword(String(currentPassword));
      if (!matches) {
        return res.status(400).json({ success: false, message: "Current password is incorrect" });
      }
      // Match the hash we verified so an in-flight profile change cannot
      // overwrite a password that a reset has changed in the meantime.
      const updated = await User.findOneAndUpdate({ _id: user._id, password: user.password }, {
        $set: { password: await bcrypt.hash(newPassword, 10), fullname: user.fullname, picture: user.picture },
        $inc: { authVersion: 1 },
        $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1 },
      }, { new: true, runValidators: true }).select('+authVersion');
      if (!updated) {
        clearCookie(res);
        return res.status(409).json({ success: false, message: 'Your credentials changed during this request. Please sign in again.' });
      }
      await AuthSession.deleteMany({ userId: user._id });
      await createSession(res, updated);
    } else {
      await user.save();
    }

    const safeUser = await User.findById(user._id).select("-password");
    return res.status(200).json({ success: true, user: safeUser });
  } catch (error: any) {
    return next(error);
  }
});

router.post("/refresh", refreshLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: "No refresh token provided" });
    }

    const decoded = await verifyRefreshToken(refreshToken);
    const session = await AuthSession.findOne({ _id: decoded.sessionId, userId: decoded._id, refreshHash: hashToken(refreshToken), expiresAt: { $gt: new Date() } });
    if (!session) { clearCookie(res); return res.status(401).json({ success: false, message: "Session expired" }); }
    const user = await User.findById(decoded._id).select('+authVersion');
    if (!user || (session.authVersion || 0) !== (user.authVersion || 0)) {
      clearCookie(res);
      return res.status(401).json({ success: false, message: "Session expired. Please sign in again." });
    }

    setAccessCookie(res, await signAccessToken(userPayload(user, decoded.sessionId)));

    return res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof Error && ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      clearCookie(res);
      return res.status(401).json({ success: false, message: "Invalid refresh token" });
    }
    return next(error);
  }
});

export default router;

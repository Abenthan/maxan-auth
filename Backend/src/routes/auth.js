const { Router } = require("express");
const rateLimit = require("express-rate-limit");
const { authenticate } = require("../middleware/auth");
const {
  login,
  register,
  session,
  logout,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
  checkFirstRun,
  seedAdmin,
} = require("../controllers/authController");

const router = Router();

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Espera unos minutos e intenta de nuevo." },
});

router.get("/check-first-run", checkFirstRun);
router.post("/register", register);
router.post("/seed-admin", seedAdmin);
router.post("/login", login);
router.get("/session", session);
router.post("/logout", logout);
router.get("/me", authenticate, me);
router.post("/change-password", authenticate, changePassword);
router.post("/forgot-password", recoveryLimiter, forgotPassword);
router.post("/reset-password", recoveryLimiter, resetPassword);

module.exports = router;

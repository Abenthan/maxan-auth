const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const {
  login,
  register,
  session,
  logout,
  me,
  changePassword,
  checkFirstRun,
  seedAdmin,
} = require("../controllers/authController");

const router = Router();

router.get("/check-first-run", checkFirstRun);
router.post("/register", register);
router.post("/seed-admin", seedAdmin);
router.post("/login", login);
router.get("/session", session);
router.post("/logout", logout);
router.get("/me", authenticate, me);
router.post("/change-password", authenticate, changePassword);

module.exports = router;

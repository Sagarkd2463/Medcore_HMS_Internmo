import express from "express";

import {
  register,
  login,
  refreshToken,
  logout,
  logoutAll,
  changePassword,
} from "../controller/authController.js";

import { authUser } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh-token", refreshToken);

// Protected routes
router.post("/logout", authUser, logout);
router.post("/logout-all", authUser, logoutAll);
router.patch("/change-password", authUser, changePassword);

export default router;

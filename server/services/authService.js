import jwt from "jsonwebtoken";
import User from "../model/User.js";

import { generateTokenPair, hashToken } from "../utils/token.js";

import { hashPassword, comparePassword } from "../utils/password.js";

// REGISTER PATIENT
export const registerUser = async (data) => {
  const existingUser = await User.findOne({
    email: data.email,
  });

  if (existingUser) {
    throw Error("Email already registered");
  }

  const hashedPassword = await hashPassword(data.password);

  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone || null,
    password: hashedPassword,
    role: "PATIENT",
  });

  return User.findById(user._id);
};

// LOGIN
export const loginUser = async (data) => {
  const user = await User.findOne({
    email: data.email,
  }).select("+password +refreshSessions");

  if (!user) {
    throw Error("Invalid email or password");
  }

  if (!user.isActive) {
    throw Error("Your account is inactive");
  }

  const isPasswordValid = await comparePassword(data.password, user.password);

  if (!isPasswordValid) {
    throw Error("Invalid email or password");
  }

  const tokens = generateTokenPair(user);

  user.refreshSessions.push({
    tokenHash: tokens.refreshTokenHash,
    expiresAt: tokens.refreshExpiresAt,
  });

  user.lastLoginAt = new Date();

  await user.save();

  return {
    user: await User.findById(user._id),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

// REFRESH ACCESS TOKEN
export const refreshUserToken = async (refreshToken) => {
  let decoded;

  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw Error("Invalid or expired refresh token");
  }

  if (decoded.type !== "refresh") {
    throw Error("Invalid refresh token");
  }

  const tokenHash = hashToken(refreshToken);

  const user = await User.findById(decoded.sub).select("+refreshSessions");

  if (!user || !user.isActive) {
    throw Error("User not found or inactive");
  }

  const sessionIndex = user.refreshSessions.findIndex(
    (session) =>
      session.tokenHash === tokenHash && session.expiresAt > new Date(),
  );

  if (sessionIndex === -1) {
    throw Error("Refresh session is invalid");
  }

  // Remove old refresh session
  user.refreshSessions.splice(sessionIndex, 1);

  // Generate new token pair
  const tokens = generateTokenPair(user);

  user.refreshSessions.push({
    tokenHash: tokens.refreshTokenHash,
    expiresAt: tokens.refreshExpiresAt,
  });

  await user.save();

  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

// LOGOUT CURRENT SESSION
export const logoutUser = async (userId, refreshToken) => {
  const user = await User.findById(userId).select("+refreshSessions");

  if (!user) {
    throw Error("User not found");
  }

  const tokenHash = hashToken(refreshToken);

  user.refreshSessions = user.refreshSessions.filter(
    (session) => session.tokenHash !== tokenHash,
  );

  await user.save();

  return true;
};

// LOGOUT ALL DEVICES
export const logoutAllDevices = async (userId) => {
  const user = await User.findById(userId).select("+refreshSessions");

  if (!user) {
    throw Error("User not found");
  }

  user.refreshSessions = [];

  await user.save();

  return true;
};

// CHANGE PASSWORD
export const changeUserPassword = async (userId, data) => {
  const user = await User.findById(userId).select("+password +refreshSessions");

  if (!user) {
    throw Error("User not found");
  }

  const isValid = await comparePassword(data.currentPassword, user.password);

  if (!isValid) {
    throw Error("Current password is incorrect");
  }

  if (data.currentPassword === data.newPassword) {
    throw Error("New password must be different from current password");
  }

  user.password = await hashPassword(data.newPassword);

  // Invalidate all existing refresh sessions
  user.refreshSessions = [];

  await user.save();

  return true;
};

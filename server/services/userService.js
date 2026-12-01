import User from "../model/User.js";

// GET LOGGED-IN USER
export const getMyProfile = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw Error("User not found");
  }

  return user;
};

// UPDATE PROFILE
export const updateMyProfile = async (userId, data) => {
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: data,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!user) {
    throw Error("User not found");
  }

  return user;
};

// GET ALL USERS
export const getAllUsers = async (currentUser, query) => {
  const { page, limit, role, search, isActive } = query;

  const filter = {};

  // Hospital administrators can access
  // only users belonging to their hospital.
  if (currentUser.role === "HOSPITAL_ADMIN") {
    filter.hospitalId = currentUser.hospitalId;
  }

  if (currentUser.role === "SUPER_ADMIN") {
    // Super admin can access all hospitals.
  }

  if (role) {
    filter.role = role;
  }

  if (isActive !== undefined) {
    filter.isActive = isActive === "true";
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-refreshSessions")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET USER BY ID
export const getUserById = async (userId, currentUser) => {
  const filter = {
    _id: userId,
  };

  if (currentUser.role === "HOSPITAL_ADMIN") {
    filter.hospitalId = currentUser.hospitalId;
  }

  const user = await User.findOne(filter);

  if (!user) {
    throw Error("User not found");
  }

  return user;
};

// UPDATE USER ROLE
export const updateUserRole = async (userId, role, currentUser) => {
  const filter = { _id: userId };

  if (currentUser.role === "HOSPITAL_ADMIN") {
    filter.hospitalId = currentUser.hospitalId;
  }

  const user = await User.findOne(filter);

  if (!user) {
    throw Error("User not found");
  }

  if (user.role === "SUPER_ADMIN") {
    throw Error("Super admin role cannot be modified");
  }

  // Hospital admins cannot promote users to admin.
  if (currentUser.role === "HOSPITAL_ADMIN" && role === "HOSPITAL_ADMIN") {
    throw Error("You cannot assign the hospital admin role");
  }

  if (user._id.equals(currentUser._id)) {
    throw Error("You cannot change your own role");
  }

  user.role = role;

  // Invalidate refresh sessions after privilege changes.
  user.refreshSessions = [];

  await user.save();

  return User.findById(user._id);
};

// ACTIVATE / DEACTIVATE USER
export const updateUserStatus = async (userId, isActive, currentUser) => {
  const filter = { _id: userId };

  if (currentUser.role === "HOSPITAL_ADMIN") {
    filter.hospitalId = currentUser.hospitalId;
  }

  const user = await User.findOne(filter).select("+refreshSessions");

  if (!user) {
    throw Error("User not found");
  }

  if (user.role === "SUPER_ADMIN") {
    throw Error("Super admin status cannot be modified");
  }

  if (user._id.equals(currentUser._id)) {
    throw Error("You cannot deactivate your own account");
  }

  user.isActive = isActive;

  if (!isActive) {
    user.refreshSessions = [];
  }

  await user.save();

  return User.findById(user._id);
};

// DELETE USER
export const deleteUser = async (userId, currentUser) => {
  const filter = { _id: userId };

  if (currentUser.role === "HOSPITAL_ADMIN") {
    filter.hospitalId = currentUser.hospitalId;
  }

  const user = await User.findOne(filter);

  if (!user) {
    throw Error("User not found");
  }

  if (user.role === "SUPER_ADMIN") {
    throw Error("Super admin cannot be deleted");
  }

  if (user._id.equals(currentUser._id)) {
    throw Error("You cannot delete your own account");
  }

  await User.deleteOne({ _id: user._id });

  return true;
};

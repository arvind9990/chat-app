const User = require("../model/authModel");
const Chat = require("../model/chatModel");
const bcrypt = require("bcryptjs");

async function getAllUsers(req, res) {
  const loggedInUserId = req.params.id;
  try {
    const loggedInUser = await User.findById(loggedInUserId);
    if (!loggedInUser) {
      return res.json({ ok: false, error: "User not found" });
    }
    const blockedList = loggedInUser.blockedUsers || [];
    const users = await User.find({
      _id: { $ne: loggedInUserId, $nin: blockedList },
    });
    res.json({ ok: true, result: users });
  } catch (error) {
    console.log(error);
    res.json({ ok: false, error: "Failed to Access All Users Data" });
  }
}

async function updateUser(req, res) {
  const data = req.body || {};
  const updates = {};

  if (data.username !== undefined) {
    if (typeof data.username !== "string" || !data.username.trim()) {
      return res.status(400).json({ ok: false, error: "Username is required" });
    }
    updates.username = data.username.trim();
  }

  if (data.email !== undefined) {
    if (typeof data.email !== "string" || !data.email.trim().toLowerCase().endsWith("@gmail.com")) {
      return res.status(400).json({ ok: false, error: "Only Gmail address allowed (@gmail.com)" });
    }
    updates.email = data.email.trim().toLowerCase();
  }

  if (data.city !== undefined) {
    if (typeof data.city !== "string" || !data.city.trim()) {
      return res.status(400).json({ ok: false, error: "City is required" });
    }
    updates.city = data.city.trim();
  }

  if (data.gender !== undefined) {
    if (!["male", "female", "other"].includes(data.gender)) {
      return res.status(400).json({ ok: false, error: "Invalid gender" });
    }
    updates.gender = data.gender;
  }

  if (data.password) {
    if (typeof data.password !== "string" || data.password.length < 6) {
      return res.status(400).json({ ok: false, error: "Password must be at least 6 characters" });
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ ok: false, error: "No profile changes provided" });
  }

  try {
    if (data.password) {
      updates.password = await bcrypt.hash(data.password, 10);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!user) {
      return res.status(404).json({ ok: false, error: "User not found" });
    }

    const safeUser = user.toObject();
    delete safeUser.password;
    return res.json({ ok: true, user: safeUser });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ ok: false, error: "Email already registered" });
    }
    console.error("Profile update error:", error);
    return res.status(500).json({ ok: false, error: "Failed to update profile" });
  }
}

async function deleteUser(req, res) {
  try {
    const { loggedInUserId, targetUserId } = req.params;
    if (!loggedInUserId || !targetUserId) {
      return res.json({ ok: false, error: "Missing user IDs" });
    }
    await User.updateOne(
      { _id: loggedInUserId },
      { $addToSet: { blockedUsers: targetUserId } }
    );
    res.json({ ok: true, result: "User removed from your list" });
  } catch (error) {
    console.log(error);
    res.json({ ok: false, error: "Failed to remove user" });
  }
}

module.exports = { getAllUsers, updateUser, deleteUser };
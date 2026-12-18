const User = require("../model/authModel.js");
const cloudinary = require('../routes/cloudinary.js');
const bcrypt = require('bcryptjs');

function sanitizeImageSource(file) {
  if (typeof file !== 'string') return null;

  const trimmedFile = file.trim();
  if (!trimmedFile) return null;

  if (trimmedFile.startsWith('data:image/')) return trimmedFile;
  if (/^https?:\/\//i.test(trimmedFile)) return trimmedFile;

  return null;
}

async function createUser(req, res) {
  const data = req.body || {};
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const username = typeof data.username === 'string' ? data.username.trim() : '';
  const password = typeof data.password === 'string' ? data.password : '';

  if (!email || !email.endsWith("@gmail.com")) {
    return res.status(400).json({ ok: false, error: "Only Gmail address allowed (@gmail.com)" });
  }

  if (!username) {
    return res.status(400).json({ ok: false, error: "Username is required" });
  }

  if (password.length < 6) {
    return res.status(400).json({ ok: false, error: "Password must be at least 6 characters" });
  }

  if (!data.city?.trim()) {
    return res.status(400).json({ ok: false, error: "City is required" });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ ok: false, error: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let uploadedFile = typeof data.file === 'string' ? data.file : '';
    const validImageSource = sanitizeImageSource(data.file);

    if (validImageSource) {
      try {
        const imageData = await cloudinary.uploader.upload(validImageSource, {
          folder: "chat-app-local",
          resource_type: "image",
        });
        uploadedFile = imageData.secure_url;
      } catch (uploadError) {
        console.log("Cloudinary upload failed, using provided image:", uploadError.message);
      }
    }

    if (!uploadedFile) {
      return res.status(400).json({ ok: false, error: "Profile photo is required" });
    }

    const user = new User({
      username,
      email,
      password: hashedPassword,
      city: data.city.trim(),
      gender: data.gender,
      file: uploadedFile,
    });

    await user.save();

    const safeUser = user.toObject();
    delete safeUser.password;

    return res.status(201).json({ ok: true, result: "User Account Created Successfully", user: safeUser });
  } catch (error) {
    console.log("Signup error:", error);
    return res.status(500).json({ ok: false, error: "Failed to Create Account" });
  }
}

async function signin(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !email.endsWith("@gmail.com")) {
    return res.status(400).json({ ok: false, error: "Only Gmail address allowed" });
  }

  if (!password) {
    return res.status(400).json({ ok: false, error: "Password is required" });
  }

  try {
    const userdata = await User.findOne({ email });
    if (!userdata) {
      return res.status(404).json({ ok: false, error: "User does not exist" });
    }

    const isMatch = await bcrypt.compare(password, userdata.password);
    if (!isMatch) {
      return res.status(401).json({ ok: false, error: "Password is Incorrect" });
    }

    const safeUser = userdata.toObject();
    delete safeUser.password;

    return res.status(200).json({ ok: true, result: "Valid User", user: safeUser });
  } catch (error) {
    console.log("Signin error:", error);
    return res.status(500).json({ ok: false, error: "Unable to sign in. Please try again." });
  }
}

module.exports = { createUser, signin };
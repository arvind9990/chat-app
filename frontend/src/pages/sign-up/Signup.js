import axios from "axios";
import { toast } from "react-toastify";

export async function signup(formData, navigate) {
  if (checkValidation(formData)) return false;

  const data = {
    username: formData.username.trim(),
    password: formData.password,
    email: formData.email.trim().toLowerCase(),
    city: formData.city.trim(),
    gender: formData.gender,
  };

  try {
    const file = formData.file;
    const fileReader = new FileReader();
    const fileData = await new Promise((resolve, reject) => {
      fileReader.onload = () => resolve(fileReader.result);
      fileReader.onerror = () => reject(new Error("Could not read profile photo"));
      fileReader.readAsDataURL(file);
    });

    const res = await axios.post(
      `${import.meta.env.VITE_BACKEND_URL}/api/auth/sign-up`,
      { ...data, file: fileData }
    );

    if (res.data.ok) {
      toast.success("Account Created", { autoClose: 1000 });
      setTimeout(() => navigate("/"), 1000);
      return true;
    }

    throw new Error(res.data.error || "Account creation failed");
  } catch (error) {
    const message = error.response?.data?.error || error.message || "Account creation failed";
    toast.error(message);
    return false;
  }
}

function checkValidation(formData) {
  if (!formData.username.trim()) {
    toast.error("Username is required");
    return true;
  }

  if (!formData.password) {
    toast.error("Password is required");
    return true;
  }

  if (formData.password.length < 6) {
    toast.error("Password must be at least 6 characters");
    return true;
  }

  if (!formData.email.trim()) {
    toast.error("Email is required");
    return true;
  }

  if (!formData.email.trim().toLowerCase().endsWith("@gmail.com")) {
    toast.error("Only Gmail allowed (@gmail.com)");
    return true;
  }

  if (!formData.city.trim()) {
    toast.error("City is required");
    return true;
  }

  if (!formData.file) {
    toast.error("Profile photo is required");
    return true;
  }

  return false;
}
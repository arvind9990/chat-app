import axios from "axios";
import { toast } from "react-toastify";

export async function signin(
  credentials,
  error,
  setError,
  navigate,
  login,
  setLoggedInUser
) {
  const validationError = validateSignin(credentials, error, setError);
  if (validationError) return false;

  try {
    const email = credentials.email.trim().toLowerCase();
    const res = await axios.post(
      `${import.meta.env.VITE_BACKEND_URL}/api/auth/sign-in`,
      { email, password: credentials.password }
    );

    if (res.data.ok) {
      setLoggedInUser(res.data.user);
      localStorage.setItem("chatapp-user", JSON.stringify(res.data.user));
      login();
      toast.success("User Logged In", { autoClose: 1000 });
      navigate("/");
      return true;
    }

    throw new Error(res.data.error || "Unable to sign in");
  } catch (requestError) {
    const message =
      requestError.response?.data?.error ||
      requestError.message ||
      "Unable to connect to server";
    toast.error(message, { autoClose: 1500 });
    return false;
  }
}

export function validateSignin({ email, password }, error, setError) {
  let anyErrors = false;

  const nextErrors = { email: "", password: "" };
  if (!email?.trim()) {
    nextErrors.email = "Email is required";
    anyErrors = true;
  } else if (!email.trim().toLowerCase().endsWith("@gmail.com")) {
    nextErrors.email = "Only Gmail address allowed";
    anyErrors = true;
  }

  if (!password) {
    nextErrors.password = "Password is required";
    anyErrors = true;
  }

  setError(nextErrors);
  return anyErrors;
}
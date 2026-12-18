// Runtime validation coverage for signin validation and request handling.
import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import { toast } from "react-toastify";
import { signin, validateSignin } from "./Signin.js";

vi.mock("axios", () => ({ default: { post: vi.fn() } }));
vi.mock("react-toastify", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

describe("signin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: { setItem: vi.fn() },
    });
  });

  it("reports missing email and password", () => {
    const setError = vi.fn();

    expect(validateSignin({ email: "", password: "" }, {}, setError)).toBe(true);
    expect(setError).toHaveBeenCalledWith({
      email: "Email is required",
      password: "Password is required",
    });
  });

  it("normalizes the email and persists the authenticated user", async () => {
    const user = { _id: "user-1", email: "person@gmail.com" };
    axios.post.mockResolvedValue({ data: { ok: true, user } });
    const navigate = vi.fn();
    const login = vi.fn();
    const setLoggedInUser = vi.fn();

    const result = await signin(
      { email: "  PERSON@gmail.com  ", password: "secret1" },
      {},
      vi.fn(),
      navigate,
      login,
      setLoggedInUser
    );

    expect(result).toBe(true);
    expect(axios.post).toHaveBeenCalledWith(
      `${import.meta.env.VITE_BACKEND_URL}/api/auth/sign-in`,
      { email: "person@gmail.com", password: "secret1" }
    );
    expect(localStorage.setItem).toHaveBeenCalledWith(
      "chatapp-user",
      JSON.stringify(user)
    );
    expect(setLoggedInUser).toHaveBeenCalledWith(user);
    expect(login).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith("/");
  });

  it("shows the backend error without authenticating", async () => {
    axios.post.mockRejectedValue({
      response: { data: { error: "User does not exist" } },
    });
    const login = vi.fn();

    const result = await signin(
      { email: "missing@gmail.com", password: "secret1" },
      {},
      vi.fn(),
      vi.fn(),
      login,
      vi.fn()
    );

    expect(result).toBe(false);
    expect(login).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("User does not exist", {
      autoClose: 1500,
    });
  });
});

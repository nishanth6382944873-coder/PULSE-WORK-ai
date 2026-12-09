import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../context/authState";

const BLOCKED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "sample.com",
  "demo.com",
  "fake.com",
  "dummy.com",
  "mailinator.com",
  "tempmail.com",
  "yopmail.com",
  "guerrillamail.com",
  "10minutemail.com",
  "trashmail.com",
]);

const BLOCKED_PASSWORDS = new Set([
  "123456",
  "1234567",
  "12345678",
  "123456789",
  "password",
  "password123",
  "qwerty",
  "qwerty123",
  "abc123",
  "admin123",
  "test123",
  "letmein",
  "welcome",
]);

const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address" }),
  password: z.string().min(6, { error: "Password must be at least 6 characters" }),
});

const registerSchema = z.object({
  name: z.string().min(2, { error: "Name must be at least 2 characters" }),
  email: z
    .email({ error: "Enter a valid email address" })
    .refine(
      (val) => {
        const domain = val.trim().toLowerCase().split("@")[1] || "";
        return (
          !BLOCKED_EMAIL_DOMAINS.has(domain) &&
          !/\.(test|example|invalid|local|localhost)$/i.test(domain)
        );
      },
      { error: "Sample or disposable emails are not allowed. Use a real email." }
    ),
  password: z
    .string()
    .min(6, { error: "Password must be at least 6 characters" })
    .refine((val) => !BLOCKED_PASSWORDS.has(val.toLowerCase()), {
      error: "Sample or common passwords are not allowed.",
    })
    .refine((val) => /[a-zA-Z]/.test(val) && /[0-9]/.test(val), {
      error: "Password must include at least one letter and one number.",
    }),
  role: z.enum(["user", "admin"]),
});

function Login() {
  const { isAuthenticated, login, register: registerAccount } = useAuth();
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || "/home";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(mode === "login" ? loginSchema : registerSchema),
    defaultValues: { name: "", email: "", password: "", role: "user" },
  });

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setServerError("");
    reset({ name: "", email: "", password: "", role: "user" });
  }

  async function onSubmit(data) {
    setServerError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email: data.email, password: data.password });
      } else {
        await registerAccount({
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message || "Authentication failed. Check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-violet-600" />
      <div className="p-7">
        <div className="flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
              mode === "login"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
          {mode === "login" ? "Sign in to Pulse Work" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "login"
            ? "Enter your registered email and password."
            : "Register a new account stored in MongoDB."}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                placeholder="e.g. Nishanth"
                {...register("name")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.name && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.name.message}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              {...register("email")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 6 characters"
                {...register("password")}
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.password.message}
              </p>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label htmlFor="auth-role" className="block text-sm font-medium text-slate-700">
                Account Role
              </label>
              <select
                id="auth-role"
                {...register("role")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="user">User (Standard access)</option>
                <option value="admin">Admin (Full access)</option>
              </select>
            </div>
          )}

          {serverError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;

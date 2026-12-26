import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { login } from "../api/auth";
import { Icon } from "../components/Icon";
import { LoginPicture } from "../components/login/LoginPicture";
import { USER_KEY, useUser } from "../lib/useUser";
import type { Role } from "../types/auth";

const PORTALS: { role: Role; tab: string; about: string }[] = [
  {
    role: "chat",
    tab: "Chat support",
    about: "Please enter your details to see your leads.",
  },
  {
    role: "store",
    tab: "Store",
    about: "Please enter your details to see your branch leads.",
  },
  {
    role: "admin",
    tab: "Admin",
    about: "Please enter your details to manage leads and users.",
  },
];

/** One page for all three logins: /chat/login, /store/login and /admin/login */
export function LoginPage({ portal }: { portal: Role }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useUser();

  const enter = useMutation({
    mutationFn: () => login(username.trim(), password, portal),
    onSuccess: (newUser) => {
      queryClient.clear(); // nothing from the last person may stay on screen
      queryClient.setQueryData(USER_KEY, newUser);
    },
  });

  if (user) return <Navigate to="/" replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    enter.mutate();
  };

  return (
    <div className="login-ground grid min-h-dvh place-items-center p-3 sm:p-6">
      <title>Log in · KOC Leads</title>
      <main className="grid w-full max-w-260 rounded-3xl bg-white p-3 shadow-[0_8px_30px_rgb(30_40_60/0.12)] lg:min-h-163 lg:grid-cols-2">
        <div className="mx-auto flex w-full max-w-75 flex-col justify-center py-10">
          <div className="mb-7 flex items-center justify-center gap-2">
            <img src="/favicon.svg" alt="" width={26} height={26} />
            <span className="text-xl font-bold text-brand">KOC Leads</span>
          </div>

          <nav
            aria-label="Choose your login"
            className="mb-6 flex justify-center gap-1 self-center rounded-lg bg-[#f1f2f4] p-1"
          >
            {PORTALS.map((p) => (
              <Link
                key={p.role}
                to={`/${p.role}/login`}
                replace
                aria-current={p.role === portal ? "page" : undefined}
                className={`rounded-md px-3 py-2 text-[13px] font-medium ${
                  p.role === portal
                    ? "bg-white text-[#1f2733] shadow-sm"
                    : "text-[#5b6472] hover:text-[#1f2733]"
                }`}
              >
                {p.tab}
              </Link>
            ))}
          </nav>

          <h1 className="text-center text-xl font-semibold text-[#1f2733]">
            Welcome!
          </h1>
          <p className="mt-1 mb-6 text-center text-[13px] text-[#5b6472]">
            {PORTALS.find((p) => p.role === portal)?.about}
          </p>

          <form
            onSubmit={submit}
            className="flex flex-col gap-4 text-[13px] font-medium text-[#1f2733]"
          >
            <label>
              Username
              <input
                className="login-field"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <div>
              <label htmlFor="password">Password</label>
              <div className="relative">
                <input
                  id="password"
                  className="login-field pr-12"
                  name="password"
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 bottom-0 grid size-11 place-items-center rounded-lg text-[#5b6472] hover:text-[#1f2733]"
                >
                  <Icon name={showPassword ? "hide" : "show"} size={18} />
                </button>
              </div>
            </div>
            {enter.isError && (
              <p
                role="alert"
                className="rounded-lg bg-[#fdeeee] px-3 py-2.5 text-bad"
              >
                {enter.error.message}
              </p>
            )}
            <button
              type="submit"
              disabled={enter.isPending}
              className="mt-1 min-h-11 rounded-lg bg-[#1f2733] text-sm text-white hover:bg-[#313c4c] disabled:opacity-60"
            >
              {enter.isPending ? "Logging in…" : "Log In"}
            </button>
          </form>

          <p className="mt-7 text-center text-[13px] text-[#5b6472]">
            Forgot your password?{" "}
            <span className="font-medium text-[#1f2733]">Ask the admin</span>
          </p>
        </div>
        <LoginPicture />
      </main>
    </div>
  );
}

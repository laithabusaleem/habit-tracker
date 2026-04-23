"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

type Props = { showGitHub: boolean; showGoogle: boolean };

export function SignInPanel({ showGitHub, showGoogle }: Props) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const noOAuth = !showGitHub && !showGoogle;

  return (
    <div className="flex flex-col gap-3">
      {showGitHub && (
        <button
          type="button"
          className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white text-sm font-medium active:scale-[0.99] transition"
          onClick={() => {
            setLoading(true);
            signIn("github", { callbackUrl: "/app/today" });
          }}
          disabled={loading}
        >
          Continue with GitHub
        </button>
      )}
      {showGoogle && (
        <button
          type="button"
          className="w-full py-3 px-4 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium active:scale-[0.99] transition"
          onClick={() => {
            setLoading(true);
            signIn("google", { callbackUrl: "/app/today" });
          }}
          disabled={loading}
        >
          Continue with Google
        </button>
      )}
      {noOAuth && process.env.NODE_ENV === "development" && (
        <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
          Set <code className="text-xs">GITHUB_ID</code> and <code className="text-xs">GITHUB_SECRET</code> in{" "}
          <code className="text-xs">.env</code> or use the dev email sign-in below.
        </p>
      )}
      {process.env.NODE_ENV === "development" && (
        <form
          className="flex flex-col gap-2 pt-2 border-t border-slate-200"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            await signIn("credentials", { email, callbackUrl: "/app/today" });
            setLoading(false);
          }}
        >
          <label className="text-xs text-slate-500">Development email sign-in</label>
          <input
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-indigo-600 text-white text-sm"
            disabled={loading}
          >
            Sign in
          </button>
        </form>
      )}
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import * as React from "react";
import { SiteNavbar } from "@/components/site-navbar";
import { authClient } from "@/lib/auth-client";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path
        fill="#4285F4"
        d="M21.805 10.023h-9.18v3.955h5.273c-.227 1.2-.91 2.216-1.936 2.898v2.41h3.132c1.832-1.687 2.89-4.173 2.89-7.127 0-.687-.062-1.348-.179-1.977z"
      />
      <path
        fill="#34A853"
        d="M12.625 21c2.625 0 4.827-.87 6.436-2.355l-3.132-2.41c-.868.582-1.977.927-3.304.927-2.541 0-4.695-1.716-5.464-4.023H3.927v2.488A9.373 9.373 0 0 0 12.625 21z"
      />
      <path
        fill="#FBBC05"
        d="M7.161 13.139a5.633 5.633 0 0 1 0-3.596V7.055H3.927a9.373 9.373 0 0 0 0 8.572l3.234-2.488z"
      />
      <path
        fill="#EA4335"
        d="M12.625 6.52c1.427 0 2.709.491 3.716 1.455l2.786-2.786C17.447 3.618 15.245 2.682 12.625 2.682A9.373 9.373 0 0 0 3.927 7.055l3.234 2.488c.769-2.307 2.923-4.023 5.464-4.023z"
      />
    </svg>
  );
}

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value;
}

function RegisterPageContent() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const { error: signUpError } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (signUpError) {
      setError(signUpError.message || "Unable to create account. Please try again.");
      return;
    }

    router.push(nextPath);
    router.refresh();
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleLoading(true);
    const { error: googleError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: nextPath,
    });
    if (googleError) {
      setGoogleLoading(false);
      setError(googleError.message || "Unable to continue with Google.");
    }
  }

  return (
    <div className="min-h-svh bg-white text-foreground">
      <SiteNavbar />
      <main className="grid min-h-[calc(100svh-4.75rem)] lg:grid-cols-2">
        <div className="relative hidden lg:block">
          <Image
            src="/hero-railway.jpg"
            alt="Railway tracks leading toward a station platform at dusk"
            fill
            priority
            sizes="50vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(21,59,80,0.18)_0%,rgba(21,59,80,0.35)_45%,rgba(21,59,80,0.72)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(21,59,80,0.15)_0%,rgba(21,59,80,0.4)_100%)]" />
          <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
            {/* <Link href="/" className="inline-flex items-center gap-3 text-timetable-white">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-[#f2ce2e]">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                  <path d="M7 17c0 0 2-5 5-5s5-5 5-5" stroke="#153B50" strokeWidth="2.2" strokeLinecap="round" />
                  <circle cx="7" cy="17" r="1.8" fill="#153B50" />
                  <circle cx="17" cy="7" r="1.8" fill="#153B50" />
                </svg>
              </span>
              <span className="text-lg font-semibold tracking-[-0.03em]">Signal &amp; Schedule</span>
            </Link> */}

            <div className="max-w-md">
              
              <h2 className="mt-33 text-[clamp(2rem,3.6vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-timetable-white">
                Your journey starts with the right schedule.
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-7 text-track-mist/80">
                Create an account to book seats, manage trips, and keep your travel plans in one place.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-[440px]">
            <div className="mb-8">
              <h1 className="text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.35rem]">
                Create account
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted">
                Sign up to start booking your journeys.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              className="inline-flex w-full items-center justify-center gap-3 rounded-sm border border-track-mist bg-white px-4 py-3 text-sm font-medium text-signal-navy transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-70"
            >
              <GoogleIcon />
              {googleLoading ? "Connecting..." : "Continue with Google"}
            </button>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-track-mist" />
              <span className="text-xs text-muted">or</span>
              <div className="h-px flex-1 bg-track-mist" />
            </div>

            <form onSubmit={onSubmit} className="space-y-5">
              <label className="block">
                <span className="text-sm font-medium text-signal-navy">Full name</span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 w-full rounded-sm border border-track-mist bg-white px-4 py-3 text-sm text-signal-navy outline-none transition-[border-color,box-shadow] placeholder:text-muted/65 focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15"
                  placeholder="Your name"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-signal-navy">Email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-2 w-full rounded-sm border border-track-mist bg-white px-4 py-3 text-sm text-signal-navy outline-none transition-[border-color,box-shadow] placeholder:text-muted/65 focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15"
                  placeholder="you@example.com"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-signal-navy">Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-2 w-full rounded-sm border border-track-mist bg-white px-4 py-3 text-sm text-signal-navy outline-none transition-[border-color,box-shadow] placeholder:text-muted/65 focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15"
                  placeholder="At least 8 characters"
                />
              </label>

              {error ? (
                <p
                  role="alert"
                  className="rounded-sm border border-stop-red/25 bg-stop-red/6 px-4 py-3 text-sm text-stop-red"
                >
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="inline-flex w-full items-center justify-center rounded-sm border border-[#f2ce2e] bg-[#f2ce2e] px-6 py-3 text-sm font-medium text-signal-navy transition-colors duration-200 hover:bg-[#e4bf22] hover:border-[#e4bf22] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            <p className="mt-6 text-sm text-muted">
              Already have an account?{" "}
              <Link
                href={nextPath === "/" ? "/login" : `/login?next=${encodeURIComponent(nextPath)}`}
                className="font-medium text-signal-navy underline decoration-track-mist underline-offset-4 transition-colors hover:decoration-signal-navy"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-svh bg-white" />}>
      <RegisterPageContent />
    </Suspense>
  );
}


"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { authClient } from "@/lib/auth-client";

const PUBLIC_PATHS = new Set(["/", "/login", "/register"]);

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.has(pathname);
}

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value;
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  const isPublic = isPublicPath(pathname);

  React.useEffect(() => {
    if (isPublic || isPending || session?.user) {
      return;
    }

    const search = searchParams.toString();
    const currentPath = search ? `${pathname}?${search}` : pathname;
    router.replace(`/login?next=${encodeURIComponent(currentPath)}`);
  }, [isPublic, isPending, pathname, router, searchParams, session?.user]);

  if (isPublic) {
    return <>{children}</>;
  }

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#F4F6F3] px-6 text-sm text-muted">
        Checking your session...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#F4F6F3] px-6 text-sm text-muted">
        Redirecting to sign in...
      </div>
    );
  }

  return <>{children}</>;
}

export { safeNextPath };

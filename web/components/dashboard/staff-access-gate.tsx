"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { hasStaffRole } from "@/lib/roles";

export function StaffAccessGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();

  const allowed = hasStaffRole(session?.user?.role);

  React.useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/dashboard")}`);
    }
  }, [isPending, pathname, router, session?.user]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-6xl" aria-busy="true">
        <p className="text-sm text-muted">Checking access...</p>
      </div>
    );
  }

  if (!session?.user) {
    return null;
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="border-l-2 border-signal-amber bg-white px-4 py-3">
          <p className="text-sm leading-6 text-muted">
            <span className="font-medium text-signal-navy">Staff access required.</span>{" "}
            Only operators and administrators can access this page.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

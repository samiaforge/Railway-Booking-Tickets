"use client";

import * as React from "react";

import { authClient } from "@/lib/auth-client";
import {
  normalizeRole,
  roleBadgeClass,
  roleDotClass,
  roleLabel,
  USER_ROLES,
  type UserRole,
} from "@/lib/roles";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  image?: string | null;
  createdAt?: Date | string;
};

type SearchField = "email" | "name";

const PAGE_LIMIT = 100;

async function requestUsers(searchValue: string, searchField: SearchField) {
  return authClient.admin.listUsers({
    query: {
      limit: PAGE_LIMIT,
      sortBy: "createdAt",
      sortDirection: "desc",
      ...(searchValue
        ? {
            searchValue,
            searchField,
            searchOperator: "contains" as const,
          }
        : {}),
    },
  });
}

function formatDate(value?: Date | string) {
  if (!value) {
    return "—";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function TableAvatar({ user }: { user: AdminUser }) {
  const [failedImage, setFailedImage] = React.useState<string | null>(null);
  const label = user.name || user.email;
  const image = user.image && failedImage !== user.image ? user.image : null;
  const initials =
    label
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "?";

  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-track-mist bg-[#eef3f0] font-mono text-[0.68rem] font-medium text-signal-navy">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- OAuth avatars come from arbitrary external hosts and render at 36px.
        <img
          key={image}
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailedImage(image)}
        />
      ) : (
        initials
      )}
    </span>
  );
}

function RoleBadge({ role }: { role?: string | null }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        roleBadgeClass(role),
      ].join(" ")}
    >
      <span className={["h-1.5 w-1.5 rounded-full", roleDotClass(role)].join(" ")} />
      {roleLabel(role)}
    </span>
  );
}

export default function DashboardUsersPage() {
  const { data: session, isPending } = authClient.useSession();
  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [listError, setListError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [searchField, setSearchField] = React.useState<SearchField>("email");
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  const isAdmin = normalizeRole(session?.user?.role) === "admin";
  const authReady = !isPending;

  function applyUsers(nextUsers: AdminUser[], nextTotal: number) {
    setUsers(nextUsers);
    setTotal(nextTotal);
  }

  React.useEffect(() => {
    if (!authReady || !isAdmin) {
      return;
    }

    let active = true;

    void (async () => {
      setLoading(true);
      setListError(null);

      const { data, error } = await requestUsers("", "email");
      if (!active) {
        return;
      }

      if (error) {
        setListError(error.message || "Could not load users.");
        applyUsers([], 0);
      } else {
        applyUsers(
          (data?.users ?? []).map((user) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role ?? "passenger",
            image: user.image ?? null,
            createdAt: user.createdAt,
          })),
          data?.total ?? 0,
        );
      }

      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [authReady, isAdmin]);

  async function loadUsers(nextSearch = search, nextField = searchField) {
    if (!isAdmin) {
      return;
    }

    setLoading(true);
    setListError(null);
    setActionError(null);

    const { data, error } = await requestUsers(nextSearch.trim(), nextField);

    if (error) {
      setListError(error.message || "Could not load users.");
      applyUsers([], 0);
    } else {
      applyUsers(
        (data?.users ?? []).map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role ?? "passenger",
          image: user.image ?? null,
          createdAt: user.createdAt,
        })),
        data?.total ?? 0,
      );
    }

    setLoading(false);
  }

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadUsers(search, searchField);
  }

  async function handleClearSearch() {
    setSearch("");
    await loadUsers("", searchField);
  }

  async function handleRoleChange(user: AdminUser, nextRole: UserRole) {
    const currentRole = normalizeRole(user.role);

    if (!isAdmin || nextRole === currentRole || updatingId) {
      return;
    }

    const confirmed = window.confirm(
      `Change role for ${user.name || user.email} (${user.email}) from ${roleLabel(currentRole)} to ${roleLabel(nextRole)}?`,
    );
    if (!confirmed) {
      return;
    }

    setUpdatingId(user.id);
    setActionError(null);
    setNotice(null);

    const { error } = await authClient.admin.setRole({
      userId: user.id,
      role: nextRole,
    });

    setUpdatingId(null);

    if (error) {
      setActionError(error.message || `Could not update the role for ${user.email}.`);
      return;
    }

    setUsers((current) =>
      current.map((item) => (item.id === user.id ? { ...item, role: nextRole } : item)),
    );
    setNotice(`${user.name || user.email}: role updated to ${roleLabel(nextRole)}.`);
  }

  const ownUserId = session?.user?.id;

  if (!authReady) {
    return (
      <div className="mx-auto max-w-6xl" aria-busy="true">
        <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Manage</p>
        <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
          Users &amp; roles
        </h1>
        <p className="mt-3 text-sm text-muted">Checking access...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-6xl">
        <header className="max-w-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Manage</p>
          <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            Users &amp; roles
          </h1>
        </header>
        <div className="mt-6 border-l-2 border-signal-amber bg-white px-4 py-3">
          <p className="text-sm leading-6 text-muted">
            <span className="font-medium text-signal-navy">Admin access required.</span>{" "}
            Only administrators can view accounts or change roles.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            Users &amp; roles
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted">
            Review accounts and move people between passenger, operator, and admin access.
          </p>
        </div>
        <p className="font-mono text-[0.68rem] tracking-[0.08em] text-muted">
          {total} {total === 1 ? "account" : "accounts"}
        </p>
      </header>

      <form
        onSubmit={handleSearch}
        className="mt-4 flex flex-col gap-2 border border-track-mist bg-white p-2 sm:flex-row sm:items-center"
      >
        <label className="sr-only" htmlFor="user-search-field">
          Search field
        </label>
        <select
          id="user-search-field"
          value={searchField}
          onChange={(event) => setSearchField(event.target.value as SearchField)}
          className="rounded-sm border border-track-mist bg-[#f4f6f3] px-3 py-2 text-sm text-signal-navy outline-none transition-colors focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15 sm:w-[7.5rem]"
        >
          <option value="email">Email</option>
          <option value="name">Name</option>
        </select>

        <label className="sr-only" htmlFor="user-search">
          Search users
        </label>
        <input
          id="user-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={searchField === "email" ? "Search by email" : "Search by name"}
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-signal-navy outline-none placeholder:text-muted/65"
        />

        <div className="flex items-center gap-2">
          {search ? (
            <button
              type="button"
              onClick={handleClearSearch}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-sm border border-track-mist px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-[#eef3f0] hover:text-signal-navy disabled:cursor-not-allowed disabled:opacity-60"
            >
              Clear
            </button>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center rounded-sm border border-[#f2ce2e] bg-[#f2ce2e] px-4 py-2 text-sm font-medium text-signal-navy transition-colors hover:border-[#e4bf22] hover:bg-[#e4bf22] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>
      </form>

      {notice ? (
        <div
          role="status"
          className="mt-4 border-l-2 border-platform-green bg-white px-4 py-3 text-sm text-platform-green"
        >
          {notice}
        </div>
      ) : null}

      {actionError ? (
        <div
          role="alert"
          className="mt-4 border-l-2 border-stop-red bg-white px-4 py-3 text-sm text-stop-red"
        >
          {actionError}
        </div>
      ) : null}

      <div className="mt-4 border border-track-mist bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left" aria-busy={loading}>
            <thead>
              <tr className="border-b border-track-mist bg-[#eef2f0]">
                <th scope="col" className="px-5 py-3 font-mono text-[0.65rem] font-medium tracking-[0.08em] text-muted">
                  Account
                </th>
                <th scope="col" className="px-5 py-3 font-mono text-[0.65rem] font-medium tracking-[0.08em] text-muted">
                  Joined
                </th>
                <th scope="col" className="px-5 py-3 font-mono text-[0.65rem] font-medium tracking-[0.08em] text-muted">
                  Role
                </th>
                <th scope="col" className="px-5 py-3 font-mono text-[0.65rem] font-medium tracking-[0.08em] text-muted">
                  Assign role
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-muted">
                    Loading accounts...
                  </td>
                </tr>
              ) : listError ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-stop-red">Could not load accounts</p>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">
                      {listError} The Better Auth admin API requires an admin session.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadUsers()}
                      className="mt-4 inline-flex items-center justify-center rounded-sm border border-track-mist px-4 py-2 text-sm font-medium text-signal-navy transition-colors hover:bg-[#eef3f0]"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-muted">
                    No accounts match this search.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="border-b border-track-mist/75 last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <TableAvatar user={user} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 truncate text-sm font-medium text-signal-navy">
                            <span className="truncate">{user.name || "Unnamed account"}</span>
                            {user.id === ownUserId ? (
                              <span className="shrink-0 font-mono text-[0.6rem] font-normal text-muted">
                                you
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate font-mono text-[0.72rem] text-muted">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-muted">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-5 py-4">
                      {user.id === ownUserId ? (
                        <span className="font-mono text-[0.68rem] text-muted">Current account</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <label className="sr-only" htmlFor={`role-${user.id}`}>
                            Role for {user.name || user.email}
                          </label>
                          <select
                            id={`role-${user.id}`}
                            value={normalizeRole(user.role)}
                            onChange={(event) =>
                              void handleRoleChange(user, event.target.value as UserRole)
                            }
                            disabled={updatingId !== null}
                            className="w-full min-w-[8.5rem] rounded-sm border border-track-mist bg-white px-3 py-2 text-sm text-signal-navy outline-none transition-colors focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {USER_ROLES.map((role) => (
                              <option key={role.value} value={role.value}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                          {updatingId === user.id ? (
                            <span className="font-mono text-[0.62rem] text-muted">Saving...</span>
                          ) : null}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-1 border-t border-track-mist px-5 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            Showing {users.length} of {total} {total === 1 ? "account" : "accounts"}
          </p>
          <p className="font-mono text-[0.62rem]">
            Role changes apply on the next session or token refresh.
          </p>
        </div>
      </div>
    </div>
  );
}

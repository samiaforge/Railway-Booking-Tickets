export const USER_ROLES = [
  {
    value: "passenger",
    label: "Passenger",
    summary: "Books seats, pays for journeys, and views their own bookings.",
  },
  {
    value: "operator",
    label: "Operator",
    summary: "Manages trains, schedules, trips, and reviews all bookings.",
  },
  {
    value: "admin",
    label: "Admin",
    summary: "Manages stations, routes, users, roles, and booking exceptions.",
  },
] as const;

export type UserRole = (typeof USER_ROLES)[number]["value"];

export function sessionRoles(role: string | null | undefined) {
  return (role ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function hasStaffRole(role: string | null | undefined) {
  return sessionRoles(role).some((item) => item === "admin" || item === "operator");
}

export function normalizeRole(role: string | null | undefined): UserRole {
  if (role === "operator" || role === "admin") {
    return role;
  }

  return "passenger";
}

export function roleLabel(role: string | null | undefined) {
  return USER_ROLES.find((item) => item.value === normalizeRole(role))?.label ?? "Passenger";
}

export function roleBadgeClass(role: string | null | undefined) {
  switch (normalizeRole(role)) {
    case "admin":
      return "border-signal-navy bg-signal-navy text-timetable-white";
    case "operator":
      return "border-[#d9b13c]/50 bg-[#f2ce2e]/15 text-[#7a5d00]";
    default:
      return "border-track-mist bg-[#f4f6f3] text-muted";
  }
}

export function roleDotClass(role: string | null | undefined) {
  switch (normalizeRole(role)) {
    case "admin":
      return "bg-[#f2ce2e]";
    case "operator":
      return "bg-[#c79a1a]";
    default:
      return "bg-muted/55";
  }
}

export type TopTrainSummary = {
  trainId: string;
  trainName: string;
  trainNumber: string;
  confirmedTickets: number;
};

export type DashboardSummary = {
  confirmedTickets: number;
  totalBookingsLast7Days: number;
  bookingStatusBreakdown: {
    pending_payment: number;
    confirmed: number;
    cancelled: number;
  };
  revenueMinor: number;
  seatsSold: number;
  currency: "BDT";
  topTrains: TopTrainSummary[];
};

type TokenResponse = {
  token?: string;
};

type ErrorResponse = {
  error?: {
    message?: string;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function getJwtToken() {
  const response = await fetch(`${API_URL}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as TokenResponse;
  return data.token ?? null;
}

async function getAuthHeaders() {
  const token = await getJwtToken();

  if (!token) {
    throw new Error("Please sign in with an operator or admin account.");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

async function readJson<T>(response: Response) {
  const data = (await response.json()) as T & ErrorResponse;

  if (!response.ok) {
    throw new Error(data.error?.message || "The request could not be completed.");
  }

  return data;
}

export async function getDashboardSummary() {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/admin/dashboard/summary`, {
    headers,
    cache: "no-store",
  });
  const data = await readJson<{ data?: DashboardSummary }>(response);

  if (!data.data) {
    throw new Error("Dashboard summary could not be loaded.");
  }

  return data.data;
}

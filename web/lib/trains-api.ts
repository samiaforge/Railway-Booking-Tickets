export type Train = {
  _id: string;
  name: string;
  number: string;
  origin: string;
  destination: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  seatsLeft: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type TrainInput = {
  name: string;
  number: string;
  origin: string;
  destination: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  fareBdt: number;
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

async function getAuthHeaders(includeJson = false) {
  const token = await getJwtToken();

  if (!token) {
    throw new Error("Please sign in with an operator or admin account.");
  }

  return {
    Authorization: `Bearer ${token}`,
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
  };
}

async function readJson<T>(response: Response) {
  const data = (await response.json()) as T & ErrorResponse;

  if (!response.ok) {
    throw new Error(data.error?.message || "The request could not be completed.");
  }

  return data;
}

export async function getTrains() {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/trains`, {
    headers,
    cache: "no-store",
  });
  const data = await readJson<{ data?: Train[] }>(response);

  return data.data ?? [];
}

export async function getTrain(id: string) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/trains/${id}`, {
    headers,
    cache: "no-store",
  });
  const data = await readJson<{ data?: Train }>(response);

  if (!data.data) {
    throw new Error("The train could not be loaded.");
  }

  return data.data;
}

export async function createTrain(input: TrainInput) {
  const headers = await getAuthHeaders(true);
  const response = await fetch(`${API_URL}/api/v1/trains`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const data = await readJson<{ data?: Train }>(response);

  if (!data.data) {
    throw new Error("The train could not be saved.");
  }

  return data.data;
}

export async function updateTrain(id: string, input: TrainInput) {
  const headers = await getAuthHeaders(true);
  const response = await fetch(`${API_URL}/api/v1/trains/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(input),
  });
  const data = await readJson<{ data?: Train }>(response);

  if (!data.data) {
    throw new Error("The train could not be saved.");
  }

  return data.data;
}

export async function deleteTrain(id: string) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/api/v1/trains/${id}`, {
    method: "DELETE",
    headers,
  });

  await readJson<{ data?: { id: string } }>(response);
}

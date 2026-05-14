const BASE_URL = "http://localhost:8000";

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export type Item = {
  name: string;
  quantity: string;
  calories: string;
  protein: string;
};

export const api = {
  getItems: (): Promise<Item[]> => request<Item[]>("/items"),

  createItem: (item: Item): Promise<Item> =>
    request<Item>("/items", {
      method: "POST",
      body: JSON.stringify(item),
    }),
};

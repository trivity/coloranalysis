// Customer-facing API client (accounts + analyses). Sends session cookie.
async function req(method, path, body) {
  const res = await fetch(`/api/app${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    credentials: "include",
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const e = new Error((data && data.error) || `Request failed (${res.status}).`);
    e.status = res.status;
    throw e;
  }
  return data;
}

export const account = {
  signup: (b) => req("POST", "/account/signup", b),
  login: (b) => req("POST", "/account/login", b),
  logout: () => req("POST", "/account/logout", {}),
  me: () => req("GET", "/account/me"),
  history: () => req("GET", "/account/history"),
};

export const analyses = {
  save: (b) => req("POST", "/analyses/save", b),
  get: (shareId) => req("GET", `/analyses/get?shareId=${encodeURIComponent(shareId)}`),
};

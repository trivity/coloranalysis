// Admin API client. Always sends the session cookie.
async function req(method, pathAndQuery, body) {
  const res = await fetch(`/api/admin${pathAndQuery}`, {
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

export const api = {
  get: (p) => req("GET", p),
  post: (p, b) => req("POST", p, b || {}),
  patch: (p, b) => req("PATCH", p, b || {}),
  del: (p) => req("DELETE", p),
};

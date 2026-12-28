export const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function postJson(path, body) {
    let res;
    try {
        res = await fetch(API + path, {
            method: "POST",
            headers: { "Content-Type": "application/json"},
            body: JSON.stringify(body),
         });
    }catch {
    const err = new Error("Cannot reach the server. Please check your connection.");
    err.offline = true;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || "Something went wrong.");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
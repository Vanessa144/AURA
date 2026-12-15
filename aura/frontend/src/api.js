// Por padrão usa /api (repassado pelo Vite ao backend; veja vite.config.js).
// Só defina VITE_API_URL se for publicar o frontend separado da API.
const BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "aura_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

function mensagemDeErro(corpo, status) {
  const d = corpo?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d) && d.length) {
    // Erros de validação do FastAPI/Pydantic
    return d.map((e) => (e.msg || "").replace(/^Value error, /, "")).join(" ");
  }
  if (status === 502 || status === 503 || status === 504) {
    return "A API não respondeu. Verifique se o backend está rodando (python run_dev.py).";
  }
  return `Erro inesperado (${status}).`;
}

async function req(path, { method = "GET", body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Não foi possível conectar à API. Verifique se o backend está rodando (python run_dev.py).");
  }

  if (res.status === 204) return null;
  const corpo = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("aura:logout"));
    throw new Error(mensagemDeErro(corpo, res.status));
  }
  return corpo;
}

export const api = {
  get: (p) => req(p),
  post: (p, body) => req(p, { method: "POST", body }),
  put: (p, body) => req(p, { method: "PUT", body }),
  patch: (p, body) => req(p, { method: "PATCH", body }),
  del: (p) => req(p, { method: "DELETE" }),
};

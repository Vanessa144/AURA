import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api
      .get("/auth/me")
      .then(setUsuario)
      .catch(() => setToken(null))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    const aoExpirar = () => {
      setToken(null);
      setUsuario(null);
    };
    window.addEventListener("aura:logout", aoExpirar);
    return () => window.removeEventListener("aura:logout", aoExpirar);
  }, []);

  const iniciarSessao = useCallback((resp) => {
    setToken(resp.access_token);
    setUsuario(resp.usuario);
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      carregando,
      login: async (email, senha) => iniciarSessao(await api.post("/auth/login", { email, senha })),
      registrar: async (nome, email, senha) =>
        iniciarSessao(await api.post("/auth/registro", { nome, email, senha })),
      esqueciSenha: async (email) => api.post("/auth/esqueci-senha", { email }),
      redefinirSenha: async (email, codigo, nova_senha) =>
        iniciarSessao(await api.post("/auth/redefinir-senha", { email, codigo, nova_senha })),
      loginGoogle: async (credential) => iniciarSessao(await api.post("/auth/google", { credential })),
      atualizarPerfil: async (nome) => setUsuario(await api.put("/auth/me", { nome })),
      sair: () => {
        setToken(null);
        setUsuario(null);
      },
    }),
    [usuario, carregando, iniciarSessao]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
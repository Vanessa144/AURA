import { useEffect, useRef } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function carregarScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const existente = document.querySelector('script[data-gsi="1"]');
    if (existente) {
      existente.addEventListener("load", resolve);
      existente.addEventListener("error", () => reject(new Error("Falha ao carregar o Google.")));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.dataset.gsi = "1";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Falha ao carregar o Google."));
    document.head.appendChild(s);
  });
}

/** Botão oficial "Sign in with Google" (Google Identity Services). Devolve o ID token (credential). */
export default function GoogleButton({ texto = "signin_with", onCredential, onError }) {
  const slot = useRef(null);
  const cb = useRef({ onCredential, onError });
  cb.current = { onCredential, onError };

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelado = false;
    carregarScript()
      .then(() => {
        if (cancelado || !slot.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (resp) => cb.current.onCredential(resp.credential),
        });
        window.google.accounts.id.renderButton(slot.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: texto,
          locale: "pt-BR",
          logo_alignment: "center",
          width: Math.max(200, Math.min(400, slot.current.clientWidth || 340)),
        });
      })
      .catch((e) => cb.current.onError?.(e.message));
    return () => {
      cancelado = true;
    };
  }, [texto]);

  if (!CLIENT_ID) {
    return (
      <button type="button" className="btn-google" disabled title="Defina VITE_GOOGLE_CLIENT_ID no .env do frontend">
        Google indisponível (configure o Client ID)
      </button>
    );
  }
  return <div ref={slot} className="google-slot" />;
}

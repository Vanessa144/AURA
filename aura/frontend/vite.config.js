import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// O navegador chama a API em /api (mesma origem do site). O Vite repassa essas
// chamadas ao backend (https://127.0.0.1:8000), aceitando o certificado
// autoassinado de desenvolvimento. Assim o navegador nunca precisa confiar nele.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxy = {
    "/api": {
      target: env.API_TARGET || "https://127.0.0.1:8000",
      changeOrigin: true,
      secure: false,
      rewrite: (caminho) => caminho.replace(/^\/api/, ""),
    },
  };
  return {
    plugins: [react()],
    server: { port: 5173, proxy },
    preview: { proxy },
  };
});

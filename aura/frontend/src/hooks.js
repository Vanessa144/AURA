import { useCallback, useState } from "react";
import { api } from "./api.js";

/** Ações de CRUD sobre atividades compartilhadas pelas páginas. `recarregar` é chamada após cada mudança. */
export function useAcoesAtividade(recarregar) {
  const [modal, setModal] = useState(null); // null | { inicial?, categoriaPadrao? }
  const [erro, setErro] = useState("");

  const executar = useCallback(
    async (fn) => {
      setErro("");
      try {
        await fn();
        await recarregar();
      } catch (e) {
        setErro(e.message);
      }
    },
    [recarregar]
  );

  return {
    modal,
    erro,
    abrirNova: (extra = {}) => setModal(extra),
    abrirEdicao: (a) => setModal({ inicial: a }),
    fechar: () => setModal(null),
    salvar: async (payload) => {
      if (modal?.inicial?.id) await api.put(`/atividades/${modal.inicial.id}`, payload);
      else await api.post("/atividades", payload);
      await recarregar();
    },
    alternar: (a) => executar(() => api.patch(`/atividades/${a.id}/status`, { status: a.status === "feito" ? "a_fazer" : "feito" })),
    mudarStatus: (a, status) => executar(() => api.patch(`/atividades/${a.id}/status`, { status })),
    excluir: (a) => {
      if (!window.confirm(`Excluir "${a.titulo}"?`)) return;
      return executar(() => api.del(`/atividades/${a.id}`));
    },
  };
}

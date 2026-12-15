import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useOutletContext, useParams } from "react-router-dom";
import ActivityModal from "../components/ActivityModal.jsx";
import AtividadeRow from "../components/AtividadeRow.jsx";
import Icon from "../components/Icon.jsx";
import { api } from "../api.js";
import { useAcoesAtividade } from "../hooks.js";
import { dataCurta, toISO } from "../utils.js";

export default function Categoria() {
  const { chave } = useParams();
  const { categorias } = useOutletContext();
  const categoria = categorias.find((c) => c.chave === chave);
  const [atividades, setAtividades] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const carregar = useCallback(async () => {
    if (!categoria) return;
    try {
      setAtividades(await api.get(`/atividades?categoria_id=${categoria.id}`));
      setErroCarga("");
    } catch (e) {
      setErroCarga(e.message);
    } finally {
      setCarregando(false);
    }
  }, [categoria?.id]);

  useEffect(() => {
    setCarregando(true);
    carregar();
  }, [carregar]);

  const acoes = useAcoesAtividade(carregar);

  const porDia = useMemo(() => {
    const grupos = new Map();
    for (const a of atividades) {
      if (!grupos.has(a.data)) grupos.set(a.data, []);
      grupos.get(a.data).push(a);
    }
    return [...grupos.entries()];
  }, [atividades]);

  if (categorias.length && !categoria) return <Navigate to="/" replace />;
  if (!categoria) return null;

  const pendentes = atividades.filter((a) => a.status !== "feito").length;

  return (
    <div className="pagina">
      <header className="topo">
        <div>
          <p className="sobretitulo">CATEGORIA</p>
          <h1 className="titulo-serif"><span className={`ponto grande cat-${categoria.chave}`} /> {categoria.nome}</h1>
          <p className="sub">{atividades.length} atividade{atividades.length === 1 ? "" : "s"} · {pendentes} pendente{pendentes === 1 ? "" : "s"}</p>
        </div>
        <button className="btn-verde" onClick={() => acoes.abrirNova({ categoriaPadrao: categoria.id })}>
          <Icon name="plus" size={16} /> Nova atividade
        </button>
      </header>

      {erroCarga && <p className="erro-claro" role="alert">{erroCarga}</p>}
      {acoes.erro && <p className="erro-claro" role="alert">{acoes.erro}</p>}

      {carregando ? (
        <p className="vazio">Carregando…</p>
      ) : porDia.length === 0 ? (
        <p className="vazio">Nenhuma atividade nesta categoria ainda.</p>
      ) : (
        porDia.map(([dia, itens]) => (
          <section key={dia} className="cartao grupo-dia">
            <h2 className="logo-serif">{dataCurta(dia)}{dia === toISO(new Date()) && " · hoje"}</h2>
            <ul className="lista">
              {itens.map((a) => (
                <AtividadeRow key={a.id} a={a} onToggle={acoes.alternar} onEdit={acoes.abrirEdicao} onDelete={acoes.excluir} mostrarData="sem horário" />
              ))}
            </ul>
          </section>
        ))
      )}

      {acoes.modal && (
        <ActivityModal
          inicial={acoes.modal.inicial}
          categorias={categorias}
          categoriaPadrao={acoes.modal.categoriaPadrao}
          dataPadrao={toISO(new Date())}
          onClose={acoes.fechar}
          onSave={acoes.salvar}
        />
      )}
    </div>
  );
}

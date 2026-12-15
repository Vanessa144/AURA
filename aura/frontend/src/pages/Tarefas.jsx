import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import ActivityModal from "../components/ActivityModal.jsx";
import Icon from "../components/Icon.jsx";
import { api } from "../api.js";
import { useAcoesAtividade } from "../hooks.js";
import { STATUS_ROTULOS, dataCurta, hhmm, toISO } from "../utils.js";

const COLUNAS = ["a_fazer", "fazendo", "feito"];

export default function Tarefas() {
  const { categorias } = useOutletContext();
  const [atividades, setAtividades] = useState([]);
  const [filtro, setFiltro] = useState("todas");
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");
  const [sobre, setSobre] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setAtividades(await api.get("/atividades"));
      setErroCarga("");
    } catch (e) {
      setErroCarga(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const acoes = useAcoesAtividade(carregar);
  const lista = filtro === "todas" ? atividades : atividades.filter((a) => a.categoria.chave === filtro);

  function soltar(e, status) {
    e.preventDefault();
    setSobre(null);
    const id = Number(e.dataTransfer.getData("text/plain"));
    const a = atividades.find((x) => x.id === id);
    if (a && a.status !== status) acoes.mudarStatus(a, status);
  }

  return (
    <div className="pagina">
      <header className="topo">
        <div>
          <p className="sobretitulo">QUADRO DE TAREFAS</p>
          <h1 className="titulo-serif">Tarefas</h1>
          <p className="sub">Arraste os cartões ou use as setas para mudar a situação.</p>
        </div>
        <button className="btn-verde" onClick={() => acoes.abrirNova({ })}>
          <Icon name="plus" size={16} /> Nova tarefa
        </button>
      </header>

      <div className="filtros">
        <button className={`chip ${filtro === "todas" ? "ativo" : ""}`} onClick={() => setFiltro("todas")}>Todas</button>
        {categorias.map((c) => (
          <button key={c.id} className={`chip cat-${c.chave} ${filtro === c.chave ? "ativo" : ""}`} onClick={() => setFiltro(c.chave)}>{c.nome}</button>
        ))}
      </div>

      {erroCarga && <p className="erro-claro" role="alert">{erroCarga}</p>}
      {acoes.erro && <p className="erro-claro" role="alert">{acoes.erro}</p>}

      {carregando ? (
        <p className="vazio">Carregando…</p>
      ) : (
        <div className="kanban">
          {COLUNAS.map((status, idx) => {
            const itens = lista.filter((a) => a.status === status);
            return (
              <section
                key={status}
                className={`coluna-kanban ${sobre === status ? "sobre" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setSobre(status); }}
                onDragLeave={() => setSobre((s) => (s === status ? null : s))}
                onDrop={(e) => soltar(e, status)}
                aria-label={STATUS_ROTULOS[status]}
              >
                <h2><span className={`bolinha st-${status}`} /> {STATUS_ROTULOS[status]} <em>{itens.length}</em></h2>
                {itens.length === 0 && <p className="vazio-pequeno">Nada por aqui.</p>}
                {itens.map((a) => (
                  <article
                    key={a.id}
                    className="tarefa"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", String(a.id))}
                  >
                    <span className={`pilula cat-${a.categoria.chave}`}>{a.categoria.nome}</span>
                    <strong>{a.titulo}</strong>
                    <small>
                      {dataCurta(a.data)}
                      {a.hora_inicio && ` · ${hhmm(a.hora_inicio)}–${hhmm(a.hora_fim)}`}
                      {a.data < toISO(new Date()) && a.status !== "feito" && <span className="atrasada"> · atrasada</span>}
                    </small>
                    <div className="tarefa-acoes">
                      <button disabled={idx === 0} onClick={() => acoes.mudarStatus(a, COLUNAS[idx - 1])} aria-label="Mover para a esquerda"><Icon name="left" size={16} /></button>
                      <button disabled={idx === COLUNAS.length - 1} onClick={() => acoes.mudarStatus(a, COLUNAS[idx + 1])} aria-label="Mover para a direita"><Icon name="right" size={16} /></button>
                      <span />
                      <button onClick={() => acoes.abrirEdicao(a)} aria-label={`Editar ${a.titulo}`}><Icon name="pencil" size={16} /></button>
                      <button onClick={() => acoes.excluir(a)} aria-label={`Excluir ${a.titulo}`}><Icon name="trash" size={16} /></button>
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}

      {acoes.modal && (
        <ActivityModal
          inicial={acoes.modal.inicial}
          categorias={categorias}
          dataPadrao={toISO(new Date())}
          onClose={acoes.fechar}
          onSave={acoes.salvar}
        />
      )}
    </div>
  );
}

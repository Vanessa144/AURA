import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import ActivityModal from "../components/ActivityModal.jsx";
import AtividadeRow from "../components/AtividadeRow.jsx";
import Icon from "../components/Icon.jsx";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useAcoesAtividade } from "../hooks.js";
import {
  DIAS_CURTOS, addDays, dataLonga, fmtDuracao, mesAno, minutosLivres, parseISO, saudacao, semanaDe, toISO,
} from "../utils.js";

export default function MeuDia() {
  const { usuario } = useAuth();
  const { categorias } = useOutletContext();
  const hoje = toISO(new Date());
  const [dia, setDia] = useState(hoje);
  const [atividades, setAtividades] = useState([]);
  const [checkin, setCheckin] = useState(null);
  const [filtro, setFiltro] = useState("todas");
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [lista, ci] = await Promise.all([
        api.get(`/atividades?data=${dia}`),
        api.get(`/energia/checkin?data=${dia}`),
      ]);
      setAtividades(lista);
      setCheckin(ci);
      setErroCarga("");
    } catch (e) {
      setErroCarga(e.message);
    } finally {
      setCarregando(false);
    }
  }, [dia]);

  useEffect(() => {
    setCarregando(true);
    carregar();
  }, [carregar]);

  const acoes = useAcoesAtividade(carregar);
  const semana = useMemo(() => semanaDe(dia), [dia]);
  const visiveis = filtro === "todas" ? atividades : atividades.filter((a) => a.categoria.chave === filtro);
  const concluidas = atividades.filter((a) => a.status === "feito").length;
  const livre = minutosLivres(atividades);
  const progresso = atividades.length ? Math.round((concluidas / atividades.length) * 100) : 0;
  const rec = checkin?.recomendacoes;
  const ehHoje = dia === hoje;

  return (
    <div className="pagina">
      <header className="topo">
        <div>
          <p className="sobretitulo">{dataLonga(parseISO(dia))}</p>
          <h1 className="titulo-serif">{ehHoje ? saudacao() : "Seu dia"}, {usuario?.nome?.split(" ")[0]}.</h1>
          <p className="sub">Abra espaço para o que importa, no seu ritmo.</p>
        </div>
        <button className="btn-verde" onClick={() => acoes.abrirNova()}>
          <Icon name="plus" size={16} /> Nova atividade
        </button>
      </header>

      {erroCarga && <p className="erro-claro" role="alert">{erroCarga}</p>}
      {acoes.erro && <p className="erro-claro" role="alert">{acoes.erro}</p>}

      <section className="stats">
        <article className="stat">
          <span className="stat-icone"><Icon name="calendar" /></span>
          <div><small>Atividades do dia</small><strong>{atividades.length}</strong><em>Seu dia, com mais clareza</em></div>
        </article>
        <article className="stat">
          <span className="stat-icone lilas"><Icon name="check" /></span>
          <div><small>Concluídas</small><strong>{concluidas} de {atividades.length}</strong><em>Cada pequeno passo conta</em></div>
        </article>
        <article className="stat">
          <span className="stat-icone pessego"><Icon name="clock" /></span>
          <div><small>Tempo livre (08h–22h)</small><strong>{fmtDuracao(livre)}</strong><em>Pausas também são prioridade</em></div>
        </article>
      </section>

      <div className="grade">
        <section className="cartao agenda">
          <div className="agenda-topo">
            <h2 className="logo-serif">{ehHoje ? "Sua agenda de hoje" : "Agenda do dia"}</h2>
            <div className="agenda-mes">
              <span>{mesAno(parseISO(dia))}</span>
              <button onClick={() => setDia(toISO(addDays(parseISO(dia), -7)))} aria-label="Semana anterior"><Icon name="left" size={16} /></button>
              <button onClick={() => setDia(toISO(addDays(parseISO(dia), 7)))} aria-label="Próxima semana"><Icon name="right" size={16} /></button>
            </div>
          </div>

          <div className="semana" role="tablist" aria-label="Dias da semana">
            {semana.map((d, i) => {
              const iso = toISO(d);
              return (
                <button key={iso} role="tab" aria-selected={iso === dia} className={`dia ${iso === dia ? "ativo" : ""}`} onClick={() => setDia(iso)}>
                  <small>{DIAS_CURTOS[i]}</small>
                  <strong>{d.getDate()}</strong>
                </button>
              );
            })}
          </div>

          <div className="filtros">
            <button className={`chip ${filtro === "todas" ? "ativo" : ""}`} onClick={() => setFiltro("todas")}>Todas</button>
            {categorias.map((c) => (
              <button key={c.id} className={`chip cat-${c.chave} ${filtro === c.chave ? "ativo" : ""}`} onClick={() => setFiltro(c.chave)}>{c.nome}</button>
            ))}
            <span className="filtros-total">{visiveis.length} atividade{visiveis.length === 1 ? "" : "s"}</span>
          </div>

          {carregando ? (
            <p className="vazio">Carregando…</p>
          ) : visiveis.length === 0 ? (
            <p className="vazio">Nenhuma atividade por aqui. Que tal planejar o próximo passo?</p>
          ) : (
            <ul className="lista">
              {visiveis.map((a) => (
                <AtividadeRow key={a.id} a={a} onToggle={acoes.alternar} onEdit={acoes.abrirEdicao} onDelete={acoes.excluir} />
              ))}
            </ul>
          )}

          <div className="agenda-rodape">
            <button onClick={() => acoes.abrirNova()}><Icon name="plus" size={14} /> Adicionar atividade</button>
            <span>Seu tempo, suas escolhas.</span>
          </div>
        </section>

        <aside className="coluna">
          <section className="cartao card-energia">
            <p className="sobretitulo"><Icon name="spark" size={14} /> UM MOMENTO PARA VOCÊ</p>
            {checkin ? (
              <>
                <h3 className="logo-serif">Energia {checkin.nivel === "media" ? "média" : checkin.nivel}</h3>
                <p className="sub">{rec.mensagem}</p>
                <ul className="mini">
                  <li><strong>{rec.max_tarefas}</strong> tarefas sugeridas hoje</li>
                  {rec.horarios_estudo[0] && (
                    <li>Estudo: <strong>{rec.horarios_estudo[0].inicio}–{rec.horarios_estudo[0].fim}</strong></li>
                  )}
                </ul>
                <Link to="/energia" className="link-seta">Ver detalhes <Icon name="arrow" size={16} /></Link>
              </>
            ) : (
              <>
                <h3 className="logo-serif">Como você está hoje?</h3>
                <p className="sub">Observe sua disposição antes de planejar o próximo passo.</p>
                <Link to="/energia" className="link-seta">Responder check-in <Icon name="arrow" size={16} /></Link>
              </>
            )}
          </section>

          <section className="cartao">
            <h3 className="logo-serif">Pequenos respiros</h3>
            <ul className="respiros">
              <li>
                <Icon name="coffee" />
                <div>
                  <strong>Uma pausa faz diferença</strong>
                  <small>
                    {rec
                      ? `A cada ${rec.foco_minutos} min de foco, descanse ${rec.pausa_minutos} min para respirar e se alongar.`
                      : "Entre os blocos, reserve 10 minutos para respirar e se alongar."}
                  </small>
                </div>
              </li>
              <li>
                <Icon name="book" />
                <div>
                  <strong>Estude no seu melhor horário</strong>
                  <small>
                    {rec?.horarios_estudo.length
                      ? `Sugestões: ${rec.horarios_estudo.map((h) => `${h.inicio}–${h.fim}`).join(", ")}.`
                      : "Faça o check-in para receber sugestões."}
                  </small>
                </div>
              </li>
            </ul>
          </section>

          <section className="cartao card-progresso">
            <h3 className="logo-serif">O progresso também é leve.</h3>
            <small>{concluidas} de {atividades.length} atividades concluídas</small>
            <div className="barra" role="progressbar" aria-valuenow={progresso} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${progresso}%` }} />
            </div>
            <em>Um dia de cada vez. Você está no caminho.</em>
          </section>
        </aside>
      </div>

      {acoes.modal && (
        <ActivityModal
          inicial={acoes.modal.inicial}
          categorias={categorias}
          dataPadrao={dia}
          onClose={acoes.fechar}
          onSave={acoes.salvar}
        />
      )}
    </div>
  );
}

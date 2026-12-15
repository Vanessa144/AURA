import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { api } from "../api.js";
import { toISO } from "../utils.js";

const NIVEIS = {
  baixa: { titulo: "Energia baixa", classe: "baixa" },
  media: { titulo: "Energia média", classe: "media" },
  alta: { titulo: "Energia alta", classe: "alta" },
};
const PERIODOS = { manha: "manhã", tarde: "tarde", noite: "noite" };

function Resultado({ checkin, onRefazer }) {
  const rec = checkin.recomendacoes;
  const nivel = NIVEIS[checkin.nivel];
  return (
    <div className="energia-resultado">
      <section className={`cartao nivel nivel-${nivel.classe}`}>
        <p className="sobretitulo"><Icon name="spark" size={14} /> SEU CHECK-IN DE HOJE</p>
        <h2 className="titulo-serif">{nivel.titulo}</h2>
        <div className="barra grande" role="progressbar" aria-valuenow={checkin.pontuacao} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${checkin.pontuacao}%` }} />
        </div>
        <small>Pontuação {checkin.pontuacao}/100</small>
        <p className="sub">{rec.mensagem}</p>
      </section>

      <div className="energia-cards">
        <section className="cartao">
          <h3 className="logo-serif">Quantas tarefas fazer</h3>
          <p className="numero-grande">{rec.max_tarefas}</p>
          <p className="sub">
            tarefas é um bom limite para hoje. Você tem <strong>{rec.tarefas_pendentes}</strong> pendente{rec.tarefas_pendentes === 1 ? "" : "s"}
            {rec.tarefas_acima_do_ideal > 0
              ? `: considere remarcar ${rec.tarefas_acima_do_ideal} para outro dia.`
              : ", dentro do ideal."}
          </p>
        </section>

        <section className="cartao">
          <h3 className="logo-serif">Melhores horários de estudo</h3>
          {rec.horarios_estudo.length ? (
            <ul className="horarios">
              {rec.horarios_estudo.map((h) => (
                <li key={h.inicio}><Icon name="clock" size={16} /> <strong>{h.inicio} – {h.fim}</strong> <small>({PERIODOS[h.periodo]})</small></li>
              ))}
            </ul>
          ) : (
            <p className="sub">Não encontrei horários livres hoje. Que tal estudar em outro dia?</p>
          )}
          <p className="sub">Meta de estudo sugerida: {Math.round(rec.minutos_estudo_sugeridos / 60 * 10) / 10} h no dia.</p>
        </section>

        <section className="cartao">
          <h3 className="logo-serif">Pausas</h3>
          <p className="sub">
            Foque por <strong>{rec.foco_minutos} min</strong> e descanse <strong>{rec.pausa_minutos} min</strong>.
            Levante, beba água e respire fundo.
          </p>
        </section>
      </div>

      <div className="energia-acoes">
        <Link to="/" className="btn-verde">Voltar para Meu dia</Link>
        <button className="btn-ghost" onClick={onRefazer}>Refazer check-in</button>
      </div>
    </div>
  );
}

export default function Energia() {
  const [perguntas, setPerguntas] = useState([]);
  const [respostas, setRespostas] = useState({});
  const [checkin, setCheckin] = useState(null);
  const [refazendo, setRefazendo] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const hoje = toISO(new Date());

  useEffect(() => {
    Promise.all([api.get("/energia/perguntas"), api.get(`/energia/checkin?data=${hoje}`)])
      .then(([p, c]) => {
        setPerguntas(p);
        setCheckin(c);
      })
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [hoje]);

  const completo = perguntas.length > 0 && perguntas.every((p) => respostas[p.id] !== undefined && respostas[p.id] !== "");

  async function enviar(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const resp = await api.post("/energia/checkin", { ...respostas, horas_sono: Number(respostas.horas_sono), data: hoje });
      setCheckin(resp);
      setRefazendo(false);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  function refazer() {
    setRespostas({});
    setRefazendo(true);
  }

  if (carregando) return <div className="pagina"><p className="vazio">Carregando…</p></div>;

  return (
    <div className="pagina estreita">
      <header className="topo">
        <div>
          <p className="sobretitulo">NÍVEL DE ENERGIA</p>
          <h1 className="titulo-serif">Como você está hoje?</h1>
          <p className="sub">Responda {perguntas.length} perguntas rápidas e receba sugestões de horários, quantidade de tarefas e pausas.</p>
        </div>
      </header>

      {erro && <p className="erro-claro" role="alert">{erro}</p>}

      {checkin && !refazendo ? (
        <Resultado checkin={checkin} onRefazer={refazer} />
      ) : (
        <form className="cartao questionario" onSubmit={enviar}>
          {perguntas.map((p, i) => (
            <fieldset key={p.id}>
              <legend><span>{i + 1}</span> {p.texto}</legend>

              {p.tipo === "numero" && (
                <div className="num-resposta">
                  <input
                    type="number"
                    min={p.min}
                    max={p.max}
                    step={p.passo}
                    inputMode="decimal"
                    value={respostas[p.id] ?? ""}
                    onChange={(e) => setRespostas((r) => ({ ...r, [p.id]: e.target.value }))}
                    aria-label={p.texto}
                    required
                  />
                  <span>{p.unidade}</span>
                </div>
              )}

              {p.tipo === "escala" && (
                <div className="escala">
                  {p.rotulos.map((rot, k) => (
                    <button
                      type="button"
                      key={rot}
                      className={respostas[p.id] === k + 1 ? "ativo" : ""}
                      aria-pressed={respostas[p.id] === k + 1}
                      onClick={() => setRespostas((r) => ({ ...r, [p.id]: k + 1 }))}
                    >
                      {rot}
                    </button>
                  ))}
                </div>
              )}

              {p.tipo === "opcoes" && (
                <div className="escala tres">
                  {p.opcoes.map((o) => (
                    <button
                      type="button"
                      key={o.valor}
                      className={respostas[p.id] === o.valor ? "ativo" : ""}
                      aria-pressed={respostas[p.id] === o.valor}
                      onClick={() => setRespostas((r) => ({ ...r, [p.id]: o.valor }))}
                    >
                      {o.rotulo}
                    </button>
                  ))}
                </div>
              )}
            </fieldset>
          ))}

          <div className="energia-acoes">
            {checkin && <button type="button" className="btn-ghost" onClick={() => setRefazendo(false)}>Cancelar</button>}
            <button className="btn-verde" type="submit" disabled={!completo || enviando}>
              {enviando ? "Calculando…" : "Ver minhas sugestões"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

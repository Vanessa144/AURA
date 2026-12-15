import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { hhmm } from "../utils.js";
import Icon from "./Icon.jsx";

const CHAVE_NOTIFICADAS = "aura-tarefas-notificadas";

function fimDaTarefa(atividade) {
  if (!atividade.data || !atividade.hora_fim) return null;
  const [ano, mes, dia] = atividade.data.split("-").map(Number);
  const [hora, minuto, segundo = 0] = atividade.hora_fim.split(":").map(Number);
  return new Date(ano, mes - 1, dia, hora, minuto, segundo);
}

export default function Notifications() {
  const [aberto, setAberto] = useState(false);
  const [proximas, setProximas] = useState([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const [permissao, setPermissao] = useState(
    "Notification" in window ? Notification.permission : "unsupported",
  );
  const notificadasRef = useRef(new Set(JSON.parse(localStorage.getItem(CHAVE_NOTIFICADAS) || "[]")));

  useEffect(() => {
    const verificar = async () => {
      try {
        const atividades = await api.get("/atividades");
        const agora = new Date();
        const novas = [];

        for (const atividade of atividades) {
          if (atividade.status === "feito") continue;
          const fim = fimDaTarefa(atividade);
          if (!fim) continue;

          const minutosRestantes = Math.ceil((fim.getTime() - agora.getTime()) / 60000);
          if (minutosRestantes <= 0 || minutosRestantes > 15) continue;

          novas.push({ ...atividade, minutosRestantes, fim });
          const chave = `${atividade.id}-${atividade.data}-${atividade.hora_fim}`;
          if (notificadasRef.current.has(chave)) continue;

          notificadasRef.current.add(chave);
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("AURA • Tarefa perto do fim", {
              body: `${atividade.titulo} termina em ${minutosRestantes} min.`,
              icon: "/favicon.ico",
            });
          }
        }

        localStorage.setItem(CHAVE_NOTIFICADAS, JSON.stringify([...notificadasRef.current]));
        setProximas(novas.sort((a, b) => a.fim - b.fim));
      } catch {
        setProximas([]);
      }
    };

    verificar();
    const intervalo = setInterval(verificar, 30000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    setNaoLidas((quantidade) => {
      const naoLidasAtuais = proximas.length;
      return aberto ? 0 : Math.max(quantidade, naoLidasAtuais);
    });
  }, [proximas, aberto]);

  async function solicitarPermissao() {
    if (!("Notification" in window)) return;
    const resultado = await Notification.requestPermission();
    setPermissao(resultado);
  }

  function alternarPainel() {
    setAberto((valor) => !valor);
    if (!aberto) setNaoLidas(0);
  }

  return (
    <div className="notificacoes">
      <button
        className="notificacoes-sino"
        type="button"
        onClick={alternarPainel}
        aria-label="Abrir notificações"
        aria-expanded={aberto}
      >
        <Icon name="bell" size={20} />
        {naoLidas > 0 && <span className="notificacoes-contador">{naoLidas}</span>}
      </button>

      {aberto && (
        <div className="notificacoes-painel" role="dialog" aria-label="Notificações">
          <div className="notificacoes-cabecalho">
            <strong>Notificações</strong>
            {permissao === "default" && (
              <button type="button" onClick={solicitarPermissao}>Ativar avisos</button>
            )}
          </div>

          {permissao === "denied" && (
            <p className="notificacoes-aviso">Permita as notificações nas configurações do navegador.</p>
          )}

          {proximas.length === 0 ? (
            <p className="notificacoes-vazio">Nenhuma tarefa perto do horário de término.</p>
          ) : (
            <div className="notificacoes-lista">
              {proximas.map((atividade) => (
                <div className="notificacao-item" key={atividade.id}>
                  <span className="notificacao-relogio"><Icon name="clock" size={18} /></span>
                  <div>
                    <strong>{atividade.titulo}</strong>
                    <small>
                      Termina às {hhmm(atividade.hora_fim)}
                      {" · "}
                      {atividade.minutosRestantes === 1
                        ? "menos de 1 minuto"
                        : `${atividade.minutosRestantes} minutos`}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import Icon from "./Icon.jsx";
import { hhmm } from "../utils.js";

export default function AtividadeRow({ a, onToggle, onEdit, onDelete, mostrarData }) {
  const feito = a.status === "feito";
  return (
    <li className={`atv ${feito ? "feito" : ""} ${a.status === "fazendo" ? "fazendo" : ""}`}>
      <div className="atv-hora">
        {a.hora_inicio ? (
          <>
            <strong>{hhmm(a.hora_inicio)}</strong>
            <small>{hhmm(a.hora_fim)}</small>
          </>
        ) : (
          <small>{mostrarData ?? "—"}</small>
        )}
      </div>

      <button
        className={`check ${feito ? "marcado" : ""}`}
        onClick={() => onToggle(a)}
        aria-label={feito ? "Desmarcar como concluída" : "Marcar como concluída"}
        aria-pressed={feito}
      >
        {feito && <Icon name="check" size={14} strokeWidth={2.6} />}
      </button>

      <div className="atv-corpo">
        <span className="atv-titulo">{a.titulo}</span>
        <small className={`atv-cat cat-txt-${a.categoria.chave}`}>{a.categoria.nome}</small>
      </div>

      {a.status === "fazendo" && <span className="chip-status">Em andamento</span>}

      <div className="atv-acoes">
        <button onClick={() => onEdit(a)} aria-label={`Editar ${a.titulo}`}><Icon name="pencil" size={16} /></button>
        <button onClick={() => onDelete(a)} aria-label={`Excluir ${a.titulo}`}><Icon name="trash" size={16} /></button>
      </div>
    </li>
  );
}

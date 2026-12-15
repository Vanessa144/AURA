import { useState } from "react";
import { hhmm } from "../utils.js";
import { STATUS_ROTULOS } from "../utils.js";

export default function ActivityModal({ inicial, categorias, dataPadrao, categoriaPadrao, onClose, onSave }) {
  const editando = Boolean(inicial?.id);
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [categoriaId, setCategoriaId] = useState(inicial?.categoria?.id ?? categoriaPadrao ?? categorias[0]?.id ?? "");
  const [data, setData] = useState(inicial?.data ?? dataPadrao);
  const [inicio, setInicio] = useState(hhmm(inicial?.hora_inicio));
  const [fim, setFim] = useState(hhmm(inicial?.hora_fim));
  const [status, setStatus] = useState(inicial?.status ?? "a_fazer");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro("");
    if ((inicio && !fim) || (!inicio && fim)) return setErro("Informe o horário de início e o de término (ou nenhum dos dois).");
    if (inicio && fim && fim <= inicio) return setErro("O horário de término deve ser depois do início.");
    setSalvando(true);
    try {
      await onSave({
        titulo: titulo.trim(),
        descricao: descricao.trim() || null,
        categoria_id: Number(categoriaId),
        data,
        hora_inicio: inicio || null,
        hora_fim: fim || null,
        status,
      });
      onClose();
    } catch (err) {
      setErro(err.message);
      setSalvando(false);
    }
  }

  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={enviar} role="dialog" aria-modal="true" aria-label={editando ? "Editar atividade" : "Nova atividade"}>
        <h3 className="logo-serif">{editando ? "Editar atividade" : "Nova atividade"}</h3>

        <label>Título
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={150} required autoFocus />
        </label>

        <div className="linha-2">
          <label>Categoria
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} required>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </label>
          <label>Data
            <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
          </label>
        </div>

        <div className="linha-2">
          <label>Início
            <input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label>Término
            <input type="time" value={fim} onChange={(e) => setFim(e.target.value)} />
          </label>
        </div>

        <label>Situação
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATUS_ROTULOS).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </select>
        </label>

        <label>Descrição (opcional)
          <textarea rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={1000} />
        </label>

        {erro && <p className="erro-claro" role="alert">{erro}</p>}

        <div className="modal-acoes">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-verde" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </div>
  );
}

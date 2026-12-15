import { useState } from "react";
import { useAuth } from "../auth.jsx";

function iniciais(nome = "") {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

export default function Perfil() {
  const { usuario, atualizarPerfil } = useAuth();
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(usuario.nome);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const desde = usuario.criado_em
    ? new Date(usuario.criado_em).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })
    : "—";
  const acessos = [usuario.tem_google && "Google", usuario.tem_senha && "E-mail e senha"].filter(Boolean).join(" · ");

  async function salvar(e) {
    e.preventDefault();
    setErro("");
    setOk(false);
    setSalvando(true);
    try {
      await atualizarPerfil(nome);
      setEditando(false);
      setOk(true);
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  function cancelar() {
    setNome(usuario.nome);
    setErro("");
    setEditando(false);
  }

  return (
    <div className="pagina estreita">
      <header className="topo">
        <div>
          <p className="sobretitulo">MINHA CONTA</p>
          <h1 className="titulo-serif">Meu perfil</h1>
          <p className="sub">Veja e atualize os seus dados.</p>
        </div>
      </header>

      <section className="cartao perfil">
        <div className="perfil-topo">
          {usuario.avatar_url ? (
            <img className="avatar" src={usuario.avatar_url} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="avatar avatar-iniciais" aria-hidden="true">{iniciais(usuario.nome)}</span>
          )}
          <div>
            <h2 className="logo-serif">{usuario.nome}</h2>
            <small>{usuario.email}</small>
          </div>
        </div>

        {ok && !editando && <p className="ok-claro" role="status">Perfil atualizado.</p>}
        {erro && <p className="erro-claro" role="alert">{erro}</p>}

        {editando ? (
          <form className="perfil-form" onSubmit={salvar}>
            <label>
              Nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} minLength={2} maxLength={120} required autoFocus />
            </label>
            <label>
              E-mail
              <input value={usuario.email} disabled />
              <em>O e-mail não pode ser alterado.</em>
            </label>
            <div className="energia-acoes">
              <button type="button" className="btn-ghost" onClick={cancelar}>Cancelar</button>
              <button type="submit" className="btn-verde" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
            </div>
          </form>
        ) : (
          <>
            <dl className="perfil-dados">
              <div><dt>Nome</dt><dd>{usuario.nome}</dd></div>
              <div><dt>E-mail</dt><dd>{usuario.email}</dd></div>
              <div><dt>Forma de acesso</dt><dd>{acessos || "—"}</dd></div>
              <div><dt>Conta criada em</dt><dd>{desde}</dd></div>
            </dl>
            <div className="energia-acoes">
              <button className="btn-verde" onClick={() => { setOk(false); setEditando(true); }}>Editar perfil</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function conectarGoogleAgenda() {
  const client = window.google.accounts.oauth2.initTokenClient({
    client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
    scope: "https://www.googleapis.com/auth/calendar.events",
    callback: async (resp) => {
      if (resp.access_token) {
        await api.post("/agenda/conectar", { access_token: resp.access_token });
        alert("Google Agenda conectado! Seus lembretes serão enviados automaticamente.");
      }
    },
  });
  client.requestAccessToken();
}

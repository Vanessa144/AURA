import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Icon from "./Icon.jsx";
import Notifications from "./Notifications.jsx";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Layout() {
  const { usuario, sair } = useAuth();
  const [categorias, setCategorias] = useState([]);
  const [menuAberto, setMenuAberto] = useState(false);
  const local = useLocation();

  useEffect(() => {
    api.get("/categorias").then(setCategorias).catch(() => {});
  }, []);

  useEffect(() => setMenuAberto(false), [local.pathname]);

  const primeiroNome = usuario?.nome?.split(" ")[0] ?? "";

  return (
    <div className="shell">
      <button className="shell-menu-btn" onClick={() => setMenuAberto((v) => !v)} aria-label="Abrir menu">
        <Icon name={menuAberto ? "x" : "menu"} size={22} />
      </button>

      <aside className={`sidebar ${menuAberto ? "aberto" : ""}`}>
        <div className="sidebar-marca">
          <span className="logo-serif">AURA</span>
          <small>ORGANIZAÇÃO INTELIGENTE</small>
        </div>

        <nav className="sidebar-nav" aria-label="Principal">
          <p className="sidebar-secao">SEU ESPAÇO</p>
          <NavLink to="/" end className="nav-item"><Icon name="home" /> Meu dia</NavLink>
          <NavLink to="/tarefas" className="nav-item"><Icon name="board" /> Tarefas</NavLink>
          <NavLink to="/energia" className="nav-item"><Icon name="spark" /> Nível de energia</NavLink>

          <p className="sidebar-secao">CATEGORIAS</p>
          {categorias.map((c) => (
            <NavLink key={c.id} to={`/categorias/${c.chave}`} className="nav-item">
              <span className={`ponto cat-${c.chave}`} /> {c.nome}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-rodape">
          <div className="sidebar-dica">
            <Icon name="book" size={18} />
            <p className="logo-serif">Um passo de cada vez.</p>
            <small>Sua rotina não precisa ser perfeita, só ser sua.</small>
          </div>
          <div className="sidebar-usuario">
            <NavLink to="/perfil" className="sidebar-perfil" title="Ver perfil">
              <strong>Olá, {primeiroNome}</strong>
              <small>Meu perfil</small>
            </NavLink>
            <button onClick={sair} aria-label="Sair" title="Sair"><Icon name="logout" /></button>
          </div>
        </div>
      </aside>

      <main className="conteudo">
        <Notifications />
        <Outlet context={{ categorias }} />
      </main>
    </div>
  );
}

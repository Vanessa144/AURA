import { useState } from "react";
import { Link } from "react-router-dom";

function AuraLogoAnimada() {
  const [imgErro, setImgErro] = useState(false);

  return (
    <div className="aura-logo-anim-wrap" aria-hidden="true">
      <span className="aura-logo-onda" />
      <span className="aura-logo-onda onda-2" />
      <div className="aura-logo-badge">
        {!imgErro ? (
          <img
            src="/aura-logo.png"
            alt="Logo AURA"
            className="aura-logo-img"
            onError={() => setImgErro(true)}
          />
        ) : (
          <svg viewBox="0 0 100 100" className="aura-logo-svg">
            <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="3.2" />
            <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4" />
            <circle cx="50" cy="36" r="7.5" fill="none" stroke="currentColor" strokeWidth="3.2" />
            <path
              d="M50 17 C42 27, 42 41, 50 45 C58 41, 58 27, 50 17 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
            />
            <path
              d="M27 75 C28 57, 38 49, 50 49 C62 49, 72 57, 73 75"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

export default function AuthLayout({ variante = "login", titulo, subtitulo, children, rodape }) {
  const ehCadastro = variante === "cadastro";

  return (
    <div className="aura-auth-bg">
      <div className={`aura-split-shell variante-${variante}`}>
        {/* Lado Esquerdo: Painel Visual Verde-Claro com Logo Animada */}
        <aside className="aura-split-visual">
          <div className="aura-visual-glow aura-glow-1" />
          <div className="aura-visual-glow aura-glow-2" />

          <div className="aura-visual-topo">
            <span className="aura-pill-tag">AURA • ROTINA & ENERGIA</span>
          </div>

          <div className="aura-visual-centro">
            <AuraLogoAnimada />
            <h2 className="aura-visual-brand">AURA</h2>
            <p className="aura-visual-tagline">Organização Inteligente</p>
            <p className="aura-visual-texto">
              {ehCadastro
                ? "Crie seu espaço para planejar tarefas, estudos e pausas respeitando o seu ritmo diário."
                : "Bem-vinda de volta. Organize seu dia com leveza, clareza e equilíbrio de energia."}
            </p>
          </div>

          <div className="aura-visual-rodape">
            <span>{ehCadastro ? "Já possui uma conta?" : "Ainda não tem uma conta?"}</span>
            <Link to={ehCadastro ? "/login" : "/cadastro"} className="aura-visual-btn">
              {ehCadastro ? "Entrar agora" : "Criar conta gratuita"}
            </Link>
          </div>
        </aside>

        {/* Lado Direito: Formulário Limpo */}
        <main className="aura-split-form">
          <div className="aura-form-container">
            <div className="aura-form-topo">
              <div className="aura-mini-logo" aria-hidden="true">
                <svg viewBox="0 0 100 100">
                  <circle cx="50" cy="36" r="10" fill="none" stroke="currentColor" strokeWidth="6" />
                  <path d="M50 14 C39 27, 39 43, 50 48 C61 43, 61 27, 50 14 Z" fill="none" stroke="currentColor" strokeWidth="5" />
                  <path d="M24 80 C26 58, 37 50, 50 50 C63 50, 74 58, 76 80" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                </svg>
              </div>
              <h1 className="aura-form-title">{titulo}</h1>
              <p className="aura-form-sub">{subtitulo}</p>
            </div>

            {children}

            {rodape && <div className="aura-form-rodape">{rodape}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}
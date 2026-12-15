
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Sprout } from "lucide-react";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  // Realiza o login da usuária
  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const email = String(formData.get("email"))
      .trim()
      .toLowerCase();

    const senha = String(formData.get("password"));

    setLoading(true);
    setNotice("");

    try {
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email,
          senha: senha
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setNotice(
          typeof data.detail === "string"
            ? data.detail
            : "Não foi possível realizar o login."
        );
        return;
      }

      // Guarda o token durante a sessão do navegador
      sessionStorage.setItem("aura_access_token", data.access_token);

      setNotice("Login realizado com sucesso! Bem-vinda ao AURA.");

    } catch (error) {
      console.error("Erro no login:", error);

      setNotice(
        "Não foi possível conectar ao servidor. Verifique se o back-end está funcionando."
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">

      {/* Elementos decorativos */}
      <div className="botanical botanical-top" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className="botanical botanical-bottom" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <section className="auth-panel">

        {/* Identidade visual */}
        <header className="brand">
          <Sprout
            className="brand-symbol"
            size={54}
            strokeWidth={1}
          />

          <h1>AURA</h1>
          <p>ORGANIZAÇÃO INTELIGENTE</p>
        </header>

        {/* Apresentação */}
        <div className="auth-heading">
          <h2>Bem-vinda de volta</h2>

          <p>
            O seu espaço para planejar,
            <br />
            organizar e evoluir
          </p>
        </div>

        {/* Login com Google */}
        <button
          className="google-button"
          type="button"
          onClick={() =>
            setNotice(
              "A autenticação Google será conectada na próxima etapa."
            )
          }
        >
          <span className="google-g">G</span>
          Entrar com Google
        </button>

        {/* Separador */}
        <div className="separator">
          <span>ou</span>
        </div>

        {/* Formulário de login */}
        <form onSubmit={handleSubmit}>

          <div className="field-group">
            <label htmlFor="email">
              E-mail
            </label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="exemplo@email.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field-group">

            <div className="label-row">
              <label htmlFor="password">
                Senha
              </label>

              <button
                type="button"
                className="text-link"
                onClick={() =>
                  setNotice(
                    "A recuperação de senha será implementada posteriormente."
                  )
                }
              >
                Esqueceu?
              </button>
            </div>

            <div className="password-wrapper">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="eye-button"
                aria-label={
                  showPassword ? "Ocultar senha" : "Mostrar senha"
                }
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword
                  ? <EyeOff size={21} />
                  : <Eye size={21} />
                }
              </button>
            </div>

          </div>

          {/* Botão de login */}
          <button
            className="primary-button"
            type="submit"
            disabled={loading}
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>

        </form>

        {/* Mensagens */}
        {notice && (
          <p
            className="form-notice"
            role="status"
            aria-live="polite"
          >
            {notice}
          </p>
        )}

        {/* Link para cadastro */}
        <p className="auth-footer">
          Não tem conta?{" "}
          <Link to="/register">
            Cadastre-se
          </Link>
        </p>

      </section>
    </main>
  );
}

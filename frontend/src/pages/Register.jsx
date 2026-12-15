
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Sprout } from "lucide-react";

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  // Realiza o cadastro da usuária
  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const nome = String(formData.get("fullName")).trim();
    const email = String(formData.get("email")).trim().toLowerCase();
    const senha = String(formData.get("password"));
    const confirmation = String(formData.get("confirmPassword"));

    // Verifica se as senhas coincidem
    if (senha !== confirmation) {
      setNotice("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    setNotice("");

    try {
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

      const response = await fetch(`${apiUrl}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          nome_completo: nome,
          email: email,
          senha: senha
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setNotice(
          typeof data.detail === "string"
            ? data.detail
            : "Não foi possível realizar o cadastro. Verifique os dados."
        );
        return;
      }

      setNotice(
        "Conta criada com sucesso! Agora você já pode fazer login."
      );

      form.reset();

      setShowPassword(false);
      setShowConfirmation(false);

    } catch (error) {
      console.error("Erro no cadastro:", error);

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

      {/* Área principal do cadastro */}
      <section className="auth-panel register-panel">

        {/* Identidade visual AURA */}
        <header className="brand">
          <Sprout
            className="brand-symbol"
            size={54}
            strokeWidth={1}
          />

          <h1>AURA</h1>

          <p>ORGANIZAÇÃO INTELIGENTE</p>
        </header>

        {/* Título */}
        <div className="auth-heading">
          <h2>Criar sua conta</h2>

          <p>
            Organize sua rotina e seus estudos
            <br />
            em um só lugar
          </p>
        </div>

        {/* Cadastro com Google */}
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
          Cadastrar com Google
        </button>

        {/* Separador */}
        <div className="separator">
          <span>ou</span>
        </div>

        {/* Formulário de cadastro */}
        <form onSubmit={handleSubmit}>

          {/* Nome completo */}
          <div className="field-group">
            <label htmlFor="fullName">
              Nome completo
            </label>

            <input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="Nome completo"
              autoComplete="name"
              maxLength={150}
              required
            />
          </div>

          {/* E-mail */}
          <div className="field-group">
            <label htmlFor="email">
              E-mail
            </label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="seuemail@email.com"
              autoComplete="email"
              required
            />
          </div>

          {/* Senha */}
          <div className="field-group">
            <label htmlFor="password">
              Senha
            </label>

            <div className="password-wrapper">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Crie uma senha"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />

              <button
                type="button"
                className="eye-button"
                aria-label={
                  showPassword ? "Ocultar senha" : "Mostrar senha"
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword
                  ? <EyeOff size={21} />
                  : <Eye size={21} />
                }
              </button>
            </div>
          </div>

          {/* Confirmar senha */}
          <div className="field-group">
            <label htmlFor="confirmPassword">
              Confirmar senha
            </label>

            <div className="password-wrapper">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmation ? "text" : "password"}
                placeholder="Confirme sua senha"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />

              <button
                type="button"
                className="eye-button"
                aria-label={
                  showConfirmation
                    ? "Ocultar senha"
                    : "Mostrar senha"
                }
                onClick={() =>
                  setShowConfirmation(!showConfirmation)
                }
              >
                {showConfirmation
                  ? <EyeOff size={21} />
                  : <Eye size={21} />
                }
              </button>
            </div>
          </div>

          {/* Botão de cadastro */}
          <button
            className="primary-button"
            type="submit"
            disabled={loading}
          >
            {loading ? "Criando conta..." : "Criar conta"}
          </button>

        </form>

        {/* Mensagens de retorno */}
        {notice && (
          <p
            className="form-notice"
            role="status"
            aria-live="polite"
          >
            {notice}
          </p>
        )}

        {/* Link para login */}
        <p className="auth-footer">
          Já possui conta?{" "}
          <Link to="/login">
            Faça login
          </Link>
        </p>

      </section>
    </main>
  );
}

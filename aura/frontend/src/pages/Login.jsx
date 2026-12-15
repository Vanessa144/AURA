import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import GoogleButton from "../components/GoogleButton.jsx";
import SenhaInput from "../components/SenhaInput.jsx";
import { useAuth } from "../auth.jsx";

export default function Login() {
  const { login, loginGoogle } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await login(email, senha);
      navigate("/", { replace: true });
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function aoReceberGoogle(credential) {
    setErro("");
    try {
      await loginGoogle(credential);
      navigate("/", { replace: true });
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <AuthLayout
      variante="login"
      titulo="Entrar na sua conta"
      subtitulo="Use seu e-mail ou continue com o Google"
      rodape={<>Não tem uma conta? <Link to="/cadastro">Cadastre-se</Link></>}
    >
      <div className="aura-google-box">
        <GoogleButton texto="signin_with" onCredential={aoReceberGoogle} onError={setErro} />
      </div>

      <div className="aura-divider"><span>ou</span></div>

      <form className="aura-fields" onSubmit={enviar} noValidate={false}>
        <div className="aura-field-group">
          <label className="aura-label" htmlFor="email">E-mail</label>
          <input
            id="email"
            className="aura-input"
            type="email"
            placeholder="Digite seu e-mail"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="aura-field-group">
          <div className="aura-label-row">
            <label className="aura-label" htmlFor="senha">Senha</label>
            <Link to="/esqueci-senha" className="aura-forgot-link">
              Esqueci minha senha
            </Link>
          </div>
          <SenhaInput
            id="senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            placeholder="Digite sua senha"
          />
        </div>

        {erro && <p className="erro" role="alert">{erro}</p>}

        <button className="aura-btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </AuthLayout>
  );
}
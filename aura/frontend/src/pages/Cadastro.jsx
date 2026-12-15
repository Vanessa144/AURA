import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import GoogleButton from "../components/GoogleButton.jsx";
import SenhaInput from "../components/SenhaInput.jsx";
import { useAuth } from "../auth.jsx";

export default function Cadastro() {
  const { registrar, loginGoogle } = useAuth();
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro("");
    if (senha.length < 8) return setErro("A senha deve ter pelo menos 8 caracteres.");
    if (senha !== confirmar) return setErro("As senhas não coincidem.");
    setEnviando(true);
    try {
      await registrar(nome, email, senha);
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
      variante="cadastro"
      titulo="Criar uma conta"
      subtitulo="Comece a organizar sua rotina e energia"
      rodape={<>Já possui uma conta? <Link to="/login">Login</Link></>}
    >
      <div className="aura-google-box">
        <GoogleButton texto="signup_with" onCredential={aoReceberGoogle} onError={setErro} />
      </div>

      <div className="aura-divider"><span>ou</span></div>

      <form className="aura-fields" onSubmit={enviar}>
        <div className="aura-field-group">
          <label className="aura-label" htmlFor="email">E-mail</label>
          <input
            id="email"
            className="aura-input"
            type="email"
            placeholder="Digite seu endereço de e-mail"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="aura-field-group">
          <label className="aura-label" htmlFor="nome">Nome completo</label>
          <input
            id="nome"
            className="aura-input"
            placeholder="Digite seu nome completo"
            autoComplete="name"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            minLength={2}
          />
        </div>

        <div className="aura-field-group">
          <label className="aura-label" htmlFor="senha">Senha</label>
          <SenhaInput
            id="senha"
            placeholder="Crie sua senha (mín. 8 caracteres)"
            autoComplete="new-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>

        <div className="aura-field-group">
          <label className="aura-label" htmlFor="confirmar">Confirmar senha</label>
          <SenhaInput
            id="confirmar"
            placeholder="Repita sua senha"
            autoComplete="new-password"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
          />
        </div>

        {erro && <p className="erro" role="alert">{erro}</p>}

        <button className="aura-btn-primary" type="submit" disabled={enviando}>
          {enviando ? "Criando conta..." : "Criar conta"}
        </button>
      </form>
    </AuthLayout>
  );
}
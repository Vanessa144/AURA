import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import SenhaInput from "../components/SenhaInput.jsx";
import { useAuth } from "../auth.jsx";

export default function EsqueciSenha() {
  const { esqueciSenha, redefinirSenha } = useAuth();
  const navigate = useNavigate();

  const [etapa, setEtapa] = useState(1); // 1 = pedir código, 2 = nova senha
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [codigoGerado, setCodigoGerado] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function solicitarCodigo(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const resp = await esqueciSenha(email);
      setCodigoGerado(resp.codigo_debug || "");
      setEtapa(2);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function salvarNovaSenha(e) {
    e.preventDefault();
    setErro("");
    if (novaSenha.length < 8) return setErro("A nova senha deve ter pelo menos 8 caracteres.");
    if (novaSenha !== confirmar) return setErro("As senhas não coincidem.");
    setEnviando(true);
    try {
      await redefinirSenha(email, codigo, novaSenha);
      navigate("/", { replace: true });
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout
      variante="login"
      titulo="Recuperar senha"
      subtitulo={
        etapa === 1
          ? "Informe seu e-mail para gerar um código de recuperação"
          : "Digite o código de 6 dígitos e escolha sua nova senha"
      }
      rodape={<>Lembrou a senha? <Link to="/login">Voltar ao login</Link></>}
    >
      {etapa === 1 ? (
        <form className="aura-fields" onSubmit={solicitarCodigo}>
          <div className="aura-field-group">
            <label className="aura-label" htmlFor="email">E-mail cadastrado</label>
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

          {erro && <p className="erro" role="alert">{erro}</p>}

          <button className="aura-btn-primary" type="submit" disabled={enviando}>
            {enviando ? "Verificando..." : "Continuar"}
          </button>
        </form>
      ) : (
        <form className="aura-fields" onSubmit={salvarNovaSenha}>
          {codigoGerado && (
            <div className="aura-code-banner" role="status">
              Código de verificação: <strong>{codigoGerado}</strong>
            </div>
          )}

          <div className="aura-field-group">
            <label className="aura-label" htmlFor="codigo">Código de 6 dígitos</label>
            <input
              id="codigo"
              className="aura-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <div className="aura-field-group">
            <label className="aura-label" htmlFor="novaSenha">Nova senha</label>
            <SenhaInput
              id="novaSenha"
              placeholder="Mínimo de 8 caracteres"
              autoComplete="new-password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
            />
          </div>

          <div className="aura-field-group">
            <label className="aura-label" htmlFor="confirmar">Confirmar nova senha</label>
            <SenhaInput
              id="confirmar"
              placeholder="Repita a nova senha"
              autoComplete="new-password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
            />
          </div>

          {erro && <p className="erro" role="alert">{erro}</p>}

          <button className="aura-btn-primary" type="submit" disabled={enviando}>
            {enviando ? "Salvando..." : "Redefinir senha e entrar"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
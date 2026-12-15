import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { useAuth } from "./auth.jsx";
import Cadastro from "./pages/Cadastro.jsx";
import Categoria from "./pages/Categoria.jsx";
import Energia from "./pages/Energia.jsx";
import EsqueciSenha from "./pages/esqueciSenha.jsx";
import Login from "./pages/Login.jsx";
import MeuDia from "./pages/MeuDia.jsx";
import Perfil from "./pages/Perfil.jsx";
import Tarefas from "./pages/Tarefas.jsx";

function Privada({ children }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <div className="tela-carregando">AURA</div>;
  return usuario ? children : <Navigate to="/login" replace />;
}

function Publica({ children }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <div className="tela-carregando">AURA</div>;
  return usuario ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Publica><Login /></Publica>} />
      <Route path="/cadastro" element={<Publica><Cadastro /></Publica>} />
      <Route path="/esqueci-senha" element={<Publica><EsqueciSenha /></Publica>} />
      <Route element={<Privada><Layout /></Privada>}>
        <Route index element={<MeuDia />} />
        <Route path="tarefas" element={<Tarefas />} />
        <Route path="categorias/:chave" element={<Categoria />} />
        <Route path="energia" element={<Energia />} />
        <Route path="perfil" element={<Perfil />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
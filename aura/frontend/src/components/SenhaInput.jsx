import { useState } from "react";
import Icon from "./Icon.jsx";

export default function SenhaInput({ value, onChange, placeholder, autoComplete, id }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="campo-senha">
      <input
        id={id}
        className="campo"
        type={visivel ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
      />
      <button
        type="button"
        className="olho"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
      >
        <Icon name={visivel ? "eye" : "eyeOff"} size={20} />
      </button>
    </div>
  );
}

export const toISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dia}`;
};

export const parseISO = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const hhmm = (t) => (t ? t.slice(0, 5) : "");

export const DIAS_CURTOS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];

/** Os 7 dias (segunda a domingo) da semana que contém a data ISO informada. */
export function semanaDe(iso) {
  const d = parseISO(iso);
  const segunda = addDays(d, -((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(segunda, i));
}

export function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export const dataLonga = (d) =>
  d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();

export const mesAno = (d) => {
  const s = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const dataCurta = (iso) =>
  parseISO(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });

const minutos = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Minutos sem atividade com horário entre 08:00 e 22:00. */
export function minutosLivres(atividades, ini = 8 * 60, fim = 22 * 60) {
  const ocupados = atividades
    .filter((a) => a.hora_inicio && a.hora_fim)
    .map((a) => [Math.max(ini, minutos(a.hora_inicio)), Math.min(fim, minutos(a.hora_fim))])
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  let livre = fim - ini;
  let cursor = ini;
  for (const [a, b] of ocupados) {
    const de = Math.max(a, cursor);
    if (b > de) {
      livre -= b - de;
      cursor = b;
    }
  }
  return livre;
}

export const fmtDuracao = (min) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}`;

export const STATUS_ROTULOS = { a_fazer: "A fazer", fazendo: "Fazendo", feito: "Feito" };

// Cole aqui a chave "anon" ou "publishable" do Supabase (Project Settings > API Keys).
// NUNCA cole a chave "service_role" nem a "secret".
const SUPABASE_URL = "https://bfgrwxyqnepyuuzvszgq.supabase.co";
const SUPABASE_KEY = "COLE_A_CHAVE_AQUI";

const db = (window.supabase && !SUPABASE_KEY.startsWith("COLE"))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

const $ = (id) => document.getElementById(id);
const reais = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d) => d.split("-").reverse().join("/");

function el(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

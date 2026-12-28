const campos = ["abre", "fecha", "intervalo", "telefone", "pix_chave", "pix_titular", "pix_banco"];
["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].forEach((nome, i) => {
  const l = el("label"), c = el("input");
  c.type = "checkbox";
  c.value = i;
  l.append(c, " " + nome);
  $("dias").append(l);
});

const avisar = (t) => ($("msg").textContent = t);

async function abrir() {
  const { data: souBarbeiro, error } = await db.rpc("dg_sou_barbeiro");
  if (error || !souBarbeiro) {
    await db.auth.signOut();
    return avisar("Este usuário não tem acesso de barbeiro.");
  }
  $("login").classList.add("oculto");
  $("painel").classList.remove("oculto");
  avisar("");
  await Promise.all([agenda(), servicos(), config()]);
}

async function agenda() {
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const { data, error } = await db.from("dg_agendamentos").select("*, dg_servicos(nome)")
    .gte("data", hoje).neq("status", "cancelado").order("data").order("hora");
  if (error) return avisar(error.message);
  $("agenda").replaceChildren(...data.map((a) => {
    const d = el("div", "", "item");
    const zap = el("a", a.telefone);
    zap.href = "https://wa.me/55" + a.telefone;
    zap.target = "_blank";
    const cancelar = el("button", "Cancelar", "sec");
    cancelar.onclick = async () => {
      if (!confirm(`Cancelar o horário de ${a.nome}?`)) return;
      const r = await db.from("dg_agendamentos").update({ status: "cancelado" }).eq("id", a.id);
      if (r.error) return avisar(r.error.message);
      agenda();
    };
    d.append(
      el("b", `${dataBR(a.data)} ${a.hora.slice(0, 5)} - ${a.nome}`),
      el("div", `${a.dg_servicos.nome} • ${reais(a.preco)} • ${a.pagamento === "pix" ? "Pix (conferir comprovante)" : "Na barbearia"}`),
      zap, cancelar);
    return d;
  }));
  if (!data.length) $("agenda").append(el("p", "Nenhum agendamento."));
}

function linha(s) {
  const d = el("div", "", "linha"), nome = el("input"), preco = el("input"), ativo = el("input"), salvar = el("button", "OK");
  nome.value = s.nome;
  nome.placeholder = "Nome do corte";
  preco.type = "number";
  preco.min = 0;
  preco.step = "0.01";
  preco.value = s.preco;
  ativo.type = "checkbox";
  ativo.checked = s.ativo;
  ativo.title = "Aparece para o cliente";
  ativo.style.width = "auto";
  salvar.style.cssText = "width:auto;margin:0";
  salvar.onclick = async () => {
    const reg = { nome: nome.value.trim(), preco: preco.value, ativo: ativo.checked };
    const r = s.id
      ? await db.from("dg_servicos").update(reg).eq("id", s.id)
      : await db.from("dg_servicos").insert(reg);
    avisar(r.error ? r.error.message : "Salvo ✅");
    if (!r.error) servicos();
  };
  d.append(nome, preco, ativo, salvar);
  return d;
}

async function servicos() {
  const { data, error } = await db.from("dg_servicos").select("*").order("id");
  if (error) return avisar(error.message);
  $("servicos").replaceChildren(...data.map(linha));
}

async function config() {
  const { data, error } = await db.from("dg_config").select("*").single();
  if (error) return avisar(error.message);
  campos.forEach((c) => ($(c).value = data[c]));
  document.querySelectorAll("#dias input").forEach((x) => (x.checked = data.dias.includes(+x.value)));
}

$("novo").onclick = () => $("servicos").append(linha({ nome: "", preco: 0, ativo: true }));
$("atualizar").onclick = agenda;

$("fCfg").onsubmit = async (e) => {
  e.preventDefault();
  const reg = Object.fromEntries(campos.map((c) => [c, $(c).value.trim()]));
  reg.telefone = reg.telefone.replace(/\D/g, "");
  reg.dias = [...document.querySelectorAll("#dias input:checked")].map((x) => +x.value);
  const r = await db.from("dg_config").update(reg).eq("id", 1);
  avisar(r.error ? r.error.message : "Salvo ✅");
};

$("fLogin").onsubmit = async (e) => {
  e.preventDefault();
  if (!db) return avisar("Falta a chave no config.js.");
  const { error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("senha").value });
  if (error) return avisar("E-mail ou senha incorretos.");
  abrir();
};

$("sair").onclick = async () => {
  await db.auth.signOut();
  location.reload();
};

if (db) db.auth.getSession().then(({ data }) => data.session && abrir());

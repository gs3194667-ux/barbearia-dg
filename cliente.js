let cfg, servicos = [], hora = null, pedido = 0;

const hojeSP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

async function iniciar() {
  $("data").min = $("data").value = hojeSP();
  if (!db) {
    $("aviso").textContent = "Agendamento ainda não conectado (falta a chave no config.js).";
    $("lista").replaceChildren(el("li", "Em breve."));
    $("funciona").textContent = "Em breve.";
    $("enviar").disabled = true;
    return;
  }
  const [c, s] = await Promise.all([
    db.from("dg_config").select("*").single(),
    db.from("dg_servicos").select("*").eq("ativo", true).order("id"),
  ]);
  if (c.error || s.error) {
    $("aviso").textContent = "Não foi possível carregar. Tente de novo em instantes.";
    $("enviar").disabled = true;
    return;
  }
  cfg = c.data;
  servicos = s.data;
  $("servico").replaceChildren(...servicos.map((x) => new Option(`${x.nome} - ${reais(x.preco)}`, x.id)));
  mostrarInfo();
  await carregarHoras();
}

function mostrarInfo() {
  $("lista").replaceChildren(...servicos.map((x) => el("li", `${x.nome} - ${reais(x.preco)}`)));
  const nomes = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  $("funciona").textContent =
    `${cfg.dias.map((d) => nomes[d]).join(", ")}, das ${cfg.abre.slice(0, 5)} às ${cfg.fecha.slice(0, 5)}`;
  $("contatoZap").href = "https://wa.me/55" + cfg.telefone;
}

async function carregarHoras() {
  const atual = ++pedido;
  const data = $("data").value;
  hora = null;
  $("horas").replaceChildren();
  $("semHora").textContent = "";
  if (!db || !data) return;
  const { data: livres, error } = await db.rpc("dg_horarios_livres", { p_data: data });
  if (atual !== pedido) return;
  if (error || !livres.length) {
    $("semHora").textContent = error ? "Erro ao buscar horários." : "Sem horários neste dia.";
    return;
  }
  for (const h of livres) {
    const b = el("button", h.slice(0, 5));
    b.type = "button";
    b.onclick = () => {
      hora = h;
      [...$("horas").children].forEach((x) => x.classList.toggle("ativo", x === b));
    };
    $("horas").append(b);
  }
}

$("data").onchange = carregarHoras;

$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (!hora) return ($("msg").textContent = "Escolha um horário.");
  const s = servicos.find((x) => x.id == $("servico").value);
  const data = $("data").value, h = hora.slice(0, 5), pag = $("pag").value, nome = $("nome").value.trim();
  $("enviar").disabled = true;
  $("msg").textContent = "Reservando...";
  const { error } = await db.rpc("dg_agendar", {
    p_nome: nome, p_telefone: $("tel").value, p_servico: s.id,
    p_data: data, p_hora: hora, p_pagamento: pag,
  });
  $("enviar").disabled = false;
  if (error) {
    $("msg").textContent = error.message;
    return carregarHoras();
  }
  const texto = `Olá! Sou ${nome}. Agendei ${s.nome} (${reais(s.preco)}) em ${dataBR(data)} às ${h}. ` +
    (pag === "pix" ? "Vou pagar por Pix e envio o comprovante." : "Pago na barbearia.");
  $("resumo").textContent = `${s.nome}, ${dataBR(data)} às ${h}, ${reais(s.preco)}.`;
  $("zap").href = `https://wa.me/55${cfg.telefone}?text=${encodeURIComponent(texto)}`;
  if (pag === "pix" && cfg.pix_chave) {
    $("pix").classList.remove("oculto");
    $("chave").textContent = cfg.pix_chave;
    $("titular").textContent = `${cfg.pix_titular} • ${cfg.pix_banco}`;
    $("copiar").onclick = () => navigator.clipboard.writeText(cfg.pix_chave)
      .then(() => ($("copiar").textContent = "Copiada!"));
  }
  $("form").classList.add("oculto");
  $("ok").classList.remove("oculto");
};

iniciar();

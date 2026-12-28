-- Rode UMA vez em Supabase > SQL Editor.

create table dg_config (
  id int primary key default 1 check (id = 1),
  abre time not null default '09:00',
  fecha time not null default '19:00',
  intervalo int not null default 30 check (intervalo between 10 and 240),
  dias int[] not null default '{1,2,3,4,5,6}',  -- 0 = domingo
  telefone text not null default '11964681698',
  pix_chave text not null default '',
  pix_titular text not null default 'GS',
  pix_banco text not null default 'Inter'
);
insert into dg_config default values;

create table dg_servicos (
  id bigint generated always as identity primary key,
  nome text not null check (length(nome) between 1 and 60),
  preco numeric(8,2) not null check (preco >= 0),
  ativo boolean not null default true
);
-- Valores de exemplo: o barbeiro ajusta na área dele.
insert into dg_servicos (nome, preco) values ('Corte', 35), ('Barba', 25), ('Corte + Barba', 55);

create table dg_agendamentos (
  id bigint generated always as identity primary key,
  nome text not null,
  telefone text not null,
  servico_id bigint not null references dg_servicos,
  preco numeric(8,2) not null,
  data date not null,
  hora time not null,
  pagamento text not null check (pagamento in ('pix','barbearia')),
  status text not null default 'marcado' check (status in ('marcado','cancelado'))
);
create unique index dg_horario_unico on dg_agendamentos (data, hora) where status <> 'cancelado';

-- Só quem estiver nesta tabela é barbeiro.
create table dg_barbeiros (user_id uuid primary key references auth.users on delete cascade);

create function dg_sou_barbeiro() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from dg_barbeiros where user_id = auth.uid()) $$;

alter table dg_config enable row level security;
alter table dg_servicos enable row level security;
alter table dg_agendamentos enable row level security;
alter table dg_barbeiros enable row level security;

create policy ler on dg_config for select using (true);
create policy editar on dg_config for update using (dg_sou_barbeiro()) with check (dg_sou_barbeiro());
create policy ler on dg_servicos for select using (true);
create policy criar on dg_servicos for insert with check (dg_sou_barbeiro());
create policy editar on dg_servicos for update using (dg_sou_barbeiro()) with check (dg_sou_barbeiro());
create policy ler on dg_agendamentos for select using (dg_sou_barbeiro());
create policy editar on dg_agendamentos for update using (dg_sou_barbeiro()) with check (dg_sou_barbeiro());

create function dg_horarios_livres(p_data date) returns setof time
language sql stable security definer set search_path = public as
$$
  select g::time
  from dg_config c,
       generate_series(p_data + c.abre,
                       p_data + c.fecha - make_interval(mins => c.intervalo),
                       make_interval(mins => c.intervalo)) g
  where extract(dow from p_data)::int = any (c.dias)
    and g > (now() at time zone 'America/Sao_Paulo')
    and p_data <= (now() at time zone 'America/Sao_Paulo')::date + 60
    and not exists (select 1 from dg_agendamentos a
                    where a.data = p_data and a.hora = g::time and a.status <> 'cancelado')
  order by g
$$;

-- O cliente só agenda por esta função; o preço vem do banco.
create function dg_agendar(p_nome text, p_telefone text, p_servico bigint,
                           p_data date, p_hora time, p_pagamento text) returns void
language plpgsql security definer set search_path = public as
$$
declare v_preco numeric; v_tel text := regexp_replace(p_telefone, '\D', '', 'g');
begin
  if length(trim(p_nome)) not between 2 and 60 then raise exception 'Informe seu nome.'; end if;
  if length(v_tel) not between 10 and 11 then raise exception 'Informe o WhatsApp com DDD.'; end if;
  select preco into v_preco from dg_servicos where id = p_servico and ativo;
  if not found then raise exception 'Corte indisponível.'; end if;
  if not exists (select 1 from dg_horarios_livres(p_data) h where h = p_hora) then
    raise exception 'Esse horário não está mais livre.';
  end if;
  insert into dg_agendamentos (nome, telefone, servico_id, preco, data, hora, pagamento)
  values (trim(p_nome), v_tel, p_servico, v_preco, p_data, p_hora, p_pagamento);
exception when unique_violation then
  raise exception 'Esse horário acabou de ser reservado.';
end
$$;

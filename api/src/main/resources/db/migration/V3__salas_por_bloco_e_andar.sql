-- Salas organizadas por bloco e andar. O que já estava em "local" continua lá e passa a ser o bloco.
alter table sala add column andar varchar(40);

-- O mesmo nome pode existir em lugares diferentes: Sala 101 do Bloco A e Sala 101 do Bloco B.
-- Sala apagada fica fora da conta, para o nome dela poder voltar.
drop index sala_nome_unico;
create unique index sala_lugar_unico on sala (lower(nome), lower(coalesce(local, '')), lower(coalesce(andar, ''))) where ativa;

-- O dia combinado para resolver. Vazio enquanto a TI não decide, ou quando pode esperar.
alter table chamado add column prazo date;

-- Escolhas do admin que valem para todos. É sempre uma linha só.
create table ajustes (
    id          smallint primary key default 1 check (id = 1),
    -- Ligado, a TI trabalha em equipe e designa quem cuida de cada chamado.
    time_de_ti  boolean not null default false
);
insert into ajustes default values;

-- A foto fica no próprio banco, e só sai pela API para quem pode ver o chamado. A tabela nunca tinha sido usada.
alter table anexo drop column endereco;
alter table anexo add column conteudo bytea not null;

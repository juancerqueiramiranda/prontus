-- Uma escola se organiza por salas e uma empresa, por setores. O que já existe continua como sala.
alter table sala add column tipo varchar(8) not null default 'SALA' check (tipo in ('SALA', 'SETOR'));

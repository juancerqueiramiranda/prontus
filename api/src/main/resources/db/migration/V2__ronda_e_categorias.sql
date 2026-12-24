-- A volta pelas salas: quem passou, quando, e se estava tudo certo.
create table ronda (
    id          bigint generated always as identity primary key,
    sala_id     bigint not null references sala,
    tecnico_id  bigint not null references usuario,
    tudo_certo  boolean not null,
    feita_em    timestamptz not null default now()
);
create index ronda_sala on ronda (sala_id, id desc);

insert into categoria (nome) values
    ('Ar-condicionado'), ('Projetor'), ('Rede e internet'), ('Computador'), ('Impressora'),
    ('Som'), ('Iluminação'), ('Móveis'), ('Outro');

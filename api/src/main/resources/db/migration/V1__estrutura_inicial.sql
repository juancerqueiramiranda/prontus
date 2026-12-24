-- Estrutura inicial do Prontus: pessoas, salas, chamados e o histórico de cada um.

create table usuario (
    id          bigint generated always as identity primary key,
    nome        varchar(120) not null,
    login       varchar(60)  not null,
    senha_hash  varchar(255) not null,
    perfil      varchar(12)  not null check (perfil in ('SOLICITANTE', 'TECNICO', 'ADMIN')),
    ativo       boolean      not null default true,
    criado_em   timestamptz  not null default now()
);
create unique index usuario_login_unico on usuario (lower(login));

create table sala (
    id     bigint generated always as identity primary key,
    nome   varchar(80) not null,
    local  varchar(80),
    ativa  boolean not null default true
);
create unique index sala_nome_unico on sala (lower(nome));

create table categoria (
    id     bigint generated always as identity primary key,
    nome   varchar(60) not null,
    ativa  boolean not null default true
);
create unique index categoria_nome_unico on categoria (lower(nome));

-- O id é o número que aparece na ficha.
create table chamado (
    id              bigint generated always as identity primary key,
    sala_id         bigint not null references sala,
    categoria_id    bigint not null references categoria,
    solicitante_id  bigint not null references usuario,
    tecnico_id      bigint references usuario,
    descricao       varchar(2000) not null check (length(trim(descricao)) > 0),
    sala_utilizavel boolean not null,
    prioridade      varchar(8)  not null check (prioridade in ('URGENTE', 'NORMAL', 'BAIXA')),
    status          varchar(12) not null default 'ABERTO'
                    check (status in ('ABERTO', 'EM_ANDAMENTO', 'AGUARDANDO', 'PRONTO', 'ENCERRADO', 'CANCELADO')),
    aberto_em       timestamptz not null default now(),
    pronto_em       timestamptz,
    encerrado_em    timestamptz,
    -- Evita que dois técnicos assumam o mesmo chamado ao mesmo tempo.
    versao          integer not null default 0,
    -- Só chamado aberto ou cancelado pode ficar sem técnico.
    check (status in ('ABERTO', 'CANCELADO') or tecnico_id is not null),
    check (status <> 'PRONTO' or pronto_em is not null)
);
create index chamado_fila on chamado (status, prioridade, aberto_em);
create index chamado_historico_sala on chamado (sala_id, categoria_id, aberto_em);
create index chamado_solicitante on chamado (solicitante_id, aberto_em);

create table comentario (
    id          bigint generated always as identity primary key,
    chamado_id  bigint not null references chamado,
    autor_id    bigint not null references usuario,
    texto       varchar(2000) not null check (length(trim(texto)) > 0),
    interno     boolean not null default false,
    criado_em   timestamptz not null default now()
);
create index comentario_chamado on comentario (chamado_id, criado_em);

create table anexo (
    id          bigint generated always as identity primary key,
    chamado_id  bigint not null references chamado,
    endereco    varchar(500) not null,
    tipo        varchar(20) not null check (tipo in ('image/jpeg', 'image/png', 'image/webp')),
    tamanho     integer not null check (tamanho between 1 and 5242880),
    criado_em   timestamptz not null default now()
);
create index anexo_chamado on anexo (chamado_id);

create table evento (
    id           bigint generated always as identity primary key,
    chamado_id   bigint not null references chamado,
    -- Vazio quando foi o próprio sistema, como no fechamento automático.
    autor_id     bigint references usuario,
    campo        varchar(40) not null,
    valor_antigo varchar(200),
    valor_novo   varchar(200),
    criado_em    timestamptz not null default now()
);
create index evento_chamado on evento (chamado_id, criado_em);

-- O histórico não pode ser editado nem apagado, nem por engano no código.
create function evento_somente_leitura() returns trigger language plpgsql as $$
begin
    raise exception 'O histórico do chamado não pode ser alterado';
end $$;
create trigger evento_protegido before update or delete on evento
    for each row execute function evento_somente_leitura();

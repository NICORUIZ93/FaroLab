-- La historia: solo crece
create table eventos_pedido (
    pedido_id bigint      not null,
    version   integer     not null,
    tipo      varchar(40) not null,
    datos     jsonb       not null,
    ocurrido  timestamptz not null default now(),
    primary key (pedido_id, version)   -- dos escritores no pueden ocupar la misma versión
);

-- La base de datos rechaza cambiar o borrar el pasado
create function historia_inmutable() returns trigger language plpgsql as $$
begin
    raise exception 'eventos_pedido solo admite inserciones';
end $$;
create trigger sin_reescribir before update or delete or truncate on eventos_pedido
    for each statement execute function historia_inmutable();

-- Cola de trabajo del proyector
create table por_proyectar (
    pedido_id bigint  not null,
    version   integer not null,
    primary key (pedido_id, version)
);

-- Lado de lectura: se puede borrar y volver a construir
create table vista_pedidos (
    pedido_id           bigint       primary key,
    duenio              varchar(100) not null,
    estado              varchar(20)  not null,
    valor               integer      not null,
    veces_sin_conductor integer      not null,
    version             integer      not null
);
create index on vista_pedidos (duenio, estado);

-- Los pedidos que ya existían entran en la historia con una foto de hoy
alter table pedidos add column version integer not null default 0;
insert into eventos_pedido (pedido_id, version, tipo, datos)
select id, 1, 'Importado', jsonb_build_object('cliente', cliente, 'direccion', direccion, 'valor', valor,
       'duenio', duenio, 'estado', estado, 'conductorId', conductor_id)
from pedidos;
update pedidos set version = 1;
insert into por_proyectar select pedido_id, version from eventos_pedido;

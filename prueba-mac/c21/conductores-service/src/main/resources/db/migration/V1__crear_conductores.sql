create table conductores (
    id      bigint generated always as identity primary key,
    nombre  varchar(100) not null,
    placa   varchar(10)  not null unique
);

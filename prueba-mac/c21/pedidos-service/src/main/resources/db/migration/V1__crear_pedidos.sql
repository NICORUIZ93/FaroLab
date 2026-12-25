/* Esquema inicial propiedad exclusiva de pedidos-service (cero llaves foráneas externas) */
create table pedidos (
    id         bigint generated always as identity primary key,
    cliente    varchar(100) not null,
    direccion  varchar(200) not null,
    valor      integer      not null check (valor > 0),
    estado     varchar(20)  not null
);

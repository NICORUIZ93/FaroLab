-- Los pedidos creados antes de este capítulo quedan sin dueño: nadie los verá
alter table pedidos add column duenio varchar(100) not null default 'sin-duenio';

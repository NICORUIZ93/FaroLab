import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real documentada en sql/modulo-14.md.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SQLX14_STREAMING: LiveCodeConfig = {
  title: 'Replicación por streaming: solo el primario escribe',
  steps: [
    {
      caption: 'Error típico: intentar modificar datos en una réplica de solo lectura.',
      files: [f('replica-escritura.sql', "UPDATE pedidos SET estado = 'x';")],
      active: 'replica-escritura.sql',
      output: {
        cmd: "docker compose exec -T replica1 psql -U postgres -c \"UPDATE pedidos SET estado = 'x'\"",
        lines: ['ERROR:  cannot execute UPDATE in a read-only transaction'],
      },
    },
    {
      caption: 'Solución: escribe en el primario y verifica que ambas réplicas sigan el WAL.',
      files: [f('verificar-replicas.sql', "SELECT count(*) AS replicas, bool_and(state = 'streaming') AS al_dia", 'FROM pg_stat_replication;')],
      active: 'verificar-replicas.sql',
      output: {
        cmd: 'docker compose exec -T primario psql -U postgres -f verificar-replicas.sql',
        lines: [' replicas | al_dia ', '----------+--------', '        2 | t', '(1 row)'],
      },
    },
  ],
};

export const SQLX14_FAILOVER: LiveCodeConfig = {
  title: 'Failover: promover una réplica a primario',
  steps: [
    {
      caption: 'Antes de promover, la réplica está en recuperación (t) y no acepta escrituras.',
      files: [f('estado.sql', 'SELECT pg_is_in_recovery();')],
      active: 'estado.sql',
      output: {
        cmd: 'psql -c "SELECT pg_is_in_recovery();"',
        lines: [' pg_is_in_recovery', '-------------------', ' t'],
      },
    },
    {
      caption: 'Después de pg_ctl promote, deja de estar en recuperación (f) y acepta escrituras.',
      files: [f('promover.sh', 'pg_ctl promote -D /var/lib/postgresql/data', 'psql -c "SELECT pg_is_in_recovery();"')],
      active: 'promover.sh',
      output: {
        cmd: 'bash promover.sh',
        lines: [' pg_is_in_recovery', '-------------------', ' f'],
      },
    },
  ],
};

export const SQLX14_LECTURAS: LiveCodeConfig = {
  title: 'Repartir lecturas y ver la lectura atrasada',
  steps: [
    {
      caption: 'Con el WAL pausado en replica1, leer ahí devuelve un estado viejo (pendiente).',
      files: [f('pausa-wal.sh', 'docker compose exec -T replica1 psql -U postgres -qAtc "SELECT pg_wal_replay_pause()"', "docker compose exec -T primario psql -U postgres -qc \"UPDATE pedidos SET estado = 'pagado'\"")],
      active: 'pausa-wal.sh',
      output: {
        cmd: 'for s in primario replica1 replica2; do echo "$s: $(...)"; done',
        lines: ['primario: pagado', 'replica1: pendiente', 'replica2: pagado'],
      },
    },
    {
      caption: 'Solución: escrituras y lecturas críticas con read-write; reportes con prefer-standby.',
      files: [f('repartir.sh', "servidores='host=primario,replica1,replica2 user=postgres dbname=postgres'", '# Escritura -> target_session_attrs=read-write', '# Lecturas  -> target_session_attrs=prefer-standby load_balance_hosts=random')],
      active: 'repartir.sh',
      output: {
        cmd: 'docker compose exec -T primario bash /tmp/repartir.sh',
        lines: ['escribir: primario', 'leer: 60 conexiones a 2 réplicas y 0 al primario', 'reparto razonable entre las dos: sí'],
      },
    },
  ],
};

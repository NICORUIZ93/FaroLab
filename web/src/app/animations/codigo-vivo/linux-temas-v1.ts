import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real en Ubuntu 24.04 (salvo LVM/RAID, que requiere kernel Linux con dispositivos loop).

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV05_LVM_RAID: LiveCodeConfig = {
  title: 'Crecer sin reparticionar y tolerar un disco caído',
  steps: [
    {
      caption: 'Dos discos físicos se unen en un grupo y crean un volumen lógico.',
      files: [f('lvm_raid.sh', 'pvcreate /dev/loop0 /dev/loop1', 'vgcreate vg_aurora /dev/loop0 /dev/loop1', 'lvcreate -L 40M -n lv_datos vg_aurora')],
      active: 'lvm_raid.sh',
      output: { cmd: 'sudo bash lvm_raid.sh (requiere Linux con loop/dm)', lines: ['Logical volume "lv_datos" created.'] },
    },
    {
      caption: 'El volumen crece en caliente con espacio libre del grupo.',
      files: [f('lvm_raid.sh', 'lvextend -L +20M /dev/vg_aurora/lv_datos', 'mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/loop2 /dev/loop3')],
      active: 'lvm_raid.sh',
      output: { cmd: 'sudo lvextend / mdadm (requiere VM Linux)', lines: ['Size of logical volume vg_aurora/lv_datos changed to 60.00 MiB.'] },
    },
  ],
};

export const LXV05_COMPILAR: LiveCodeConfig = {
  title: 'Configurar, compilar e instalar en una carpeta propia',
  steps: [
    {
      caption: 'configure comprueba el compilador y fija el prefijo de instalación.',
      files: [f('configure', './configure --prefix="$PWD/local"')],
      active: 'configure',
      output: { cmd: './configure --prefix="$PWD/local"', lines: ['Configurado con PREFIX=/tmp/aurora-sys/fuente/local'] },
    },
    {
      caption: 'make compila el binario y make install lo copia en local/bin.',
      files: [f('Makefile', 'aurora-cli: saludo.c', '\tgcc -O2 -Wall -o aurora-cli saludo.c')],
      active: 'Makefile',
      output: { cmd: 'make && make install && ./local/bin/aurora-cli', lines: ['gcc -O2 -Wall -o aurora-cli saludo.c', 'aurora-cli 1.0 listo'] },
    },
  ],
};

export const LXV06_DHCP: LiveCodeConfig = {
  title: 'Rango dinámico y reserva fija validados antes de arrancar',
  steps: [
    {
      caption: 'El archivo declara el rango y una IP fija por dirección MAC.',
      files: [f('dhcp-aurora.conf', 'dhcp-range=192.168.50.100,192.168.50.200,12h', 'dhcp-host=52:54:00:12:34:56,servidor-db,192.168.50.10')],
      active: 'dhcp-aurora.conf',
      output: { cmd: 'dnsmasq --test -C docs/dhcp-aurora.conf', lines: ['dnsmasq: syntax check OK.'] },
    },
    {
      caption: 'Una IP fuera de rango se detecta antes de reiniciar el servicio.',
      files: [f('dhcp-roto.conf', 'dhcp-range=192.168.50.100,192.168.50.999,12h')],
      active: 'dhcp-roto.conf',
      output: { cmd: 'dnsmasq --test -C docs/dhcp-roto.conf', lines: ['dnsmasq: bad dhcp-range at line 2 of docs/dhcp-roto.conf'] },
    },
  ],
};

export const LXV06_NTP: LiveCodeConfig = {
  title: 'Reloj sincronizado y configuración comprobada con chrony',
  steps: [
    {
      caption: 'chronyd -p valida y muestra las directivas que aplicará al arrancar.',
      files: [f('chrony-aurora.conf', 'pool pool.ntp.org iburst', 'makestep 1.0 3', 'driftfile /var/lib/chrony/chrony.drift')],
      active: 'chrony-aurora.conf',
      output: { cmd: 'chronyd -p -f docs/chrony-aurora.conf', lines: ['pool pool.ntp.org iburst', 'makestep 1.0 3', 'driftfile /var/lib/chrony/chrony.drift'] },
    },
  ],
};

export const LXV07_NFS_SAMBA: LiveCodeConfig = {
  title: 'Compartir carpetas entre Linux y equipos mixtos',
  steps: [
    {
      caption: 'testparm verifica smb.conf y muestra los recursos efectivos.',
      files: [f('smb-aurora.conf', '[compartida]', '   path = /srv/aurora', '   read only = no')],
      active: 'smb-aurora.conf',
      output: { cmd: 'testparm -s docs/smb-aurora.conf', lines: ['Loaded services file OK.', 'Server role: ROLE_STANDALONE', '[compartida]', 'path = /srv/aurora', 'read only = No'] },
    },
  ],
};

export const LXV08_GIT: LiveCodeConfig = {
  title: 'Rama aislada, fusión limpia y registro de cambios',
  steps: [
    {
      caption: 'Cada cambio se prueba en una rama aparte y luego se fusiona en main.',
      files: [f('16d_git_flujo.sh', 'git switch -c ajuste-puerto', 'echo "puerto=9090" > app.conf', 'git commit -am "cambiar puerto a 9090"')],
      active: '16d_git_flujo.sh',
      output: { cmd: 'git log --oneline', lines: ['dc6036d cambiar puerto a 9090', 'c54f48c config inicial'] },
    },
  ],
};

export const LXV10_LOGROTATE: LiveCodeConfig = {
  title: 'Rotar, comprimir y vaciar el archivo sin reiniciar la app',
  steps: [
    {
      caption: 'logrotate comprime el registro anterior y trunca el actual a cero bytes.',
      files: [f('logrotate-aurora.conf', 'size 1k', 'rotate 3', 'compress', 'copytruncate')],
      active: 'logrotate-aurora.conf',
      output: { cmd: 'logrotate -f -s /tmp/lr.state docs/logrotate-aurora.conf && ls -la logs-rotar', lines: ['0 aurora.log', '40 aurora.log.1.gz'] },
    },
  ],
};

export const LXV10_ANSIBLE: LiveCodeConfig = {
  title: 'Idempotencia: la segunda pasada no cambia nada',
  steps: [
    {
      caption: 'La primera ejecución crea la carpeta y escribe el archivo.',
      files: [f('site.yml', '- name: Preparar servicio Aurora', '  hosts: local', '  tasks:', '    - name: Crear carpeta de configuracion')],
      active: 'site.yml',
      output: { cmd: 'ansible-playbook -i inventory.ini site.yml', lines: ['changed: [localhost]', 'changed: [localhost]', 'localhost : ok=2 changed=2 failed=0'] },
    },
    {
      caption: 'La segunda ejecución comprueba que el estado ya coincide.',
      files: [f('site.yml', 'ansible-playbook -i inventory.ini site.yml')],
      active: 'site.yml',
      output: { cmd: 'ansible-playbook -i inventory.ini site.yml', lines: ['ok: [localhost]', 'ok: [localhost]', 'localhost : ok=2 changed=0 failed=0'] },
    },
  ],
};

export const LXV11_CLOUD_INIT: LiveCodeConfig = {
  title: 'Validar el esquema de user-data antes de lanzar la máquina',
  steps: [
    {
      caption: 'cloud-init schema verifica que #cloud-config no tenga errores de tipo.',
      files: [f('user-data.yaml', '#cloud-config', 'users:', '  - name: deploy', 'packages:', '  - curl')],
      active: 'user-data.yaml',
      output: { cmd: 'cloud-init schema --config-file docs/user-data.yaml', lines: ['Valid schema docs/user-data.yaml'] },
    },
  ],
};

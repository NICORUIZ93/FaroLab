import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 17 de Docker: por dentro. Probado el 15 dic 2026 con Docker Engine 29.10.1, containerd 2.4.2
// y runc 1.5.3 (motor con cgroup v1): salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK17_NAMESPACES: LiveCodeConfig = {
  title: 'Docker: namespaces, la vista aislada de un proceso',
  steps: [
    {
      caption: 'Namespace pid: dentro del contenedor solo existen su PID 1 y el ps.',
      files: [f('terminal.sh', 'docker run --rm --hostname aurora-caja alpine:3.25 sh -c \'ps; echo "hostname: $(hostname)"\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['PID   USER     TIME  COMMAND', '    1 root      0:00 sh -c ps; echo "hostname: $(hostname)"', '    7 root      0:00 ps', 'hostname: aurora-caja'] },
    },
    {
      caption: 'Números de namespace distintos: el contenedor y la máquina no comparten pid.',
      files: [f('terminal.sh', 'docker run --rm alpine:3.25 readlink /proc/self/ns/pid', 'docker run --rm --pid=host alpine:3.25 readlink /proc/self/ns/pid')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['pid:[4026532266]', 'pid:[4026531836]'] },
    },
    {
      caption: 'Red compartida como en un Pod: localhost es el Nginx. Sin compartirla, nadie escucha.',
      files: [f('terminal.sh', 'docker run -d --name aurora-web nginx:1.30-alpine', 'docker run --rm --network container:aurora-web alpine:3.25 wget -qO- localhost', 'docker run --rm alpine:3.25 wget -qO- -T 2 localhost')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['<title>Welcome to nginx!</title>', 'wget: can\'t connect to remote host (127.0.0.1): Connection refused'] },
    },
  ],
};

export const DK17_CGROUPS: LiveCodeConfig = {
  title: 'Docker: cgroups, los límites escritos en archivos',
  steps: [
    {
      caption: 'Cada opción de recursos de docker run es un número en un archivo de cgroups.',
      files: [f('cgroups.sh', 'if [ -f /sys/fs/cgroup/memory.max ]; then', '  echo "memoria: $(cat /sys/fs/cgroup/memory.max)"', '  echo "cpu: $(cat /sys/fs/cgroup/cpu.max)"', 'else', '  echo "memoria: $(cat /sys/fs/cgroup/memory/memory.limit_in_bytes)"', '  echo "cpu: $(cat /sys/fs/cgroup/cpu/cpu.cfs_quota_us) $(cat /sys/fs/cgroup/cpu/cpu.cfs_period_us)"', 'fi', 'echo "procesos: …pids.max"')],
      active: 'cgroups.sh',
      output: { cmd: 'docker run --rm --memory 256m --cpus 0.5 --pids-limit 20 -v "$PWD/cgroups.sh":/cgroups.sh:ro alpine:3.25 sh /cgroups.sh', lines: ['cgroup v1', 'memoria (bytes): 268435456', 'cpu (cuota periodo): 50000 100000', 'procesos: 20'] },
    },
    {
      caption: 'Error típico: una ráfaga de procesos. --pids-limit la frena en el núcleo.',
      files: [f('terminal.sh', 'docker run --rm --pids-limit 10 alpine:3.25 sh -c \'for i in $(seq 20); do sleep 30 & done\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh; echo "código de salida: $?"', lines: ["sh: line 0: can't fork: Resource temporarily unavailable", 'código de salida: 2'] },
    },
    {
      caption: 'Pasar del techo de memoria: el núcleo mata el proceso con 137.',
      files: [f('terminal.sh', "docker run --rm --memory 64m alpine:3.25 sh -c 'cat /dev/zero | head -c 200m | tail > /dev/null'", 'echo "rc=$?"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Killed', 'rc=137'] },
    },
  ],
};

export const DK17_OVERLAY: LiveCodeConfig = {
  title: 'Docker: overlayfs y copiar al escribir',
  steps: [
    {
      caption: 'La raíz del contenedor es un montaje overlay sobre las capas del snapshotter de containerd.',
      files: [f('terminal.sh', "docker run --rm alpine:3.25 sh -c \"grep ' / ' /proc/mounts\"")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['overlay / overlay rw,relatime,lowerdir=/var/lib/docker/containerd/daemon/io.containerd.snapshotter.v1.overlayfs/snapshot…'] },
    },
    {
      caption: 'Crear, modificar y borrar: docker diff muestra la capa de escritura.',
      files: [f('terminal.sh', 'docker run -d --name aurora-capas alpine:3.25 sh -c \'echo "pedido 1001" > /tmp/pedido.txt; echo "# Aurora" >> /etc/profile; rm /etc/motd; sleep 300\'', 'docker diff aurora-capas')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['C /tmp', 'A /tmp/pedido.txt', 'C /etc', 'C /etc/profile', 'D /etc/motd'] },
    },
    {
      caption: 'Error típico: creer que borrar en otra capa achica la imagen. El dd sigue pesando 21MB.',
      files: [f('Dockerfile', 'FROM alpine:3.25', 'RUN dd if=/dev/zero of=/grande bs=1M count=20', 'RUN rm /grande')],
      active: 'Dockerfile',
      output: { cmd: "docker history t/dd --format '{{.Size}}\\t{{.CreatedBy}}'", lines: ['4.1kB\tRUN /bin/sh -c rm /grande # buildkit', '21MB\tRUN /bin/sh -c dd if=/dev/zero of=/grande bs…'] },
    },
  ],
};

export const DK17_OCI: LiveCodeConfig = {
  title: 'Docker: OCI, containerd y runc',
  steps: [
    {
      caption: 'Los componentes que hay detrás de dockerd.',
      files: [f('terminal.sh', 'docker version --format \'{{range .Server.Components}}{{.Name}} {{.Version}}{{"\\n"}}{{end}}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Engine 29.10.1', 'containerd v2.4.2', 'runc 1.5.3', 'docker-init 0.19.0'] },
    },
    {
      caption: 'Una imagen OCI: índice de plataformas, manifiesto, config y capas.',
      files: [f('explorar_oci.py', 'indice = json.loads((raiz / "index.json").read_text())', 'lista = blob(indice["manifests"][0]["digest"])', 'amd64 = next(m for m in lista["manifests"] if m["platform"]["architecture"] == "amd64")', 'manifiesto = blob(amd64["digest"])', 'for capa in manifiesto["layers"]:', '    print("capa:", capa["mediaType"], …)')],
      active: 'explorar_oci.py',
      output: { cmd: 'python explorar_oci.py oci', lines: ['plataformas: linux/amd64, linux/arm/v6, linux/arm/v7, linux/arm64/v8, linux/386, linux/ppc64le, linux/riscv64, linux/s390x', 'config: application/vnd.oci.image.config.v1+json', 'capa: application/vnd.oci.image.layer.v1.tar+gzip 3.7 MB', "Cmd: ['/bin/sh']"] },
    },
    {
      caption: 'En marcha: un dockerd, un containerd y un shim por contenedor; runc ya terminó.',
      files: [f('terminal.sh', 'docker run -d --name aurora-uno alpine:3.25 sleep 300', 'docker run -d --name aurora-dos alpine:3.25 sleep 300', 'docker run --rm --pid=host alpine:3.25 sh -c \'ps -o comm | grep -E "^(dockerd|containerd|containerd-shim)$" | sort | uniq -c\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['      1 containerd', '      3 containerd-shim', '      1 dockerd'] },
    },
  ],
};

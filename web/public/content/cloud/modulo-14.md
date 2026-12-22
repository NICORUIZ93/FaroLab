# Módulo 14: Redes en la nube: VPC, subredes y grupos de seguridad

**Objetivo:** dejar de poner todo "en internet" y diseñar la red como en producción: una **VPC** con una **subred pública** (lo accesible desde fuera) y una **subred privada** (la base de datos, inalcanzable desde internet), y **grupos de seguridad** que permiten solo el tráfico necesario, recurso por recurso. Es la base sobre la que corren los contenedores del módulo siguiente.

**Vienes de:** [Módulo 13: Cognito: usuarios, inicio de sesión y tokens](/curso/cloud/13).

**Sigues con:** [Módulo 15: ECS y Fargate: contenedores en la nube](/curso/cloud/15).

> **Nota:** este módulo opera sobre AWS. En este entorno no hay credenciales ni red real; los comandos `aws` y sus salidas corresponden a una cuenta real y sirven de referencia para reproducirlos.

## Aprende construyendo

### Tema 1: VPC con subred pública y privada · Integración · 45 min

#### Explicación

Una **VPC** (Virtual Private Cloud) es tu red privada dentro de AWS, con un rango de direcciones propio (p. ej. `10.0.0.0/16`). Dentro divides en **subredes**. La diferencia clave es la **tabla de rutas**: una subred **pública** tiene ruta hacia un **Internet Gateway** (entra y sale tráfico de internet); una subred **privada** no tiene esa ruta de entrada, así que lo que vive ahí no es alcanzable desde fuera.

El error clásico es poner la base de datos en una subred pública: aunque tenga contraseña, queda expuesta a todo internet. El diseño correcto es poner lo que debe recibir tráfico (la API, el balanceador) en la **pública**, y la base de datos en la **privada**, accesible solo desde dentro de la VPC. Así, un atacante no puede siquiera intentar conectarse a la base desde fuera.

#### Ejemplos

```animacion
cl14-vpc-subredes
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| VPC `10.0.0.0/16` | Tu red privada aislada en AWS | Tus recursos compartirían red sin aislamiento |
| Subred pública + Internet Gateway | Da acceso de entrada/salida a lo que debe ser accesible | La API no recibiría tráfico de internet |
| Subred privada (sin ruta de entrada) | Protege la base: inalcanzable desde fuera | La base quedaría expuesta a internet |

**Comprobación de qué subred es pública:**

```bash
aws ec2 describe-subnets --query "Subnets[].{id:SubnetId,public:MapPublicIpOnLaunch}"
```

```salida
[
  { "id": "subnet-pub", "public": true  },
  { "id": "subnet-priv","public": false }
]
```

#### Comprueba que funciona

Lanza un recurso de prueba en la subred privada e intenta alcanzarlo desde tu equipo (fuera de la VPC): no responde. Lánzalo en la pública con IP pública: ahora sí. Esa diferencia —misma VPC, distinta tabla de rutas— es lo que separa lo expuesto de lo protegido.

### Tema 2: Grupos de seguridad: permitir solo lo necesario · Integración · 40 min

#### Explicación

Estar en una subred privada evita el acceso **desde internet**, pero no basta: dentro de la VPC puede haber muchos recursos y no todos deberían poder hablar con la base. El **grupo de seguridad** es un cortafuegos **por recurso** y con estado (stateful): define qué origen puede conectarse y a qué puerto, y la respuesta vuelve automáticamente.

La buena práctica es encadenar grupos: el grupo de la base (`sg-db`) solo permite el puerto `5432` **desde el grupo de la API** (`sg-api`), no desde un rango de IPs. Así, aunque aparezca otro recurso en la VPC, no puede tocar la base a menos que esté en `sg-api`. Es el **mínimo privilegio** aplicado a la red: cada recurso recibe exactamente las conexiones que necesita y ninguna más.

#### Ejemplos

```animacion
cl14-vpc-sg
```

**Regla de entrada de la base, acotada al grupo de la API:**

```bash
aws ec2 authorize-security-group-ingress \
  --group-id sg-db --protocol tcp --port 5432 --source-group sg-api
```

```salida
la API (sg-api) se conecta a la base: OK
otro recurso de la VPC intenta el 5432: rechazado
```

#### Comprueba que funciona

Pon un recurso de prueba que NO esté en `sg-api` dentro de la misma VPC e intenta conectarte al `5432` de la base: la conexión se rechaza. Agrégalo a `sg-api` y vuelve a probar: ahora entra. Eso demuestra que el grupo de seguridad filtra por **origen (grupo)**, no solo por subred.

## Autoevaluación del capítulo

```practica
id: cl14-subred-privada
pregunta: ¿Qué característica de la tabla de rutas hace que una subred sea PRIVADA (no alcanzable desde internet)?
texto: no tiene ruta al internet gateway
texto: sin ruta al internet gateway
texto: no tiene internet gateway
texto: sin ruta de entrada
paso: Una subred pública enruta hacia un Internet Gateway; una privada no.
paso: Sin esa ruta de entrada, lo que vive en la subred no es alcanzable desde internet. Esa es la diferencia.
```

```practica
id: cl14-sg-origen
pregunta: Para que SOLO la API pueda conectarse al puerto 5432 de la base, ¿el grupo de seguridad de la base debe permitir ese puerto desde un rango de IPs o desde el grupo de seguridad de la API?
texto: desde el grupo de seguridad de la api
texto: desde el grupo de la api
texto: desde el security group de la api
texto: desde el grupo sg-api
paso: Permitir por rango de IPs es frágil y deja entrar a cualquier recurso de ese rango.
paso: Permitir desde el grupo de la API acota el acceso exactamente a los recursos de ese grupo. Esa es la práctica correcta.
```

## Qué sigue

En el **Módulo 15** ejecutas contenedores sobre esta red: las tareas de ECS correrán en la subred privada que acabas de diseñar, protegidas por sus grupos de seguridad.

# Módulo 3: Discretización (Euler, Tustin) y PID digital con anti-windup

**Objetivo:** convertir un controlador continuo a ecuación en diferencias con Euler hacia atrás y con Tustin, implementar el PID digital (posicional e incremental) y evitar el *windup* integral con anti-windup por *clamping*.

**Vienes de:** [Módulo 2: Estabilidad en el plano z y Jury](/curso/control-2/2).

**Sigues con:** [Módulo 4: Espacio de estados continuo y discreto (A, B, C, D)](/curso/control-2/4).

**Necesitas:** el [módulo 1](/curso/control-2/1) (plano z) y el PID continuo ([Control 1](/curso/control-1/0)).

**Al terminar podrás:**
- Discretizar un integrador con Euler hacia atrás.
- Aplicar la transformación bilineal de Tustin y decir por qué preserva la estabilidad.
- Escribir el PID digital posicional e incremental como ecuación en diferencias.
- Explicar e implementar el anti-windup por *clamping*.


**Diagrama del tema:**

```mermaid
flowchart LR
  R["r(k)"] --> E["suma +/-"]
  E --> PID["PID digital (Tustin)"]
  PID --> SAT["Saturacion del actuador"]
  SAT --> P["Planta G(z)"]
  P --> Y["y(k)"]
  Y --> E
  SAT -. anti-windup .-> PID
```

## Aprende construyendo

### Tema 1: Euler hacia atrás · Aplicación · 40 min

#### Marco teórico

La forma más simple de discretizar es sustituir la derivada por una diferencia. **Euler hacia atrás** usa

\[
s \approx \frac{1 - z^{-1}}{T_s}.
\]

#### Ejemplos

```pasos
titulo: Discretizar un integrador \(K_i/s\) con Euler hacia atrás
paso: **Sustituir \(s\).** \(\dfrac{U(z)}{E(z)} = \dfrac{K_i}{(1 - z^{-1})/T_s} = \dfrac{K_i T_s}{1 - z^{-1}}\).
paso: **Pasar a ecuación en diferencias.** Multiplicando en cruz: \(U(z)(1 - z^{-1}) = K_i T_s\,E(z)\).
paso: **Antitransformar.** \(u[k] - u[k-1] = K_i T_s\,e[k]\).
paso: **Resultado.** \(u[k] = u[k-1] + K_i T_s\,e[k]\): el integrador discreto acumula el error muestra a muestra.
```

#### Detecta el error

Un desarrollador cambia \(T_s\) en el firmware sin reescalar los coeficientes integral y derivativo. Como \(K_i T_s\) y \(K_d/T_s\) dependen de \(T_s\), el PID queda mal sintonizado.

### Tema 2: La transformación bilineal de Tustin · Aplicación · 45 min

#### Marco teórico

**Tustin** (bilineal) es más precisa que Euler porque mapea **todo** el semiplano izquierdo estable al **interior exacto** del círculo unitario, sin que un sistema estable se vuelva inestable al discretizar:

\[
\boxed{s \approx \frac{2}{T_s}\,\frac{z-1}{z+1}}
\]

#### Ejemplos

```pasos
titulo: Discretizar \(G(s) = 1/(s+1)\) con Tustin, \(T_s = 0{,}1\)
paso: **Sustituir \(s\).** \(s = \dfrac{2}{0{,}1}\dfrac{z-1}{z+1} = 20\dfrac{z-1}{z+1}\).
paso: **Reemplazar en \(1/(s+1)\).** \(G(z) = \dfrac{1}{20\frac{z-1}{z+1} + 1}\).
paso: **Multiplicar numerador y denominador por \((z+1)\).** \(G(z) = \dfrac{z+1}{20(z-1) + (z+1)} = \dfrac{z+1}{21z - 19}\).
paso: **Polo.** \(z = 19/21 \approx 0{,}9048\): dentro del círculo, estable (como el continuo en \(s=-1\)). ✓
```

### Tema 3: El PID digital · Aplicación · 50 min

#### Marco teórico

Discretizando los tres términos, el **PID posicional** calcula la salida completa cada muestra:

\[
u[k] = K_p\,e[k] + K_i T_s \sum_{j=0}^{k} e[j] + \frac{K_d}{T_s}\big(e[k] - e[k-1]\big).
\]

El **PID incremental** (de velocidad) calcula solo el **cambio** \(\Delta u[k] = u[k] - u[k-1]\), lo que evita guardar la suma acumulada:

\[
\boxed{\Delta u[k] = K_p\big(e[k]-e[k-1]\big) + K_i T_s\,e[k] + \frac{K_d}{T_s}\big(e[k] - 2e[k-1] + e[k-2]\big)}
\]

#### Ejemplos

```pasos
titulo: Un paso del PID incremental con \(K_p=2,\ K_i=1,\ K_d=0{,}1,\ T_s=0{,}1\)
paso: **Errores.** \(e[k]=1,\ e[k-1]=0{,}5,\ e[k-2]=0\).
paso: **Término proporcional.** \(K_p(e[k]-e[k-1]) = 2(1-0{,}5) = 1\).
paso: **Término integral.** \(K_i T_s\,e[k] = 1\cdot 0{,}1\cdot 1 = 0{,}1\).
paso: **Término derivativo.** \(\dfrac{K_d}{T_s}(e[k]-2e[k-1]+e[k-2]) = 1\cdot(1 - 1 + 0) = 0\).
paso: **Suma.** \(\Delta u[k] = 1 + 0{,}1 + 0 = 1{,}1\). ✓
```

### Tema 4: Anti-windup por clamping · Aplicación · 35 min

#### Marco teórico

Cuando el actuador **se satura** (llega a su límite físico), el integrador sigue acumulando error aunque la salida ya no pueda crecer: eso es **windup integral**, y provoca un sobrepico grande al desaturar. El **anti-windup por *clamping*** congela la suma integral mientras el actuador esté saturado.

#### Práctica guiada

¿Por qué se congela la suma integral cuando el actuador alcanza la saturación?

<details>
<summary>Comprobar</summary>

Para evitar el *windup*: si el integrador siguiera acumulando durante la saturación, al salir de ella tardaría en "descargarse" y causaría un sobrepico. Congelarlo mantiene el lazo listo para responder. \(\checkmark\)

</details>

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Discretiza un derivador \(K_d\,s\) con Euler hacia atrás.

<details>
<summary>Ver solución</summary>

- **Sustituir:** \(U(z)/E(z) = K_d\,\dfrac{1-z^{-1}}{T_s}\).
- **Diferencias:** \(u[k] = \dfrac{K_d}{T_s}\big(e[k]-e[k-1]\big)\). \(\checkmark\)

</details>

#### Ejercicio 2 (Nivel 2 · Aplicación)
Con \(K_p=1,\ K_i=2,\ K_d=0,\ T_s=0{,}1\) y errores \(e[k]=2,\ e[k-1]=1\), halla \(\Delta u[k]\).

<details>
<summary>Ver solución</summary>

\(\Delta u = 1(2-1) + 2\cdot 0{,}1\cdot 2 + 0 = 1 + 0{,}4 = 1{,}4\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-tustin
pregunta: La transformación de Tustin mapea \(s=0\) (DC) al punto \(z=?\) del plano z.
respuesta: 1
unidad: 
tolerancia: 0
pista: \(s=\tfrac{2}{T}\tfrac{z-1}{z+1}=0\Rightarrow z-1=0\).
solucion: \(z=1\): la DC del continuo va a \(z=1\).
```

```practica
id: c2-euler
pregunta: Euler hacia adelante usa \(z=1+sT_s\). Para \(s=0\), ¿cuánto vale \(z\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: Sustituye \(s=0\).
solucion: \(z=1+0=1\).
```

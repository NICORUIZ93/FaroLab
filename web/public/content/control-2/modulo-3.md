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

![Lazo PID digital discretizado por Tustin con saturación del actuador y realimentación anti-windup](/content/figures/eng-editorial/c2-m3-pid-digital-antiwindup.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

El PID se diseña con derivadas e integrales, pero un programa solo sabe sumar, restar y multiplicar. **Discretizar** es reemplazar la derivada por una resta entre muestras y la integral por una suma acumulada. Este módulo te da esas líneas y te avisa del fallo más común en la práctica: un integrador que sigue sumando cuando el motor ya no puede dar más.

| Símbolo | Qué es |
|---|---|
| \(e[k]\) | Error en la muestra \(k\): lo que quiero menos lo que mido |
| \(u[k]\) | Orden que se envía al actuador en la muestra \(k\) |
| \(\Delta u[k]\) | Cuánto cambia la orden respecto a la anterior |
| \(K_p, K_i, K_d\) | Ganancias proporcional, integral y derivativa |
| Saturación | Límite físico: una válvula no abre más del 100 % |
| *Windup* | El integrador acumula error que el actuador no puede atender |

### Tema 1: Euler hacia atrás · Aplicación · 40 min

#### Explicación

Cuando diseñas un controlador en el plano \(s\) (como un PID) y quieres programarlo en C o Python, debes convertir derivadas e integrales en sumas y restas sobre muestras. **Euler hacia atrás** aproxima la derivada con la pendiente entre la muestra actual y la anterior, preservando siempre la estabilidad al mapear el semiplano izquierdo dentro del círculo unitario.

**Marco teórico**

La forma más simple de discretizar es sustituir la derivada por una diferencia. **Euler hacia atrás** usa

\[
s \approx \frac{1 - z^{-1}}{T_s}.
\]

#### Ejemplos

```animacion
pid-simulador
```

**Ejemplos**

```pasos
titulo: Discretizar un integrador \(K_i/s\) con Euler hacia atrás
paso: **Sustituir \(s\).** \(\dfrac{U(z)}{E(z)} = \dfrac{K_i}{(1 - z^{-1})/T_s} = \dfrac{K_i T_s}{1 - z^{-1}}\).
paso: **Pasar a ecuación en diferencias.** Multiplicando en cruz: \(U(z)(1 - z^{-1}) = K_i T_s\,E(z)\).
paso: **Antitransformar.** \(u[k] - u[k-1] = K_i T_s\,e[k]\).
paso: **Resultado.** \(u[k] = u[k-1] + K_i T_s\,e[k]\): el integrador discreto acumula el error muestra a muestra.
```

**Detecta el error**

Un desarrollador cambia \(T_s\) en el firmware sin reescalar los coeficientes integral y derivativo. Como \(K_i T_s\) y \(K_d/T_s\) dependen de \(T_s\), el PID queda mal sintonizado.

#### Comprueba que funciona

```practica
id: ap-control-2-3-1
pregunta: Con Euler hacia atrás, \(u[k]=u[k-1]+K_iT_s\,e[k]\). Si \(K_i=4\), \(T_s=0{,}1\), \(u[k-1]=2\) y \(e[k]=5\), ¿cuánto vale \(u[k]\)?
respuesta: 4
tolerancia: 1%
pista: Calcula primero el incremento \(K_iT_se[k]\).
solucion: \(u[k]=2+4\cdot0{,}1\cdot5=4\).
paso: Calcula primero el incremento \(K_iT_se[k]\).
paso: \(u[k]=2+4\cdot0{,}1\cdot5=4\).
```

### Tema 2: La transformación bilineal de Tustin · Aplicación · 45 min

#### Explicación

**Marco teórico**

**Tustin** (bilineal) es más precisa que Euler porque mapea **todo** el semiplano izquierdo estable al **interior exacto** del círculo unitario, sin que un sistema estable se vuelva inestable al discretizar:

\[
\boxed{s \approx \frac{2}{T_s}\,\frac{z-1}{z+1}}
\]

![Mapeo bilineal de Tustin del semiplano izquierdo estable en s al interior exacto del círculo unitario en z](/content/figures/eng-editorial/c2-m3-mapeo-tustin.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: Discretizar \(G(s) = 1/(s+1)\) con Tustin, \(T_s = 0{,}1\)
paso: **Sustituir \(s\).** \(s = \dfrac{2}{0{,}1}\dfrac{z-1}{z+1} = 20\dfrac{z-1}{z+1}\).
paso: **Reemplazar en \(1/(s+1)\).** \(G(z) = \dfrac{1}{20\frac{z-1}{z+1} + 1}\).
paso: **Multiplicar numerador y denominador por \((z+1)\).** \(G(z) = \dfrac{z+1}{20(z-1) + (z+1)} = \dfrac{z+1}{21z - 19}\).
paso: **Polo.** \(z = 19/21 \approx 0{,}9048\): dentro del círculo, estable (como el continuo en \(s=-1\)). ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-3-2
pregunta: Con Tustin y \(T_s=0{,}2\), ¿qué valor de \(z\) corresponde al polo \(s=-5\)?
respuesta: 0,3333
tolerancia: 1%
pista: Usa \(z=\dfrac{1+sT_s/2}{1-sT_s/2}\).
solucion: \(z=0{,}5/1{,}5=1/3\).
paso: Usa \(z=\dfrac{1+sT_s/2}{1-sT_s/2}\).
paso: \(z=0{,}5/1{,}5=1/3\).
```

### Tema 3: El PID digital · Aplicación · 50 min

#### Explicación

**Marco teórico**

Discretizando los tres términos, el **PID posicional** calcula la salida completa cada muestra:

\[
u[k] = K_p\,e[k] + K_i T_s \sum_{j=0}^{k} e[j] + \frac{K_d}{T_s}\big(e[k] - e[k-1]\big).
\]

El **PID incremental** (de velocidad) calcula solo el **cambio** \(\Delta u[k] = u[k] - u[k-1]\), lo que evita guardar la suma acumulada:

\[
\boxed{\Delta u[k] = K_p\big(e[k]-e[k-1]\big) + K_i T_s\,e[k] + \frac{K_d}{T_s}\big(e[k] - 2e[k-1] + e[k-2]\big)}
\]

![Arquitectura del PID digital en tres ramas paralelas: proporcional, integral acumulada y derivativa con filtro](/content/figures/eng-editorial/c2-m3-pid-digital-ramas.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: Un paso del PID incremental con \(K_p=2,\ K_i=1,\ K_d=0{,}1,\ T_s=0{,}1\)
paso: **Errores.** \(e[k]=1,\ e[k-1]=0{,}5,\ e[k-2]=0\).
paso: **Término proporcional.** \(K_p(e[k]-e[k-1]) = 2(1-0{,}5) = 1\).
paso: **Término integral.** \(K_i T_s\,e[k] = 1\cdot 0{,}1\cdot 1 = 0{,}1\).
paso: **Término derivativo.** \(\dfrac{K_d}{T_s}(e[k]-2e[k-1]+e[k-2]) = 1\cdot(1 - 1 + 0) = 0\).
paso: **Suma.** \(\Delta u[k] = 1 + 0{,}1 + 0 = 1{,}1\). ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-3-3
pregunta: En un PID digital, \(K_d=0{,}2\), \(T_s=0{,}1\), \(e[k]=3\) y \(e[k-1]=2\). ¿Cuánto aporta el término derivativo de la forma posicional?
respuesta: 2
tolerancia: 1%
pista: El término es \(K_d(e[k]-e[k-1])/T_s\).
solucion: \(0{,}2\cdot 1/0{,}1=2\).
paso: El término es \(K_d(e[k]-e[k-1])/T_s\).
paso: \(0{,}2\cdot 1/0{,}1=2\).
```

### Tema 4: Anti-windup por clamping · Aplicación · 35 min

#### Explicación

**Marco teórico**

Cuando el actuador **se satura** (llega a su límite físico), el integrador sigue acumulando error aunque la salida ya no pueda crecer: eso es **windup integral**, y provoca un sobrepico grande al desaturar. El **anti-windup por *clamping*** congela la suma integral mientras el actuador esté saturado.

![Comparación de respuesta al escalón con saturación del actuador: windup integral frente a anti-windup por clamping](/content/figures/eng-editorial/c2-m3-antiwindup-clamping.svg)

#### Ejemplos

**Ejemplo numérico (clamping ante saturación de actuador):**
Un actuador satura en \(u_{\max} = 10\,\text{V}\). Con error \(e[k] = 2\,\text{V}\), \(K_p = 4\) y acumulador integral \(I[k-1] = 3\,\text{V}\):
1. Salida sin limitar: \(v[k] = 4(2) + 3 = 11\,\text{V} > 10\,\text{V}\) → se aplica \(u[k] = 10\,\text{V}\).
2. Como el error sigue empujando en el mismo sentido de saturación, el *clamping* congela \(I[k] = I[k-1] = 3\,\text{V}\) en lugar de seguir sumando.

#### Comprueba que funciona

**Práctica guiada**

¿Por qué se congela la suma integral cuando el actuador alcanza la saturación?

<details>
<summary>Comprobar</summary>

Para evitar el *windup*: si el integrador siguiera acumulando durante la saturación, al salir de ella tardaría en "descargarse" y causaría un sobrepico. Congelarlo mantiene el lazo listo para responder. \(\checkmark\)

</details>

## Taller 3: Un PI digital que no se pasa cuando el motor se satura

> **Qué vas a resolver:** un tanque térmico \(G(s) = \frac{1}{5s+1}\) controlado por un PI. El calentador solo entrega entre 0 y 1,2. Vas a escribir el PI línea por línea, calcular dos muestras a mano y comparar qué pasa con y sin protección contra el *windup*.

### Paso 1. Las líneas del PI

Con \(K_p = 4\), \(K_i = 2\) y \(T_s = 0{,}1\ \text{s}\):

\[
I[k] = I[k-1] + K_i T_s\,e[k], \qquad u[k] = K_p\,e[k] + I[k]
\]

\(I\) es la suma acumulada. Cada muestra le agrega \(2\cdot 0{,}1 = 0{,}2\) veces el error.

### Paso 2. Dos muestras a mano

El tanque empieza en 0 y se le pide llegar a 1.

- **Muestra 0.** \(e = 1 - 0 = 1\). \(I = 0 + 0{,}2\cdot 1 = 0{,}2\). \(u = 4\cdot 1 + 0{,}2 = 4{,}2\). El calentador solo da 1,2: **satura**.
- **El tanque avanza una muestra.** Con retenedor, \(y[k+1] = a\,y[k] + (1-a)u\), y \(a = e^{-0{,}1/5} = 0{,}9802\). Entonces \(y = 0{,}0198\cdot 1{,}2 = 0{,}0238\).
- **Muestra 1.** \(e = 0{,}9762\), \(I = 0{,}2 + 0{,}2\cdot 0{,}9762 = 0{,}3952\).

Mira \(I\): sigue subiendo aunque el calentador ya está al máximo. Eso es el *windup*.

### Paso 3. La protección: no sumar mientras empuja contra el límite

```text
si u quedó recortada y el error sigue empujando hacia el límite:
    no actualices I
si no:
    I = I + Ki·Ts·e
```

La segunda parte de la condición importa. Si el error cambió de signo, sumar **descarga** el integrador y ayuda a salir del límite.

### Paso 4. Compara los dos

`taller3.py`

```python
import numpy as np
import matplotlib.pyplot as plt

Ts, Kp, Ki = 0.1, 4.0, 2.0
a = np.exp(-Ts / 5)
umax = 1.2

def simular(proteger):
    y, I, ys, us = 0.0, 0.0, [], []
    for k in range(500):
        e = 1.0 - y
        nuevo = I + Ki * Ts * e
        pedido = Kp * e + nuevo
        u = min(max(pedido, 0.0), umax)             # lo que el calentador puede dar
        empuja = (pedido > umax and e > 0) or (pedido < 0 and e < 0)
        if not (proteger and empuja):
            I = nuevo
        ys.append(y)
        us.append(u)
        y = a * y + (1 - a) * u
    return np.array(ys), np.array(us)

t = np.arange(500) * Ts
for nombre, proteger in (("sin protección", False), ("con protección", True)):
    y, u = simular(proteger)
    fuera = np.where(abs(y - 1) > 0.02)[0][-1]
    print(f"{nombre}: sobrepico = {100 * (y.max() - 1):5.1f} %   se estabiliza en {t[fuera + 1]:.1f} s")
    plt.plot(t, y, label=nombre)
plt.axhline(1, color="gray", ls=":", label="referencia")
plt.xlabel("tiempo (s)")
plt.ylabel("temperatura (normalizada)")
plt.legend()
plt.savefig("m3-windup.png")
```

```bash
python3 taller3.py
```

```salida
sin protección: sobrepico =  19.2 %   se estabiliza en 29.8 s
con protección: sobrepico =   0.3 %   se estabiliza en 9.2 s
```

![Sin protección la temperatura se pasa del objetivo; con protección llega sin pasarse](./figures/m3-windup.png)

Las ganancias son las mismas en las dos curvas. Lo único que cambió fue una línea del programa.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(I[0] = 2\) | Olvidaste multiplicar por \(T_s\) | Cada muestra aporta \(K_i T_s e\), no \(K_i e\). |
| Con protección la salida queda por debajo de 1 | Congelas \(I\) siempre que hay error | Solo se congela si el actuador está en el límite y el error lo empuja más. |
| El control tiembla al bajar \(T_s\) a la mitad | Dejaste fijo el producto \(K_iT_s\) o el cociente \(K_d/T_s\) | Recalcula los dos: dependen de \(T_s\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Discretiza un derivador \(K_d\,s\) con Euler hacia atrás.

<details>
<summary>Ver solución</summary>

- **Sustituir:** \(U(z)/E(z) = K_d\,\dfrac{1-z^{-1}}{T_s}\).
- **Diferencias:** \(u[k] = \dfrac{K_d}{T_s}\big(e[k]-e[k-1]\big)\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 2 · Aplicación)**
Con \(K_p=1,\ K_i=2,\ K_d=0,\ T_s=0{,}1\) y errores \(e[k]=2,\ e[k-1]=1\), halla \(\Delta u[k]\).

<details>
<summary>Ver solución</summary>

\(\Delta u = 1(2-1) + 2\cdot 0{,}1\cdot 2 + 0 = 1 + 0{,}4 = 1{,}4\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-tustin
pregunta: La transformación de Tustin mapea \(s=0\) (DC) al punto \(z=?\) del plano z.
respuesta: 1
unidad: 
tolerancia: 0
pista: \(s=\tfrac{2}{T}\tfrac{z-1}{z+1}=0\Rightarrow z-1=0\).
solucion: \(z=1\): la DC del continuo va a \(z=1\).
paso: \(z=1\): la DC del continuo va a \(z=1\).
paso: Resultado comprobado: 1.
```

```practica
id: c2-euler
pregunta: Euler hacia adelante usa \(z=1+sT_s\). Para \(s=0\), ¿cuánto vale \(z\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: Sustituye \(s=0\).
solucion: \(z=1+0=1\).
paso: \(z=1+0=1\).
paso: Resultado comprobado: 1.
```

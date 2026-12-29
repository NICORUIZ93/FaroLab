# Módulo 3: Respuesta al impulso y convolución

**Vienes de:** [Señales y Sistemas, módulo 2](/curso/senales-sistemas/2).

**Sigues con:** [Módulo 4: Sistemas descritos por ecuaciones diferenciales](/curso/senales-sistemas/4).
**Necesitas:** Propiedad de muestreo del impulso ([Módulo 1](/curso/senales-sistemas/1)) e integrales ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Deducir la integral de convolución \(y(t) = \int_{-\infty}^\infty x(\tau)h(t-\tau)\,d\tau\) desde la linealidad e invarianza.
- Calcular convoluciones gráficas paso a paso y determinar estabilidad BIBO desde \(h(t)\).

### Antes de empezar: el problema en palabras y los símbolos

Da una palmada en una iglesia vacía: lo que escuchas durante dos segundos es la **respuesta al impulso** del edificio. Con esa sola grabación puedes calcular cómo sonaría cualquier canción ahí dentro. La operación que lo hace se llama convolución: cada instante de la canción deja su propio eco, y se suman todos.

| Símbolo | Qué es |
|---|---|
| \(h(t)\) | Respuesta al impulso: el eco de una palmada |
| \(*\) | Convolución (no es una multiplicación) |
| \(\tau\) | Variable de recorrido: el instante en que entró cada pedacito |
| \(h(t-\tau)\) | El eco de lo que entró en \(\tau\), escuchado en \(t\) |

### Tema 1: De dónde sale la integral de convolución · Aplicación · 35 min

#### Explicación

**Problema de apertura**
Conoces únicamente la respuesta de un sistema a un golpe unitario \(h(t)\). ¿Cómo calculas su salida ante **cualquier** señal \(x(t)\)?

Cualquier señal \(x(t)\) se puede escribir por la propiedad de muestreo del impulso ([Módulo 1](/curso/senales-sistemas/1)) como una suma continua de impulsos desplazados: \(x(t) = \int_{-\infty}^\infty x(\tau)\,\delta(t - \tau)\,d\tau\). Si la respuesta al impulso \(\delta(t)\) es \(h(t)\):
- Por **invarianza temporal**, la respuesta a \(\delta(t - \tau)\) es \(h(t - \tau)\).
- Por **linealidad**, la respuesta a la suma ponderada es la suma ponderada de respuestas:

\[
\boxed{\,y(t) = (x * h)(t) = \int_{-\infty}^{\infty} x(\tau)\,h(t - \tau)\,d\tau\,}
\]

![Convolución de un pulso rectangular con exponencial causal](/content/figures/senales/s03-convolucion.svg)

**Cómo no perder los límites de integración en la convolución gráfica**
El error más frecuente al evaluar \(\int_{-\infty}^{\infty} x(\tau) h(t - \tau)\,d\tau\) está en los límites de \(\tau\). Regla infalible:
1. Si \(x(\tau)\) solo vive en \([a, b]\), entonces **\(a \le \tau \le b\)**.
2. Si \(h(u)\) solo vive en \([c, d]\), entonces para \(h(t - \tau)\) exige \(c \le t - \tau \le d \iff \mathbf{t - d \le \tau \le t - c}\).
3. La integral solo corre sobre la **intersección** de ambos intervalos: \([\max(a, t-d),\; \min(b, t-c)]\). Si el límite inferior supera al superior, la convolución vale \(0\).

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (De dónde sale la integral de convolución)**

**Ejemplo.** Respuesta al escalón de un sistema con \(h(t)=e^{-t}u(t)\): convoluciona \(x(t)=u(t)\) con \(h\):
- \(y(t)=\int_0^t e^{-(t-\tau)}\,d\tau\) para \(t\ge 0\).
- \(= e^{-t}\int_0^t e^{\tau}\,d\tau = e^{-t}(e^{t}-1) = \mathbf{(1-e^{-t})\,u(t)}\).
- Tiende a 1 cuando \(t\to\infty\): el sistema de primer orden carga hacia su valor final.

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-3-1
pregunta: Con \(h(t)=2e^{-2t}u(t)\) y entrada escalón, ¿cuánto vale \(y(t)\) en \(t=1\)?
respuesta: 0,8647
tolerancia: 1%
pista: Integra \(h\) desde 0 hasta \(t\).
solucion: \(y=1-e^{-2t}\), y en 1 vale 0,8647.
paso: Integra \(h\) desde 0 hasta \(t\).
paso: \(y=1-e^{-2t}\), y en 1 vale 0,8647.
```

### Tema 2: Convolución gráfica y estabilidad BIBO · Aplicación · 35 min

#### Explicación

**Fundamento teórico:** La integral de convolución \(y(t) = \int_{-\infty}^{\infty} x(\tau)h(t-\tau)\,d\tau\) se interpreta gráficamente en cuatro pasos: (1) refleja \(h(\tau)\) para obtener \(h(-\tau)\), (2) desplázala en \(t\) para tener \(h(t-\tau)\), (3) multiplica punto a punto con \(x(\tau)\) e (4) integra el área de traslape. Un sistema LTI es BIBO estable si y solo si su respuesta al impulso es absolutamente integrable: \(\int_{-\infty}^\infty |h(t)|\,dt < \infty\).

Para evaluar \(\int x(\tau)h(t-\tau)\,d\tau\) gráficamente: (1) dibuja \(x(\tau)\) y \(h(\tau)\); (2) **voltea** \(h(-\tau)\); (3) **desplaza** a \(h(t-\tau)\); (4) **multiplica e integra** el área superpuesta según los intervalos de \(t\). Además, un sistema LTI es BIBO estable si y solo si su respuesta al impulso es absolutamente integrable: \(\boxed{\,\int_{-\infty}^\infty \lvert h(t)\rvert\,dt < \infty\,}\).

![Los cuatro pasos de la convolución gráfica (reflejar, desplazar, multiplicar e integrar) y criterio de estabilidad BIBO ∫|h(t)|dt < ∞](/content/figures/eng-editorial/ss-m3-convolucion-grafica-bibo.svg)

```animacion
convolucion-simulador
```

#### Ejemplos

**Ejemplo resuelto paso a paso: Convolución gráfica de dos pulsos**

Calcula \(y(t) = x(t) * h(t)\) donde \(x(t) = u(t) - u(t-2)\) (pulso rectangular de ancho 2) y \(h(t) = u(t) - u(t-1)\) (pulso de ancho 1).

- **Paso 1 — Refleja y desplaza \(h(\tau) \to h(t-\tau)\):** El pulso \(h(t-\tau)\) tiene soporte en \([t-1,\, t]\) con altura \(1\).
  - \(t < 0\) o \(t > 3\): sin traslape \(\implies y(t) = 0\).
  - \(0 \le t < 1\): traslape en \([0, t]\), área \(= t\).
  - \(1 \le t \le 2\): \(h(t-\tau)\) cae completo dentro de \([0,2]\), área constante \(= 1\).
  - \(2 < t \le 3\): traslape en \([t-1, 2]\), área \(= 3 - t\).
- **Paso 3 — Resultado y chequeo BIBO:** Forma un trapecio continuo de altura \(1\) y soporte \([0,3]\). Como \(\int_{-\infty}^\infty |h(t)|\,dt = 1 < \infty\), el sistema es **BIBO estable**.

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-3-2
pregunta: Se convolucionan un pulso de altura 2 y ancho 3 con otro de altura 1 y ancho 1. ¿Cuál es el valor máximo del resultado?
respuesta: 2
tolerancia: 1%
pista: El máximo ocurre cuando el pulso estrecho queda dentro del ancho.
solucion: El solapamiento completo mide 1, así que \(2\cdot1\cdot1=2\).
paso: El máximo ocurre cuando el pulso estrecho queda dentro del ancho.
paso: El solapamiento completo mide 1, así que \(2\cdot1\cdot1=2\).
```

### Tema 3: Práctica de integral de convolución y respuesta al impulso · Aplicación · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Convolución con impulso desplazado](/content/figures/senales/senales-sistemas-m3-fig2-813.svg)

Calcula \(x(t) * \delta(t - 3)\) si \(x(t) = e^{-2t}u(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\int_{-\infty}^\infty x(\tau)\delta(t - 3 - \tau)\,d\tau = x(t - 3) = \mathbf{e^{-2(t-3)}u(t - 3)}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Estabilidad BIBO desde h(t)](/content/figures/senales/senales-sistemas-m3-fig3-813.svg)

¿Es BIBO estable un sistema con \(h(t) = e^{-3t}u(t)\)? ¿Y con \(h(t) = u(t)\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** 1. \(\int_0^\infty e^{-3t}dt = 1/3 < \infty\) (**estable**).
2. \(\int_0^\infty 1\,dt = \infty\) (**inestable**).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Convolución de escalón con exponencial](/content/figures/senales/senales-sistemas-m3-fig4-813.svg)

Calcula \(y(t) = u(t) * e^{-2t}u(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Para \(t \ge 0\): \(y(t) = \int_0^t e^{-2\tau}\,d\tau = \mathbf{\frac{1}{2}(1 - e^{-2t})u(t)}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Convolución de pulso rectangular con exponencial](/content/figures/senales/senales-sistemas-m3-fig5-813.svg)

Calcula la convolución mostrada en la figura: \(x(t) = u(t) - u(t-1)\) y \(h(t) = e^{-t}u(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** - Para \(0 \le t \le 1\): \(\int_0^t e^{-(t-\tau)}d\tau = \mathbf{1 - e^{-t}}\).
- Para \(t > 1\): \(\int_0^1 e^{-(t-\tau)}d\tau = \mathbf{(e - 1)e^{-t}}\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Convolución discreta](/content/figures/senales/senales-sistemas-m3-fig6-813.svg)

Calcula \(y[n] = x[n] * h[n]\) para \(x[n] = \{1, 2, 1\}\) y \(h[n] = \{1, -1\}\) (empezando en \(n=0\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Suma de convolución discreta \(y[n] = \sum_{k=-\infty}^{\infty} x[k]\,h[n - k]\) para secuencias causales (\(k \ge 0\), \(n - k \ge 0\)).
- **Desarrollo paso a paso:** \(y[0]=1\), \(y[1]=2-1=1\), \(y[2]=1-2=-1\), \(y[3]=-1 \implies \mathbf{y[n] = \{1, 1, -1, -1\}}\).
- **Comprobación:** La longitud de la salida es \(N_x + N_h - 1 = 3 + 2 - 1 = 4\) muestras, y la suma de valores \(\sum y[n] = (\sum x[n])(\sum h[n]) = 4 \cdot 0 = 0 = 1 + 1 - 1 - 1\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice \(x(t) * \delta(t - 3)\) antes de integrar.

<details>
<summary>Comprobar predicción</summary>

\(x(t - 3)\).

</details>

**Detecta el error**

Un alumno hizo la convolución gráfica deslizando \(h(\tau)\) sin voltearla. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Lo que entró en el instante \(\tau\) lleva actuando \(t-\tau\) segundos, y por eso se multiplica por \(h(t-\tau)\). Visto en el eje \(\tau\), el signo menos es el volteo. Sin él, lo más antiguo pesaría como si fuera lo más reciente.

</details>

## Taller 3: Sumar ecos, primero con números y después con integrales

> **Qué vas a resolver:** una convolución de 3 por 3 números con una tabla, y luego un pulso de 1 segundo entrando a un filtro \(h(t) = e^{-t}u(t)\).

### Paso 1. Con números: la tabla de ecos

\(x = \{2, 1, 3\}\) entra a \(h = \{1, 0{,}5, 0{,}25\}\). Cada muestra deja su eco atrasado y escalado:

| | \(n=0\) | \(n=1\) | \(n=2\) | \(n=3\) | \(n=4\) |
|---|---|---|---|---|---|
| Eco del 2 | 2 | 1 | 0,5 | | |
| Eco del 1 | | 1 | 0,5 | 0,25 | |
| Eco del 3 | | | 3 | 1,5 | 0,75 |
| **Suma** | **2** | **2** | **4** | **1,75** | **0,75** |

Comprobación rápida: la suma de la salida es \((2+1+3)(1+0{,}5+0{,}25) = 6\cdot1{,}75 = 10{,}5\), y \(2+2+4+1{,}75+0{,}75 = 10{,}5\).

### Paso 2. Con integrales: los límites

El pulso vive en \(0\le\tau\le1\). El eco \(h(t-\tau)\) solo existe si \(t-\tau \ge 0\), o sea \(\tau\le t\). Se integra donde se cumplen las dos cosas:

- **Mientras el pulso está encendido** (\(0\le t\le1\)), de 0 a \(t\): \(\int_0^t e^{-(t-\tau)}d\tau = e^{-t}(e^{t}-1) = 1-e^{-t}\).
- **Después de apagarse** (\(t>1\)), de 0 a 1: \(\int_0^1 e^{-(t-\tau)}d\tau = e^{-t}(e-1)\).

En \(t=1\) las dos fórmulas deben coincidir: \(1-e^{-1} = 0{,}632\) y \(e^{-1}(e-1) = 0{,}632\). Coinciden. Si no, hay un límite mal puesto.

### Paso 3. Compruébalo

`taller3.py`

```python
import numpy as np
import matplotlib.pyplot as plt

print("tabla:", np.convolve([2, 1, 3], [1, 0.5, 0.25]).tolist())

dt = 0.001
t = np.arange(0, 5, dt)
x = np.where(t < 1, 1.0, 0.0)
h = np.exp(-t)
y = np.convolve(x, h)[: len(t)] * dt                    # la suma de ecos, muy fina
exacta = np.where(t < 1, 1 - np.exp(-t), (np.e - 1) * np.exp(-t))
for s in (0.5, 1.0, 2.0):
    k = int(s / dt)
    print(f"t = {s}:  sumando ecos = {y[k]:.3f}   fórmula = {exacta[k]:.3f}")

plt.plot(t, x, alpha=0.5, label="entrada: pulso")
plt.plot(t, y, label="salida")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m3-convolucion.png")
```

```bash
python3 taller3.py
```

```salida
tabla: [2.0, 2.0, 4.0, 1.75, 0.75]
t = 0.5:  sumando ecos = 0.394   fórmula = 0.393
t = 1.0:  sumando ecos = 0.632   fórmula = 0.632
t = 2.0:  sumando ecos = 0.232   fórmula = 0.233
```

![La salida sube mientras dura el pulso y decae cuando se apaga](./figures/m3-convolucion.png)

Es la curva de carga y descarga de un capacitor. No es coincidencia: un circuito RC con \(\tau = 1\ \text{s}\) tiene exactamente esa \(h(t)\).

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\{2, 0{,}5, 0{,}75\}\) | Multiplicaste casilla por casilla | Cada muestra deja un eco completo, atrasado: usa la tabla. |
| \(1-e^{-t}\) también para \(t>1\) | No cambiaste el límite al apagarse el pulso | Después de 1 s el pulso ya no aporta: el límite se queda en 1. |
| La salida es 1000 veces mayor en el programa | Falta multiplicar por `dt` | La suma aproxima una integral: cada término lleva su ancho. |

## Resumen de fórmulas
\(y(t) = \int_{-\infty}^\infty x(\tau)h(t - \tau)\,d\tau\); BIBO \(\iff \int_{-\infty}^\infty \lvert h(t)\rvert\,dt < \infty\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 2.

## Autoevaluación del capítulo

```practica
id: ss-conv-pico
pregunta: Convolución de dos pulsos rectangulares de ancho 1 y amplitud 1: da un triángulo. ¿Cuál es su valor pico?
respuesta: 1
unidad: 
tolerancia: 1%
pista: El pico ocurre con solape total de los pulsos.
solucion: El área de solape máxima es \(1\times1=1\).
paso: El área de solape máxima es \(1\times1=1\).
paso: Resultado comprobado: 1.
```

```practica
id: ss-conv-delta
pregunta: \(x(t)*\delta(t)=\) ? (1 = x(t), 0 = 0)
respuesta: 1
unidad: 
tolerancia: 0
pista: Convolucionar con el impulso no cambia la señal.
solucion: \(x(t)*\delta(t)=x(t)\).
paso: \(x(t)*\delta(t)=x(t)\).
paso: Resultado comprobado: 1.
```

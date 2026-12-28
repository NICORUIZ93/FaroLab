# Módulo 2: Sistemas de control y diagramas de bloques

Vas a deducir la fórmula del lazo cerrado, identificar los elementos de un lazo real y reducir diagramas sin equivocarte con los signos.

**Objetivo:** Reducir lazos de retroalimentación simples y calcular el efecto de perturbaciones y ruido de sensor mediante álgebra de bloques.

#### Problema de apertura
Un horno industrial tiene una planta \(G_p(s)\), un controlador \(G_c(s)\), un sensor \(H(s)\) y la apertura de la puerta como perturbación \(D(s)\). ¿Cómo calculas la temperatura final cuando actúan la referencia y la perturbación al mismo tiempo?

#### Marco teórico y modelo mental
Un sistema de control en lazo cerrado mide la salida real, la compara con la referencia deseada y calcula una acción correctiva para reducir el error y rechazar perturbaciones sin volverse inestable. El álgebra de bloques permite reducir diagramas complejos a una única función de transferencia para referencia y perturbaciones.

**Vienes de:** [Módulo 1: Ecuaciones diferenciales y función de transferencia](/curso/control-1/1).

**Sigues con:** [Módulo 3: Reducción de diagramas de bloques y regla de Mason](/curso/control-1/3).

### Antes de empezar: el problema en palabras y los símbolos

Regular la ducha es un lazo cerrado: sientes la temperatura, la comparas con la que quieres y giras la llave. Si cierras los ojos y giras siempre lo mismo, es lazo abierto. La diferencia se nota cuando alguien abre otra llave en la casa: solo el que siente puede corregir.

| Símbolo | Qué es en la ducha |
|---|---|
| \(r\) | La temperatura que quieres |
| \(e = r - y\) | Cuánto falta |
| \(C\) | Tu decisión de cuánto girar |
| \(G\) | La tubería y el calentador |
| \(H\) | Tu piel, que mide |
| \(d\) | El que abrió la otra llave |

### Tema 1: Lazo abierto y lazo cerrado

#### Explicación

**Lazo abierto.** El controlador actúa sin medir la salida. Un temporizador que riega 5 minutos siempre riega igual en verano y en invierno: no corrige.

**Lazo cerrado.** Se mide la salida, se compara con la referencia y se actúa sobre el error:

\[
\begin{aligned}
e(t) &= r(t)-y(t)
\end{aligned}
\]

**Por qué la realimentación reduce el error.** Si la planta tiene ganancia \(G\) y el sensor mide perfecto (\(H=1\)), la salida es

\[
\begin{aligned}
y &= G(r-y) \implies y(1+G)=Gr \implies \frac{y}{r} = \frac{G}{1+G}
\end{aligned}
\]

El error relativo queda \(e/r = 1/(1+G)\). Con \(G=100\), el error es \(1/101 \approx 1\%\). El precio: más ganancia puede desestabilizar (módulos 11, 16 y 17).

#### Ejemplos

![Lazo cerrado con referencia, error, controlador, planta y sensor](/content/figures/control-1/lazo-cerrado.svg)

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Lazo abierto y lazo cerrado»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Los elementos de un lazo de control

#### Explicación

| Elemento | Función | Ejemplo en un tanque |
|---|---|---|
| Referencia \(r\) | Valor deseado | Nivel de \(1.5\,\text{m}\) |
| Comparador | Calcula \(e=r-y\) | Resta flotador vs consigna |
| Controlador \(C\) | Decide la acción | Abre más o menos la válvula |
| Actuador | Convierte la señal en acción física | Motor de la válvula |
| Planta \(G_p\) | Proceso a controlar | Tanque y tuberías |
| Sensor \(H\) | Mide la salida | Flotador o transductor de presión |
| Perturbación \(d\) | Entrada no deseada | Fuga o cambio de demanda |

**Controlador no es actuador.** El controlador calcula (electrónica o software); el actuador ejecuta (válvula, motor, resistencia). Confundirlos es el error más común al describir un lazo.

#### Ejemplos

**Sensor no es planta.** El sensor mide; si tiene retardo o ruido, aparece en \(H(s)\), no en \(G_p(s)\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Los elementos de un lazo de control»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Álgebra de bloques

#### Explicación

**Serie.** Dos bloques encadenados multiplican:

\[
\begin{aligned}
Y &= G_2(G_1U) \implies \frac{Y}{U}=G_1G_2
\end{aligned}
\]

**Paralelo.** Dos bloques que reciben la misma entrada y se suman:

\[
\begin{aligned}
Y &= (G_1\pm G_2)U
\end{aligned}
\]

**Realimentación negativa.** Con entrada \(R\), salida \(Y\), planta \(G\) y sensor \(H\):

\[
\begin{aligned}
E &= R-HY \\
Y &= GE \\
Y &= G(R-HY) \implies Y(1+GH)=GR \\
T(s) &= \frac{Y}{R} = \frac{G}{1+GH}
\end{aligned}
\]

**Regla de signos.** Si la realimentación es positiva, el denominador es \(1-GH\). Un signo mal puesto convierte un sistema estable en inestable en el papel.

**Perturbación a la entrada de la planta.** Si \(D\) entra después del controlador:

\[
\begin{aligned}
Y &= G(D+C(R-HY)) \\
\frac{Y}{D}\bigg|_{R=0} &= \frac{G}{1+GCH}
\end{aligned}
\]

La realimentación también atenúa la perturbación por el mismo factor \(1+GCH\).

#### Ejemplos

**Ejemplo resuelto.** Reduce el lazo \(G(s)=\dfrac{4}{s(s+1)}\), \(H=1\).

\[
\begin{aligned}
T(s) &= \frac{\frac{4}{s(s+1)}}{1+\frac{4}{s(s+1)}} = \frac{4}{s^2+s+4}
\end{aligned}
\]

Polos: \(s=-0.5\pm j1.936\). \(\omega_n=2\), \(\zeta=0.25\): subamortiguado y estable.

**Ejercicio 1 (Nivel 1 · Básico)**

Identifica los elementos del lazo en un horno controlado por termostato.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Identificación funcional de los componentes de un lazo cerrado: referencia, comparador, controlador, actuador, planta, sensor y perturbación.
- **Paso 1 · Planteamiento:** Referencia: temperatura deseada.
- **Paso 2 · Medición y comparación:** Sensor: termopar. Comparador: electrónica del termostato.
- **Paso 3 · Acción:** Controlador: relé o PID. Actuador: resistencia o válvula de gas.
- **Paso 4 · Proceso y entorno:** Planta: horno. Perturbación: puerta abierta o temperatura ambiente.
- **Comprobación:** El sensor mide la variable controlada (temperatura) y el actuador entrega energía térmica a la planta.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Reduce \(G_1=\frac{1}{s+1}\) en serie con \(G_2=\frac{2}{s+2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
G_1G_2 &= \frac{2}{(s+1)(s+2)} = \frac{2}{s^2+3s+2}
\end{aligned}
\]
- **Comprobación:** En continua (\(s=0\)), \(G_1(0)G_2(0)=1\cdot 1 = 1 = 2/2\). \(\checkmark\)

</details>

**Ejercicio 3 (Nivel 2 · Aplicación)**

Para \(G=\frac{10}{s+1}\), \(C=2\), \(H=1\), calcula \(T(s)\) y la ganancia de continua.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
T(s) &= \frac{CG}{1+CGH} = \frac{\frac{20}{s+1}}{1+\frac{20}{s+1}} = \frac{20}{s+21} \\
T(0) &= \frac{20}{21} = 0.952
\end{aligned}
\]
- **Comprobación:** El polo en lazo cerrado está en \(s=-21<0\) (estable) y la ganancia en continua es menor que 1 (\(20/21\)), con error estacionario \(1/21 \approx 4.8\%\).

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

Con los datos anteriores, calcula el efecto de una perturbación \(D\) que entra en la planta: \(Y/D\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Principio de superposición para sistemas lineales: con \(R=0\), el camino directo desde \(D\) hasta \(Y\) es \(G(s)\) y la ganancia de lazo abierto es \(C(s)G(s)H(s)\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\frac{Y}{D} &= \frac{G}{1+CGH} = \frac{\frac{10}{s+1}}{1+\frac{20}{s+1}} = \frac{10}{s+21}
\end{aligned}
\]
En continua vale \(10/21=0.476\). Sin realimentación sería \(G(0)=10\): la perturbación se reduce más de 20 veces.
- **Comprobación:** El denominador \(s+21\) coincide con el de \(T(s)=Y/R\), porque los polos en lazo cerrado son propios del lazo.

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un lazo tiene \(G=\frac{K}{s(s+2)}\), \(H=1\). Halla \(K\) para que \(\zeta=0.5\) y explica qué pasa si \(K\) crece demasiado.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Reducción de lazo cerrado unitario \(T(s)=\frac{G}{1+G}\) y comparación del denominador con la forma estándar de segundo orden \(s^2+2\zeta\omega_n s+\omega_n^2\).
- **Mapa de la pregunta — TE PIDEN:** El valor de \(K\) y el análisis de comportamiento cuando \(K\to\infty\).
\[
\begin{aligned}
T(s) &= \frac{K}{s^2+2s+K} \\
2\zeta\omega_n &= 2, \qquad \omega_n^2=K \\
\zeta=0.5 &\implies \omega_n=2 \implies K=4
\end{aligned}
\]

Con \(K=4\), polos en \(-1\pm j1.732\). Al crecer \(K\), \(\zeta=1/\sqrt K\) baja y el sobrepico aumenta; la parte real sigue en \(-1\), así que el sistema no se vuelve inestable para ningún \(K\) finito. El límite \(K\to\infty\) es una oscilación ideal de frecuencia infinita, no un caso físico.
- **Comprobación:** Para \(K=4\), las raíces de \(s^2+2s+4=0\) son \(-1\pm j\sqrt{3}\approx -1\pm j1.732\), y \(T(0)=1\) por tener un integrador en \(G(s)\).

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 2; Nise, *Sistemas de control moderno*, Cap. 2.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Álgebra de bloques»:** revisa signos, unidades y cada paso algebraico.

## Taller 2: Abierto contra cerrado cuando algo cambia

> **Qué vas a resolver:** un horno \(G = \frac{2}{10s+1}\) debe llegar a 100. Lo controlas en lazo abierto y en lazo cerrado, y luego abres la puerta.

### Paso 1. Lazo abierto

La ganancia es 2: para llegar a 100 envías siempre \(u = 50\). Funciona perfecto mientras nada cambie.

### Paso 2. Lazo cerrado con \(C = 20\)

\[
T = \frac{CG}{1+CG} = \frac{\frac{40}{10s+1}}{1+\frac{40}{10s+1}} = \frac{40}{10s+41}
\]

- En reposo: \(\frac{40}{41}\cdot100 = 97.56\). Queda un error de 2.44.
- Constante de tiempo: \(\frac{10}{41} = 0.24\). Era 10: el lazo es 41 veces más rápido.

### Paso 3. Se abre la puerta

La puerta resta 10 a la entrada del horno. En lazo abierto baja \(2\cdot10 = 20\) grados. En lazo cerrado, \(\frac{Y}{D} = \frac{G}{1+CG}\), que en reposo vale \(\frac{2}{41}\): baja \(0.49\) grados.

### Paso 4. Compruébalo

`taller2.py`

```python
import numpy as np
import matplotlib.pyplot as plt

dt = 0.001
t = np.arange(0, 80, dt)
for nombre in ("abierto", "cerrado"):
    y, ys = 0.0, []
    for s in t:
        d = -10 if s > 50 else 0                       # la puerta se abre a los 50 s
        u = 50 if nombre == "abierto" else 20 * (100 - y)
        y += dt * (2 * (u + d) - y) / 10
        ys.append(y)
    ys = np.array(ys)
    print(f"{nombre}: antes de la puerta = {ys[int(49 / dt)]:.2f}   después = {ys[-1]:.2f}")
    plt.plot(t, ys, label="lazo " + nombre)
plt.xlabel("tiempo (s)")
plt.ylabel("temperatura")
plt.legend(loc="lower right")
plt.savefig("m2-puerta.png")
```

```bash
python3 taller2.py
```

```salida
abierto: antes de la puerta = 99.26   después = 80.96
cerrado: antes de la puerta = 97.56   después = 97.07
```

![Al abrir la puerta el lazo abierto pierde casi 20 grados y el cerrado casi no se mueve](./figures/m2-puerta.png)

El lazo cerrado pagó un precio: al arrancar pidió \(20\cdot100 = 2000\) de entrada. Un horno real no puede darlos; se queda en su máximo y sube más despacio que en la gráfica.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(T(0) = 40\) | Olvidaste el \(1+CG\) | En reposo: \(\frac{40}{41}\), casi 1. |
| La puerta baja 19.5 en lazo cerrado | Multiplicaste por \(T\) | La perturbación entra después de \(C\): usa \(\frac{G}{1+CG}\). |
| \(T = \frac{40}{10s-39}\) | Signo menos en el denominador | La realimentación resta: denominador \(1+CG\). |

## Autoevaluación interactiva

```practica
id: c1m2-t0
pregunta: Lazo cerrado con realimentación unitaria y \(G=10\). ¿Cuánto vale \(T=\dfrac{G}{1+G}\)?
respuesta: 0.909
tolerancia: 2%
pista: \(T=G/(1+G)\).
solucion: \(T=10/11=0{,}909\).
paso: \(T=10/11=0{,}909\).
paso: Resultado comprobado: 0.909.
```

```practica
id: c1m2-fb
pregunta: ¿Qué logra la realimentación negativa en un lazo de control?
opciones:
- [x] Compara la salida con la referencia y corrige el error
- Elimina la necesidad de sensores
- Aumenta siempre la velocidad sin límite
- Hace el sistema siempre inestable
pista: Piensa en qué compara el lazo.
solucion: Realimenta la salida, la resta de la referencia y actúa sobre el error.
paso: Realimenta la salida, la resta de la referencia y actúa sobre el error.
paso: Verifica unidades y consistencia del resultado.
```

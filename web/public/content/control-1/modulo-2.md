# Módulo 2: Sistemas de control y diagramas de bloques

Vas a deducir la fórmula del lazo cerrado, identificar los elementos de un lazo real y reducir diagramas sin equivocarte con los signos.

**Objetivo:** Reducir lazos de retroalimentación simples y calcular el efecto de perturbaciones y ruido de sensor mediante álgebra de bloques.

#### Problema de apertura
Un horno industrial tiene una planta \(G_p(s)\), un controlador \(G_c(s)\), un sensor \(H(s)\) y la apertura de la puerta como perturbación \(D(s)\). ¿Cómo calculas la temperatura final cuando actúan la referencia y la perturbación al mismo tiempo?

#### Marco teórico y modelo mental
Un sistema de control en lazo cerrado mide la salida real, la compara con la referencia deseada y calcula una acción correctiva para reducir el error y rechazar perturbaciones sin volverse inestable. El álgebra de bloques permite reducir diagramas complejos a una única función de transferencia para referencia y perturbaciones.

**Vienes de:** [Módulo 1: Ecuaciones diferenciales y función de transferencia](/curso/control-1/1).

**Sigues con:** [Módulo 3: Reducción de diagramas de bloques y regla de Mason](/curso/control-1/3).

### Tema 1: Lazo abierto y lazo cerrado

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

El error relativo queda \(e/r = 1/(1+G)\). Con \(G=100\), el error baja al \(1\%\); en lazo abierto sería del \(100\%\). El precio: más ganancia puede desestabilizar (módulos 15–17).

![Lazo cerrado con referencia, error, controlador, planta y sensor](/content/figures/control-1/lazo-cerrado.svg)

### Tema 2: Los elementos de un lazo de control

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

**Sensor no es planta.** El sensor mide; si tiene retardo o ruido, aparece en \(H(s)\), no en \(G_p(s)\).

### Tema 3: Álgebra de bloques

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

**Ejemplo resuelto.** Reduce el lazo \(G(s)=\dfrac{4}{s(s+1)}\), \(H=1\).

\[
\begin{aligned}
T(s) &= \frac{\frac{4}{s(s+1)}}{1+\frac{4}{s(s+1)}} = \frac{4}{s^2+s+4}
\end{aligned}
\]

Polos: \(s=-0.5\pm j1.936\). \(\omega_n=2\), \(\zeta=0.25\): subamortiguado y estable.

#### Ejercicio 1 (Nivel 1 · Básico)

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

#### Ejercicio 2 (Nivel 1 · Básico)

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

#### Ejercicio 3 (Nivel 2 · Aplicación)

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

#### Ejercicio 4 (Nivel 2 · Aplicación)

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

#### Ejercicio 5 (Nivel 3 · Tipo Parcial)

Un lazo tiene \(G=\frac{K}{s(s+2)}\), \(H=1\). Halla \(K\) para que \(\zeta=0.5\) y explica qué pasa si \(K\) crece demasiado.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Reducción de lazo cerrado unitario \(T(s)=\frac{G}{1+G}\) y comparación del denominador con la forma estándar de segundo orden \(s^2+2\zeta\omega_n s+\omega_n^2\).
- **Mapa de la pregunta — TE DAN:** Un lazo tiene \(G=\frac{K}{s(s+2)}\), \(H=1\). Halla \(K\) para que \(\zeta=0.5\) y explica qué pasa si \(K\) crece demasiado.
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

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: c1m2-t0
pregunta: Lazo cerrado con realimentación unitaria y \(G=10\). ¿Cuánto vale \(T=\dfrac{G}{1+G}\)?
respuesta: 0.909
tolerancia: 2%
pista: \(T=G/(1+G)\).
solucion: \(T=10/11=0{,}909\).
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
```

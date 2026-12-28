# Módulo 19: Anexo de evaluación — Parciales resueltos

Dos parciales completos, con el mismo formato del examen. Resuelve cada punto en papel antes de abrir la solución.

**Vienes de:** [Módulo 18: Compensación en el dominio de la frecuencia](/curso/control-1/18).

**Sigues con:** [Módulo 20: Anexo de evaluación — Simulacro de examen final](/curso/control-1/20).

## Parcial 1

**Objetivo:** Resolver ejercicios integradores de nivel parcial combinando modelado, reducción de bloques, Routh-Hurwitz, error estacionario y lugar de raíces.

#### Problema de apertura
En un parcial no te preguntan un tema aislado: te dan un diagrama físico, te piden estabilidad por Routh, luego error a rampa y finalmente el ajuste de ganancia para un \(M_p\) dado.

#### Marco teórico y modelo mental
Estos dos parciales integran el recorrido completo de Control 1: identificación de elementos del lazo, circuitos con op-amps, sistemas de primer orden con retardo, acciones P/I/D, lugar geométrico de las raíces, diagramas de Bode, sintonía PID y representación en espacio de estados.

### Tema 1: Parcial 1 resuelto paso a paso

#### Explicación

**Ejercicio 1 (Nivel 3 · Tipo Parcial) — Elementos del lazo**

**Enunciado.** Un tanque se llena por una válvula motorizada. Un sensor de presión mide el nivel y un controlador digital compara con la consigna de \(1.5\,\text{m}\). Describe los elementos del lazo y explica por qué es de lazo cerrado.

![Lazo cerrado: referencia, comparador, controlador, planta y sensor](/content/figures/control-1/lazo-cerrado.svg)

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Estructura funcional de un lazo de control realimentado.
- **Mapa de la pregunta — TE PIDEN:** Describir los elementos del lazo y explicar por qué es de lazo cerrado.
- **Referencia \(r\):** nivel deseado, \(1.5\,\text{m}\).
- **Sensor \(H\):** transductor de presión que entrega una señal proporcional al nivel.
- **Comparador:** resta \(e=r-y\) en el controlador.
- **Controlador \(C\):** algoritmo PI/PID que decide la apertura.
- **Actuador:** motor de la válvula.
- **Planta \(G_p\):** tanque, tubería y válvula.
- **Perturbación:** fuga o cambio de demanda aguas abajo.

Es lazo cerrado porque la salida medida \(y\) se resta de la referencia y el resultado modifica la acción. Sin el sensor sería lazo abierto: la válvula se abriría siempre lo mismo.
- **Comprobación:** Sin realimentación del sensor de presión hacia el controlador, la apertura de la válvula no reaccionaría ante fugas ni variaciones de demanda. \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 3 · Tipo Parcial) — Circuito con op-amp**

**Enunciado.** Op-amp inversor con \(R_1=10\,\text{k}\Omega\) de entrada, \(R_2=100\,\text{k}\Omega\) y \(C=1\,\mu\text{F}\) en paralelo con \(R_2\) en la realimentación. Halla \(G(s)\), la ganancia de continua, el polo y el tipo de acción.

![Op-amp inversor con impedancia de entrada y realimentación](/content/figures/control-1/opamp-inversor.svg)

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Con realimentación negativa, el Op-Amp ideal cumple dos reglas físicas: no entra corriente por sus entradas (\(i_+ = i_- = 0\)) y las iguala en tensión (\(v_+ = v_-\), cortocircuito virtual). En Op-Amp reales se añaden límites de rieles (\(\pm V_{CC}\)), ancho de banda (\(f_c = \text{GBWP}/|A_v|\)) y Slew Rate.
\[
\begin{aligned}
Z_1 &= R_1 = 10\,\text{k}\Omega \\
Z_2 &= R_2\parallel\frac{1}{sC} = \frac{R_2}{1+sR_2C} \\
G(s) &= -\frac{Z_2}{Z_1} = -\frac{R_2}{R_1(1+sR_2C)} = -\frac{10}{1+0.1s}
\end{aligned}
\]

- Ganancia de continua: \(G(0)=-10\).
- Polo: \(s=-1/(R_2C)=-10\,\text{rad/s}\).
- Acción: proporcional con filtro de primer orden (no es integrador puro).

Verificación en continua: el condensador se abre, \(Z_2=R_2=100\,\text{k}\Omega\), \(G=-100/10=-10\). \(\checkmark\)
- **Comprobación:** Comprueba \(|V_o| < V_{\text{sat}}\) (sin recorte contra rieles) y la LKC en el nodo inversor.

</details>

**Ejercicio 3 (Nivel 3 · Tipo Parcial) — Primer orden con retardo**

**Enunciado.** Un horno responde a \(G(s)=\dfrac{2e^{-5s}}{10s+1}\). Se aplica un escalón de \(50\,^\circ\text{C}\). Halla el valor final, el tiempo al 95% y la temperatura en \(t=20\,\text{s}\).

![Respuesta al escalón de un primer orden](/content/figures/control-1/primer-orden-escalon.svg)

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Respuesta al escalón de un sistema de primer orden con retardo \(y(t)=AK(1-e^{-(t-T)/\tau})\) para \(t\ge T\).
- **Mapa de la pregunta — TE PIDEN:** El valor final, el tiempo al \(95\%\) y la temperatura en \(t=20\,\text{s}\).
\[
\begin{aligned}
K &= 2, \quad \tau=10\,\text{s}, \quad T=5\,\text{s} \\
y_\infty &= 2(50)=100\,^\circ\text{C} \\
95\% &: t=T+3\tau=5+30=35\,\text{s} \\
y(20) &= 100\left(1-e^{-(20-5)/10}\right) = 100\left(1-e^{-1.5}\right) \\
&= 100(1-0.2231)=77.69\,^\circ\text{C}
\end{aligned}
\]

El retardo se suma al tiempo de subida; no se multiplica por \(\tau\).
- **Comprobación:** En \(t=20\,\text{s}\) han pasado \(15\,\text{s}=1.5\tau\) desde el arranque en \(t=5\,\text{s}\), dando \(1-e^{-1.5}=77.69\%\) del cambio final (\(100\,^\circ\text{C}\)). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 3 · Tipo Parcial) — Acciones de control**

**Enunciado.** Para \(G(s)=\dfrac{2}{s+1}\), un control P con \(K_p=4\). Calcula el error ante escalón. Explica qué cambia con I y con D, con un número en cada caso.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Efecto de las acciones P, I y D sobre el error estacionario (Teorema del Valor Final), la fase y el ruido de medición.
- **Mapa de la pregunta — TE PIDEN:** El error ante escalón y el efecto cuantitativo/cualitativo de añadir I y D.
\[
\begin{aligned}
e_{ss} &= \frac{1}{1+K_pG(0)} = \frac{1}{1+4(2)}=\frac{1}{9}=0.111
\end{aligned}
\]

Queda un \(11.1\%\) del escalón sin corregir.

- **I:** agrega un polo en \(s=0\); el lazo pasa a tipo 1 y \(e_{ss}=0\) ante escalón. El costo es fase negativa y posible oscilación.
- **D:** con \(T_d=0.1\,\text{s}\) agrega un cero en \(-10\). No cambia el error estacionario (la derivada de un error constante es cero), pero reduce el sobrepico y adelanta la respuesta.
- **Ruido:** D amplifica el ruido \(\omega\) veces; con sensor ruidoso hay que filtrarlo.
- **Comprobación:** En el lazo cerrado con P, \(T(s)=\frac{8}{s+9}\), cuya ganancia DC es \(8/9\) y \(e_{ss}=1-8/9=1/9\). \(\checkmark\)

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Parcial 1 resuelto paso a paso»:** revisa signos, unidades y cada paso algebraico.

## Parcial 2

### Tema 2: Parcial 2 resuelto paso a paso

#### Explicación

**Ejercicio 5 (Nivel 3 · Tipo Parcial) — Lugar de las raíces**

**Enunciado.** Para \(G(s)=\dfrac{K}{s(s+2)}\) con realimentación unitaria, halla \(K\) para \(\zeta=0.5\), los polos y el quiebre del lugar.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Lazo cerrado unitario \(T(s)=\frac{G}{1+G}\), forma estándar de segundo orden y regla de puntos de ruptura \(dK/ds=0\) del LGR.
- **Mapa de la pregunta — TE PIDEN:** \(K\) para \(\zeta=0.5\), los polos resultantes y el punto de quiebre del lugar.
\[
\begin{aligned}
T(s) &= \frac{K}{s^2+2s+K} \\
\omega_n &= \sqrt K, \qquad 2\zeta\omega_n=2 \\
\zeta=0.5 &\implies \omega_n=2 \implies K=4 \\
s &= -1\pm j\sqrt3
\end{aligned}
\]

Quiebre: \(K=-s(s+2)=-s^2-2s\), \(dK/ds=-2s-2=0 \implies s=-1\), \(K=1\). Las ramas salen de \(0\) y \(-2\), se juntan en \(-1\) y suben verticales.
- **Comprobación:** En \(K=4\), la ecuación \(s^2+2s+4=0\) tiene raíces \(-1\pm j\sqrt{3}\), con \(\omega_n=2\) y \(\zeta=1/2=0.5\). \(\checkmark\)

</details>

**Ejercicio 6 (Nivel 3 · Tipo Parcial) — Bode y márgenes**

**Enunciado.** Para \(L(s)=\dfrac{10}{s(0.1s+1)}\), halla \(\omega_{gc}\), el margen de fase y el margen de ganancia.

![Bode de magnitud con asíntotas](/content/figures/control-1/bode-magnitud.svg)

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Definición de frecuencia de cruce de ganancia \(|L(j\omega_{gc})|=1\), margen de fase \(\text{MF}=180^\circ+\angle L(j\omega_{gc})\) y margen de ganancia \(\text{MG}=-20\log_{10}|L(j\omega_{pc})|\).
- **Mapa de la pregunta — TE PIDEN:** \(\omega_{gc}\), el margen de fase y el margen de ganancia.
\[
\begin{aligned}
|L(j\omega)| &= \frac{10}{\omega\sqrt{1+0.01\omega^2}}=1 \\
100 &= \omega^2(1+0.01\omega^2) \implies \omega_{gc}=7.862\,\text{rad/s} \\
\angle L &= -90^\circ-\arctan(0.7862)=-128.17^\circ \\
\text{MF} &= 180-128.17=51.83^\circ
\end{aligned}
\]

La fase tiende a \(-180^\circ\) pero no lo alcanza en frecuencia finita: \(\text{MG}=\infty\). El lazo es estable y con buen margen.
- **Comprobación:** Evaluando \(|L(j7.862)|=\frac{10}{7.862\sqrt{1+(0.7862)^2}} = \frac{10}{7.862\cdot 1.272} = 1.000\). \(\checkmark\)

</details>

**Ejercicio 7 (Nivel 3 · Tipo Parcial) — Sintonía PID**

**Enunciado.** Un ensayo de ganancia crítica da \(K_u=8\) y \(T_u=2\,\text{s}\). Calcula los parámetros PID de Ziegler-Nichols en forma estándar y paralela.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Sintonía de Ziegler-Nichols por ganancia crítica (\(K_u, T_u\)): \(K_p=0.6K_u\), \(T_i=T_u/2\), \(T_d=T_u/8\).
- **Mapa de la pregunta — TE PIDEN:** Los parámetros PID en forma estándar y paralela.
\[
\begin{aligned}
K_p &= 0.6K_u=4.8 \\
T_i &= \frac{T_u}{2}=1\,\text{s}, \qquad T_d=\frac{T_u}{8}=0.25\,\text{s} \\
K_i &= \frac{K_p}{T_i}=4.8, \qquad K_d=K_pT_d=1.2
\end{aligned}
\]

Forma paralela: \(C(s)=4.8+\dfrac{4.8}{s}+1.2s\). Es una sintonía agresiva: verifica el sobrepico y el límite del actuador.
- **Comprobación:** Factorizando \(K_p(1+\frac{1}{T_i s}+T_d s) = 4.8(1+\frac{1}{s}+0.25s) = 4.8 + \frac{4.8}{s} + 1.2s\). \(\checkmark\)

</details>

**Ejercicio 8 (Nivel 3 · Tipo Parcial) — Espacio de estados (opcional · puente a Control 2)**

> **Nota:** el desarrollo completo de espacio de estados se estudia en [Control 2, módulo 4](/curso/control-2/4). Este ejercicio se conserva como práctica opcional de parciales que incluyen ese tema.

**Enunciado.** Para \(A=\begin{bmatrix}0&1\\-2&-3\end{bmatrix}\), \(B=\begin{bmatrix}0\\1\end{bmatrix}\), \(C=\begin{bmatrix}1&0\end{bmatrix}\), \(D=0\), halla \(G(s)\), sus polos y la ganancia de continua.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Conversión de espacio de estados a función de transferencia mediante \(G(s)=C(sI-A)^{-1}B+D\).
- **Mapa de la pregunta — TE PIDEN:** \(G(s)\), sus polos y la ganancia de continua.
\[
\begin{aligned}
\det(sI-A) &= \begin{vmatrix}s&-1\\2&s+3\end{vmatrix}=s(s+3)+2=s^2+3s+2 \\
(sI-A)^{-1} &= \frac{1}{s^2+3s+2}\begin{bmatrix}s+3&1\\-2&s\end{bmatrix} \\
G(s) &= C(sI-A)^{-1}B = \frac{1}{s^2+3s+2} \\
\text{polos} &= -1,\,-2, \qquad G(0)=\frac{1}{2}
\end{aligned}
\]

Verificación: \(C(-A)^{-1}B=1/2\). \(\checkmark\)
- **Comprobación:** La traza de \(A\) es \(-3 = -1+(-2)\) y \(\det(A)=2=(-1)(-2)\), coincidiendo con los polos. \(\checkmark\)

</details>

#### Ejemplos

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), caps. 2–8; los módulos 1–20 de este curso.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Parcial 2 resuelto paso a paso»:** revisa signos, unidades y cada paso algebraico.

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: c1-19-wd
pregunta: Un sistema de 2º orden con \(\zeta=0.5\) y \(\omega_n=4\ \text{rad/s}\). ¿Cuál es la frecuencia amortiguada \(\omega_d\) (rad/s)?
respuesta: 3.46
unidad: rad/s
tolerancia: 2%
pista: \(\omega_d=\omega_n\sqrt{1-\zeta^2}\).
paso: \(\sqrt{1-0.5^2}=\sqrt{0.75}=0.866\).
paso: \(\omega_d=4\times 0.866=3.46\ \text{rad/s}\).
```

# Módulo 20: Anexo de evaluación — Simulacro de examen final

Seis puntos de frecuencia, Nyquist, compensación, estado y método algebraico. Cronométrate: 90 minutos.

**Objetivo:** Resolver un simulacro integral de examen final que articula frecuencia, Nyquist, compensación frecuencial y diseño en espacio de estados.

#### Problema de apertura
Estás frente al examen final completo: debes diagnosticar primero estabilidad en frecuencia, luego compensar márgenes y finalmente verificar controlabilidad y observador en espacio de estados.

#### Marco teórico y modelo mental
Este simulacro final evalúa la integración entre el enfoque frecuencial (márgenes de Bode, criterio de Nyquist \(Z=N+P\), compensación en frecuencia) y el enfoque moderno en espacio de estados (observabilidad, asignación de polos de controlador y observador, y método algebraico).

**Vienes de:** [Módulo 19: Anexo de evaluación — Parciales resueltos](/curso/control-1/19).

**Diagrama del tema:**

![Lazo de control clásico completo con controlador, planta G(s) y sensor H(s)](/content/figures/eng-editorial/c1-m20-lazo-completo-sensor.svg)

### Tema 1: Bloque A — Frecuencia, Nyquist y compensación

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

![Hoja de verificación conceptual para el bloque de frecuencia, Nyquist y compensación del examen final](/content/figures/eng-editorial/c1-m20-guia-bloque-frecuencia.svg)

#### Ejemplos
**Ejercicio 1 (Nivel 3 · Tipo Parcial)**

Para \(L_1(s)=\dfrac{8}{s(s^2+6s+8)}\), halla \(\omega_{pc}\), el margen de ganancia, \(\omega_{gc}\) y el margen de fase.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Cálculo de frecuencias de cruce de fase (\(\angle L=-180^\circ\)) y ganancia (\(|L|=1\)) para obtener MG y MF.
- **Mapa de la pregunta — TE PIDEN:** \(\omega_{pc}\), MG, \(\omega_{gc}\) y MF.
Factorizando: \(L_1=\dfrac{8}{s(s+2)(s+4)}\).

**Cruce de fase.** \(\angle L=-90^\circ-\arctan(\omega/2)-\arctan(\omega/4)=-180^\circ\). La suma de arcos debe ser \(90^\circ\), lo que ocurre cuando su producto es 1:

\[
\begin{aligned}
\frac{\omega}{2}\cdot\frac{\omega}{4}=1 \implies \omega_{pc}=\sqrt8=2.828\,\text{rad/s}
\end{aligned}
\]

\[
\begin{aligned}
|L(j2.828)| &= \frac{8}{2.828\sqrt{(8+4)(8+16)}} = \frac{8}{2.828(16.97)}=0.1667 \\
\text{MG} &= -20\log(0.1667)=15.56\,\text{dB}
\end{aligned}
\]

**Cruce de ganancia.** \(|L|=1\):

\[
\begin{aligned}
64 &= \omega^2\left[(8-\omega^2)^2+36\omega^2\right]
\end{aligned}
\]

Con \(x=\omega^2\): \(x^3+20x^2+64x-64=0\). La raíz positiva es \(x=0.7947\), \(\omega_{gc}=0.891\,\text{rad/s}\).

\[
\begin{aligned}
\angle L(j0.891) &= -90^\circ-\arctan(0.446)-\arctan(0.223) \\
&= -90-24.03-12.57=-126.6^\circ \\
\text{MF} &= 53.4^\circ
\end{aligned}
\]
- **Comprobación:** Con Routh sobre \(s^3+6s^2+8s+8K=0\), el cruce ocurre en \(K=6\), por lo que para \(K=1\) el margen de ganancia es \(6 = 15.56\,\text{dB}\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 3 · Tipo Parcial)**

Para \(L_2(s)=\dfrac{K(s+3)}{s(s-1)}\), evalúa \(Z=N+P\) para \(K=0.5\) y \(K=2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio de Nyquist \(Z=N+P\) para una planta con polo inestable en lazo abierto (\(P=1\)).
- **Mapa de la pregunta — TE PIDEN:** Evaluar \(Z=N+P\) y la estabilidad en ambos casos.
Polo inestable en \(s=+1\): \(P=1\). El lazo cerrado tiene

\[
\begin{aligned}
s(s-1)+K(s+3) &= s^2+(K-1)s+3K
\end{aligned}
\]

**K=0.5:** \(s^2-0.5s+1.5=0\), raíces \(0.25\pm j1.199\): dos polos en el semiplano derecho, \(Z=2\). Entonces \(N=Z-P=1\): una vuelta horaria alrededor de \(-1\).

**K=2:** \(s^2+s+6=0\), raíces \(-0.5\pm j2.398\): \(Z=0\). Entonces \(N=-1\): una vuelta antihoraria. El lazo es estable para \(K>1\).
- **Comprobación:** Por Routh sobre \(s^2+(K-1)s+3K=0\), se requiere \(K-1>0\) y \(3K>0\), es decir, \(K>1\). \(\checkmark\)

</details>

**Ejercicio 3 (Nivel 3 · Tipo Parcial)**

Para \(G_3(s)=\dfrac{1}{s(s+3)}\), diseña un adelanto con \(K_v\ge15\) y \(\text{MF}\ge50^\circ\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Diseño en frecuencia de un compensador de adelanto para cumplir \(K_v\) (ganancia DC) y margen de fase MF.
- **Mapa de la pregunta — TE PIDEN:** La ganancia \(K\) y el compensador de adelanto \(C(s)\).
**Ganancia para \(K_v=15\):**

\[
\begin{aligned}
K_v &= \lim_{s\to0}s\frac{K}{s(s+3)}=\frac{K}{3}=15 \implies K=45
\end{aligned}
\]

**MF actual.** Cruce: \(45/[\omega\sqrt{\omega^2+9}]=1 \implies \omega=6.381\). Fase \(-154.8^\circ\), MF \(=25.2^\circ\).

**Déficit:** \(50-25.2+5=29.8^\circ\).

\[
\begin{aligned}
\alpha &= \frac{1+\sin29.8^\circ}{1-\sin29.8^\circ}=2.976 \\
\omega_m &: \frac{45}{\omega\sqrt{\omega^2+9}}=0.580 \implies \omega_m=8.56 \\
T &= \frac{1}{8.56\sqrt{2.976}}=0.0677 \\
C(s) &= \frac{1+0.201s}{1+0.0677s}
\end{aligned}
\]

Verificación: fase del adelanto \(29.7^\circ\), fase de \(G\) \(-160.7^\circ\), total \(-131^\circ\): MF \(=49^\circ\), cercano a \(50^\circ\). \(K_v\) no cambia porque \(C(0)=1\).
- **Comprobación:** En \(\omega_m=8.56\,\text{rad/s}\), \(|KG_3(j\omega_m)C(j\omega_m)| = 0.580 \cdot \sqrt{2.976} = 1.00\), confirmando la nueva frecuencia de cruce. \(\checkmark\)

</details>

### Tema 2: Bloque B — Estado y método algebraico

#### Explicación

**Ejercicio 4 (Nivel 3 · Tipo Parcial)**

Para \(A=\begin{bmatrix}0&1\\-6&-5\end{bmatrix}\), \(C=\begin{bmatrix}c&1\end{bmatrix}\), halla los valores de \(c\) que hacen el sistema no observable.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio de rango completo de la matriz de observabilidad \(\mathcal{O}=\begin{bmatrix}C\\CA\end{bmatrix}\) (\(\det\mathcal{O}\neq 0\)).
- **Mapa de la pregunta — TE PIDEN:** Los valores de \(c\) que hacen el sistema no observable.
\[
\begin{aligned}
CA &= \begin{bmatrix}-6&c-5\end{bmatrix} \\
\mathcal O &= \begin{bmatrix}c&1\\-6&c-5\end{bmatrix} \\
\det\mathcal O &= c(c-5)+6 = c^2-5c+6=(c-2)(c-3)
\end{aligned}
\]

No observable para \(c=2\) y \(c=3\).
- **Comprobación:** Los autovalores de \(A\) son \(-2\) y \(-3\); cuando \(c=2\) o \(c=3\), la salida \(y=cx_1+x_2\) cancela exactamente el modo correspondiente. \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial · opcional — puente a Control 2)**

> **Nota:** la ubicación de polos y observadores en espacio de estados se desarrollan en [Control 2, módulos 6–7](/curso/control-2/6). Resuélvelo solo si tu plan de estudios incluye ese tema en Control 1.

Con \(A=\begin{bmatrix}0&1\\-6&-5\end{bmatrix}\), \(B=\begin{bmatrix}0\\1\end{bmatrix}\), \(C=\begin{bmatrix}1&0\end{bmatrix}\): coloca el controlador en \(-4\pm j4\), el observador en \(-16,-16\) y halla \(N\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Asignación de polos en espacio de estados para controlador (\(A-BK\)), observador (\(A-LC\)) y precompensación de referencia \(N=-1/[C(A-BK)^{-1}B]\).
- **Mapa de la pregunta — TE PIDEN:** \(K\), \(L\) y la ganancia de prealimentación \(N\).
**Controlador.** \((s+4)^2+16=s^2+8s+32\).

\[
\begin{aligned}
A-BK &= \begin{bmatrix}0&1\\-6-k_1&-5-k_2\end{bmatrix} \\
5+k_2 &= 8 \implies k_2=3 \\
6+k_1 &= 32 \implies k_1=26 \\
K &= \begin{bmatrix}26&3\end{bmatrix}
\end{aligned}
\]

**Observador.** \((s+16)^2=s^2+32s+256\).

\[
\begin{aligned}
A-LC &= \begin{bmatrix}-l_1&1\\-6-l_2&-5\end{bmatrix} \\
5+l_1 &= 32 \implies l_1=27 \\
5(27)+6+l_2 &= 256 \implies l_2=115 \\
L &= \begin{bmatrix}27\\115\end{bmatrix}
\end{aligned}
\]

**Ganancia de referencia.**

\[
\begin{aligned}
A-BK &= \begin{bmatrix}0&1\\-32&-8\end{bmatrix}, \qquad
-A+BK=\begin{bmatrix}0&-1\\32&8\end{bmatrix} \\
(-A+BK)^{-1} &= \frac{1}{32}\begin{bmatrix}8&1\\-32&0\end{bmatrix} \\
C(-A+BK)^{-1}B &= \frac{1}{32} \implies N=32
\end{aligned}
\]
- **Comprobación:** Los autovalores de \(A-BK\) son \(-4\pm j4\) y los de \(A-LC\) son \(-16,-16\); además, con \(N=32\) la ganancia DC en lazo cerrado es \(N\cdot \frac{1}{32}=1\). \(\checkmark\)

</details>

**Ejercicio 6 (Nivel 3 · Tipo Parcial)**

Para \(G=\dfrac{1}{s+1}\), diseña \(T_d=\dfrac{16}{s^2+4s+16}\) con uno y con dos parámetros. Compara el numerador.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Diseño algebraico por asignación polinomial (ecuación diofántica \(AP+BQ=D\)) en arquitecturas de uno y dos grados de libertad.
- **Mapa de la pregunta — TE PIDEN:** El diseño con uno y dos parámetros, comparando el numerador resultante.
**Un parámetro.** Se resuelve \(AP+BQ=D\) con \(P=s\). Para \(A=s+1\), \(B=1\), \(D=s^2+4s+16\):

\[
\begin{aligned}
s(s+1)+Q &= s^2+4s+16 \implies Q=3s+16 \\
C(s) &= \frac{3s+16}{s}
\end{aligned}
\]

El lazo queda \(T=(3s+16)/(s^2+4s+16)\): el cero en \(-5.33\) aumenta el sobrepico.

**Dos parámetros.** \(Q=16\), \(P=s\), \(R_c=3s+16\):

\[
\begin{aligned}
U &= \frac{16}{s}R-\frac{3s+16}{s}Y \\
T &= \frac{16}{s^2+4s+16}
\end{aligned}
\]

Sin cero en el numerador: la respuesta es la del modelo deseado. El integrador en \(P\) mantiene error cero ante escalón y rechazo de perturbaciones.
- **Comprobación:** En ambos casos \(T(0)=1\) (error nulo ante escalón) y el polinomio característico es \(s^2+4s+16\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), caps. 7–9; Nise, *Sistemas de control moderno*, caps. 10 y 12.

![Hoja de verificación conceptual para el bloque de espacio de estados, observabilidad y diseño algebraico](/content/figures/eng-editorial/c1-m20-guia-bloque-estado.svg)

#### Ejemplos

**Puente a la siguiente unidad**
Continúa ahora con el curso siguiente: [Control 2 — Módulo 0](/curso/control-2/0).

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: c1-20-mp
pregunta: Para un 2º orden con \(\zeta=0.6\), ¿cuál es el sobrepaso \(M_p\) en %?
respuesta: 9.5
unidad: %
tolerancia: 5%
pista: \(M_p=100\,e^{-\pi\zeta/\sqrt{1-\zeta^2}}\).
paso: El exponente es \(-\pi(0.6)/0.8=-2.356\).
paso: \(100\,e^{-2.356}=9.5\%\).
```
```practica
id: c1m20-estab
pregunta: ¿Qué condición debe cumplir el margen de fase (MF) de un sistema de fase mínima para ser estable en lazo cerrado?
opciones:
- MF < 0°
- MF = 0°
- [x] MF > 0° (en la práctica suele buscarse entre 45° y 60°)
- El margen de fase no afecta la estabilidad
pista: Un margen positivo indica distancia segura antes de alcanzar −180°.
paso: En el cruce de ganancia (0 dB), la fase debe estar por encima de −180°.
paso: Por eso se requiere MF > 0° para estabilidad y 45°–60° para buen amortiguamiento.
```

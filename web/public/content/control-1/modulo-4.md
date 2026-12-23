# Módulo 4: Circuitos y amplificadores operacionales

Vas a obtener funciones de transferencia de circuitos con impedancias en \(s\) y a construir acciones P, I y D con op-amps.

**Objetivo:** Obtener la función de transferencia de redes eléctricas RLC y filtros activos con amplificadores operacionales mediante impedancias en \(s\).

#### Problema de apertura
En un controlador analógico implementado con un op-amp inversor, conectas una resistencia en serie con un condensador en la realimentación. ¿Qué acción de control (P, I, D o PI) acabas de construir físicamente?

#### Marco teórico y modelo mental
Modelar redes eléctricas en el dominio \(s\) permite reemplazar derivadas e integrales por impedancias algebraicas \(Z_R=R\), \(Z_L=sL\) y \(Z_C=1/(sC)\). Con amplificadores operacionales ideales en realimentación negativa, la tierra virtual convierte las relaciones de impedancias en controladores analógicos P, I, D y PI.

**Vienes de:** [Módulo 3: Reducción de diagramas de bloques y regla de Mason](/curso/control-1/3).

**Sigues con:** [Módulo 5: Modelado de sistemas físicos](/curso/control-1/5).

### Tema 1: Impedancias de resistencia, bobina y condensador en \(s\)

Las leyes en el tiempo son

\[
\begin{aligned}
v_R &= Ri_R, \qquad v_L = L\frac{di_L}{dt}, \qquad i_C = C\frac{dv_C}{dt}
\end{aligned}
\]

Con condiciones iniciales nulas, derivar en el tiempo equivale a multiplicar por \(s\):

\[
\begin{aligned}
V_L(s) &= sL\,I_L(s) \implies Z_L = sL \\
I_C(s) &= sC\,V_C(s) \implies Z_C = \frac{1}{sC}
\end{aligned}
\]

Por eso, en el dominio \(s\), un circuito se resuelve como uno resistivo con números complejos:

\[
\begin{aligned}
Z_R = R, \qquad Z_L = sL, \qquad Z_C = \frac{1}{sC}
\end{aligned}
\]

**Comprobación física.** En continua (\(s=0\)), el inductor es un cortocircuito (\(Z_L=0\)) y el condensador un circuito abierto (\(Z_C\to\infty\)). En alta frecuencia ocurre al revés. Si tu resultado no cumple esos límites, está mal.

### Tema 2: Divisor de voltaje y circuitos pasivos

Para dos impedancias en serie, la misma corriente las atraviesa:

\[
\begin{aligned}
V_{out} &= V_{in}\frac{Z_2}{Z_1+Z_2}
\end{aligned}
\]

**RC pasa-bajos.** \(R\) en serie y \(C\) a la salida:

\[
\begin{aligned}
\frac{V_C}{V_i} &= \frac{\frac{1}{sC}}{R+\frac{1}{sC}} = \frac{1}{1+RCs}
\end{aligned}
\]

Polo en \(s=-1/(RC)\). La constante de tiempo \(\tau=RC\) fija la rapidez de carga.

**RLC serie con salida en el condensador.** \(R\), \(L\) y \(C\) en serie:

\[
\begin{aligned}
\frac{V_C}{V_i} &= \frac{\frac{1}{sC}}{R+sL+\frac{1}{sC}} = \frac{1}{LCs^2+RCs+1} \\
&= \frac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}, \qquad \omega_n=\frac{1}{\sqrt{LC}}, \quad 2\zeta\omega_n=\frac{R}{L}
\end{aligned}
\]

#### Ejercicio 1 (Nivel 1 · Básico)

Para \(R=1\,\text{k}\Omega\) y \(C=1\,\mu\text{F}\), halla el polo del RC pasa-bajos y su constante de tiempo.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
\tau &= RC = (10^3)(10^{-6}) = 10^{-3}\,\text{s} = 1\,\text{ms} \\
s &= -\frac{1}{RC} = -1000\,\text{rad/s}
\end{aligned}
\]
- **Comprobación:** El polo es real negativo (\(-1000\,\text{rad/s}\)) y en continua (\(s=0\)) el filtro tiene ganancia unitaria \(G(0)=1\).

</details>

### Tema 3: El op-amp inversor y la tierra virtual

Un op-amp ideal con realimentación negativa tiene ganancia infinita. Si la salida no satura, la única forma de que la entrada diferencial sea finita es que sea cero:

\[
\begin{aligned}
v_+ &= v_- \qquad (\text{cortocircuito virtual}) \\
i_+ &= i_- = 0 \qquad (\text{impedancia de entrada infinita})
\end{aligned}
\]

**Derivación de la ganancia.** Con \(v_+=0\), el nodo inversor queda a \(0\,\text{V}\) (tierra virtual). La corriente que llega por \(Z_1\) no puede entrar al op-amp, así que pasa por \(Z_2\):

\[
\begin{aligned}
\frac{V_i-0}{Z_1} + \frac{V_o-0}{Z_2} &= 0 \implies \frac{V_o}{V_i} = -\frac{Z_2}{Z_1}
\end{aligned}
\]

El signo menos viene de que la entrada está en el terminal inversor.

![Op-amp inversor con \(Z_1\) a la entrada y \(Z_2\) en la realimentación](/content/figures/control-1/opamp-inversor.svg)

### Tema 4: No inversor y acciones P, I, D

**No inversor.** La entrada va a \(v_+\) y la realimentación forma un divisor en \(v_-\):

\[
\begin{aligned}
v_- &= V_o\frac{Z_1}{Z_1+Z_2}, \qquad v_+=V_i \\
V_i &= V_o\frac{Z_1}{Z_1+Z_2} \implies \frac{V_o}{V_i} = 1+\frac{Z_2}{Z_1}
\end{aligned}
\]

**Proporcional (P).** \(Z_1=R_1\), \(Z_2=R_2\):

\[
\begin{aligned}
G_P &= -\frac{R_2}{R_1} = -K_p
\end{aligned}
\]

**Integral (I).** \(Z_2=\frac{1}{sC}\):

\[
\begin{aligned}
G_I &= -\frac{1}{R_1Cs} = -\frac{K_i}{s}, \qquad K_i=\frac{1}{R_1C}
\end{aligned}
\]

**Proporcional-integral (PI).** \(Z_2=R_2+\frac{1}{sC}\):

\[
\begin{aligned}
G_{PI} &= -\left(\frac{R_2}{R_1}+\frac{1}{R_1Cs}\right) = -\left(K_p+\frac{K_i}{s}\right)
\end{aligned}
\]

**Derivativo (D).** \(Z_1=R_1+\frac{1}{sC}\), \(Z_2=R_2\):

\[
\begin{aligned}
G_D &= -\frac{R_2}{R_1+\frac{1}{sC}} = -\frac{R_2Cs}{1+R_1Cs}
\end{aligned}
\]

Un derivador puro (\(R_1=0\)) amplifica ruido sin límite; por eso se agrega \(R_1\), que limita la ganancia en alta frecuencia.

**Ejemplo resuelto.** Diseña un PI con \(K_p=5\) y \(K_i=50\,\text{s}^{-1}\), usando \(R_1=10\,\text{k}\Omega\).

\[
\begin{aligned}
K_p &= \frac{R_2}{R_1} \implies R_2 = 5(10\,\text{k})=50\,\text{k}\Omega \\
K_i &= \frac{1}{R_1C} \implies C = \frac{1}{(10^4)(50)} = 2\,\mu\text{F} \\
G(s) &= -\left(5+\frac{50}{s}\right)
\end{aligned}
\]

#### Ejercicio 2 (Nivel 1 · Básico)

Halla \(G(s)\) del inversor con \(Z_1=2\,\text{k}\Omega\) y \(Z_2=20\,\text{k}\Omega\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
G &= -\frac{20\,\text{k}}{2\,\text{k}} = -10
\end{aligned}
\]
- **Comprobación:** La magnitud \(|G|=10\) es adimensional (\(\text{k}\Omega/\text{k}\Omega\)) y el signo negativo refleja la inversión de fase de \(180^\circ\).

</details>

#### Ejercicio 3 (Nivel 2 · Aplicación)

Obtén \(G(s)=V_C/V_i\) del RLC con \(R=10\,\Omega\), \(L=1\,\text{mH}\), \(C=1\,\mu\text{F}\). Indica \(\omega_n\) y \(\zeta\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Divisor de impedancias en el dominio \(s\) para un circuito RLC serie y comparación con la forma estándar \(\frac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
LC &= 10^{-9}, \qquad RC = 10^{-5} \\
G(s) &= \frac{1}{10^{-9}s^2+10^{-5}s+1} = \frac{10^9}{s^2+10^4s+10^9} \\
\omega_n &= \frac{1}{\sqrt{LC}} = 31623\,\text{rad/s} \\
2\zeta\omega_n &= 10^4 \implies \zeta = \frac{10^4}{2(31623)} = 0.158
\end{aligned}
\]
Subamortiguado: oscila con poco amortiguamiento.
- **Comprobación:** En continua (\(s=0\)), \(G(0)=1\) (el condensador es circuito abierto y la bobina cortocircuito), y \(\zeta<1\) confirma polos complejos conjugados.

</details>

#### Ejercicio 4 (Nivel 2 · Aplicación)

Diseña un derivador con \(R_2=100\,\text{k}\Omega\), \(C=1\,\mu\text{F}\) y \(R_1=1\,\text{k}\Omega\). ¿Qué ganancia tiene a \(1\,\text{kHz}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Ganancia del op-amp inversor \(G(s)=-Z_2(s)/Z_1(s)\) evaluada en régimen sinusoidal permanente \(s=j\omega\) con \(\omega=2\pi f\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
G(s) &= -\frac{R_2Cs}{1+R_1Cs} = -\frac{0.1s}{1+0.001s} \\
|G(j2\pi1000)| &= \frac{0.1(6283)}{\sqrt{1+(6.283)^2}} = \frac{628.3}{6.362} = 98.8
\end{aligned}
\]
A baja frecuencia se comporta como derivador; a alta, la ganancia se satura en \(R_2/R_1=100\).
- **Comprobación:** Como \(f=1\,\text{kHz}\) está muy por encima de la frecuencia de corte \(f_c = \frac{1}{2\pi R_1 C} \approx 159\,\text{Hz}\), la ganancia \(98.8\) ya está muy cerca de la asíntota \(R_2/R_1 = 100\). \(\checkmark\)

</details>

#### Ejercicio 5 (Nivel 3 · Tipo Parcial)

Dos etapas inversoras en cascada: \(A_1=-10\) y \(A_2=-5\). ¿Cuál es la ganancia total y el signo? ¿Por qué no se cancela la tierra virtual?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Conexión en cascada de dos etapas con impedancia de salida despreciable (op-amp ideal): la ganancia total es el producto \(A_{tot}=A_1 A_2\).
- **Mapa de la pregunta — TE DAN:** Dos etapas inversoras en cascada: \(A_1=-10\) y \(A_2=-5\). ¿Cuál es la ganancia total y el signo? ¿Por qué no se cancela la tierra virtual?
- **Mapa de la pregunta — TE PIDEN:** La ganancia total, el signo y la explicación física de las tierras virtuales.
\[
\begin{aligned}
A_{tot} &= (-10)(-5) = +50
\end{aligned}
\]

Cada etapa tiene su propia tierra virtual en su nodo de entrada. La segunda etapa recibe la salida de la primera y la invierte otra vez; el signo total es positivo y la ganancia se multiplica.
- **Comprobación:** Dos inversiones de \(180^\circ\) suman \(360^\circ\equiv 0^\circ\) (ganancia positiva), y la impedancia de salida ideal nula de la etapa 1 evita efecto de carga sobre la etapa 2.

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 3; Coughlin & Driscoll, *Amplificadores operacionales*, caps. 1–3.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: c1m4-inv
pregunta: Amplificador operacional inversor con \(R_f=100\ \text{k}\Omega\) y \(R_{in}=20\ \text{k}\Omega\). ¿Ganancia?
respuesta: -5
pista: Inversor: \(-R_f/R_{in}\).
solucion: \(-100/20=-5\).
```

```practica
id: c1m4-ideal
pregunta: En un op-amp ideal realimentado, ¿qué se cumple?
opciones:
- [x] No entra corriente por las entradas y \(v_+=v_-\)
- La salida siempre satura
- La ganancia es exactamente 1
- Entra toda la corriente por la entrada +
pista: Son las dos reglas de oro.
solucion: Corriente de entrada nula y tensión igual entre + y -.
```

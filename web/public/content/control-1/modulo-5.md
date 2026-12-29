# Módulo 5: Modelado de sistemas físicos

Vas a obtener funciones de transferencia de sistemas mecánicos, eléctricos, térmicos e hidráulicos a partir de sus leyes, y a reconocer cuándo dos sistemas son el mismo modelo.

**Objetivo:** Escribir ecuaciones diferenciales y funciones de transferencia de sistemas mecánicos traslacionales, rotacionales y electromecánicos acoplados.

#### Problema de apertura
Un servo motor mueve un brazo robótico a través de una caja reductora de relación \(N\). ¿Cómo se refleja la inercia de la carga en el eje del motor cuando diseñas el lazo eléctrico?

#### Marco teórico y modelo mental
Las leyes de conservación (Newton para traslación y rotación, Kirchhoff para circuitos, balance de energía para sistemas térmicos y balance de masa para hidráulicos) producen ecuaciones diferenciales análogas. Esto permite obtener \(G(s)\) de plantas reales y acoplar dominios, como la parte eléctrica y mecánica de un motor DC.

**Vienes de:** [Módulo 4: Circuitos y amplificadores operacionales](/curso/control-1/4).

**Sigues con:** [Módulo 6: Linealización](/curso/control-1/6).

**Diagrama del tema:**

![Proceso de modelado físico desde leyes de Newton y Kirchhoff hasta G(s)](/content/figures/eng-editorial/c1-m5-modelado-fisico.svg)

### Antes de empezar: el problema en palabras y los símbolos

Modelar es escribir en una ecuación lo que cada parte del sistema empuja, frena o guarda. No hace falta saber control todavía: solo física. Haz siempre tres preguntas: **¿qué entra?, ¿qué se pierde?, ¿qué se acumula?** Lo que entra menos lo que se pierde es lo que se acumula.

| Sistema | Entra | Se pierde | Se acumula en |
|---|---|---|---|
| Carro | Fuerza | Fricción \(b\dot x\) | Velocidad (masa) |
| Tanque | Caudal | Lo que sale por abajo | Nivel (área) |
| Horno | Calor | Lo que escapa por las paredes | Temperatura (masa térmica) |
| Motor | Tensión | Resistencia y fricción | Giro (inercia) |

### Tema 1: Mecánico de traslación

#### Explicación

Para una masa \(m\) sobre un resorte \(k\) y un amortiguador \(b\), la segunda ley de Newton da

\[
\begin{aligned}
m\ddot x &= F(t)-b\dot x-kx \\
m\ddot x+b\dot x+kx &= F(t)
\end{aligned}
\]

Con condiciones iniciales nulas y \(X(s)\), \(F(s)\):

\[
\begin{aligned}
(ms^2+bs+k)X(s) &= F(s) \implies \frac{X}{F} = \frac{1}{ms^2+bs+k}
\end{aligned}
\]

Forma estándar: \(\omega_n=\sqrt{k/m}\), \(2\zeta\omega_n=b/m\).

![Sistema mecánico traslacional masa-resorte-amortiguador con diagrama de cuerpo libre y G(s) = 1/(ms² + bs + k)](/content/figures/eng-editorial/c1-m5-masa-resorte-amortiguador.svg)

#### Ejemplos

**Ejemplo resuelto.** Suspensión con \(m=250\,\text{kg}\), \(b=1000\,\text{N·s/m}\), \(k=25000\,\text{N/m}\).

\[
\begin{aligned}
\omega_n &= \sqrt{\frac{25000}{250}} = 10\,\text{rad/s} \\
\zeta &= \frac{b}{2m\omega_n} = \frac{1000}{2(250)(10)} = 0.2 \\
M_p &= e^{-\pi(0.2)/\sqrt{1-0.04}} = e^{-0.641} = 0.527 = 52.7\%
\end{aligned}
\]

Un bache produce un rebote del 52.7%: suspensión blanda y subamortiguada.

**Ejercicio 1 (Nivel 1 · Básico)**

Para \(m=2\,\text{kg}\), \(b=4\,\text{N·s/m}\), \(k=20\,\text{N/m}\), halla \(\omega_n\) y \(\zeta\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
\omega_n &= \sqrt{\frac{20}{2}} = 3.162\,\text{rad/s} \\
\zeta &= \frac{4}{2(2)(3.162)} = 0.316
\end{aligned}
\]
- **Comprobación:** Los coeficientes \(m=2, b=4, k=20\) son positivos (estable) y \(0<\zeta<1\) indica respuesta subamortiguada.

</details>

### Tema 2: Mecánico de rotación

#### Explicación

Un sistema mecánico rotacional se modela con la misma estructura que uno traslacional, cambiando masa por momento de inercia \(J\), desplazamiento por ángulo \(\theta\) y fuerza por par \(\tau\). Aplicar la segunda ley de Newton rotacional produce una ecuación diferencial de segundo orden cuya función de transferencia relaciona \(\Theta(s)\) con \(T(s)\).

Para un eje con inercia \(J\), fricción viscosa \(b\) y resorte torsional \(k\):

\[
\begin{aligned}
J\ddot\theta+b\dot\theta+k\theta &= \tau(t) \\
\frac{\Theta(s)}{T(s)} &= \frac{1}{Js^2+bs+k}
\end{aligned}
\]

![Sistema mecánico rotacional con inercia J, fricción viscosa B y rigidez torsional K con función de transferencia Θ(s)/τ(s)](/content/figures/eng-editorial/c1-m5-mecanico-rotacion.svg)

#### Ejemplos

La estructura es idéntica a la traslación: cambian los nombres, no la matemática.

#### Comprueba que funciona

```practica
id: ap-control-1-5-2
pregunta: Un rotor con \(J=2\) y fricción \(B=4\) cumple \(J\dot\omega+B\omega=T\). ¿Cuál es su constante de tiempo?
respuesta: 0,5
unidad: s
tolerancia: 1%
pista: Divide la ecuación entre \(B\) para llegar a la forma \(\tau\dot\omega+\omega\).
solucion: \(\tau=J/B=2/4=0{,}5\) s.
paso: Divide la ecuación entre \(B\) para llegar a la forma \(\tau\dot\omega+\omega\).
paso: \(\tau=J/B=2/4=0{,}5\) s.
```

### Tema 3: Motor DC

#### Explicación

Dos ecuaciones acopladas: la eléctrica y la mecánica.

\[
\begin{aligned}
v &= Ri+L\frac{di}{dt}+e, \qquad e=K_b\omega \\
J\frac{d\omega}{dt} &= K_t i-b\omega
\end{aligned}
\]

**Derivación de \(\Omega/V\).** En Laplace, con condiciones iniciales nulas:

\[
\begin{aligned}
V &= (Ls+R)I+K_b\Omega \\
(K_t)I &= (Js+b)\Omega \implies I=\frac{Js+b}{K_t}\Omega
\end{aligned}
\]

Sustituyendo \(I\):

\[
\begin{aligned}
V &= \left[\frac{(Ls+R)(Js+b)}{K_t}+K_b\right]\Omega \\
\frac{\Omega}{V} &= \frac{K_t}{(Ls+R)(Js+b)+K_tK_b}
\end{aligned}
\]

El término \(K_tK_b\) es la **fuerza contraelectromotriz**: frena el motor cuando gira y aparece naturalmente del acople, no se agrega a mano.

**Versión simplificada** (inductancia despreciable, \(L\approx0\)):

\[
\begin{aligned}
\frac{\Omega}{V} &= \frac{K_t}{R(Js+b)+K_tK_b} = \frac{K}{Ts+1}
\end{aligned}
\]

![Diagrama de bloques acoplado del motor DC controlado por armadura con parte eléctrica, constante de par Kt y fuerza contraelectromotriz Kb](/content/figures/eng-editorial/c1-m5-motor-dc-bloques.svg)

#### Ejemplos

**Ejemplo resuelto.** \(R=1\,\Omega\), \(L=0.01\,\text{H}\), \(J=0.01\), \(b=0.1\), \(K_t=K_b=0.1\).

\[
\begin{aligned}
(Ls+R)(Js+b) &= (0.01s+1)(0.01s+0.1) = 10^{-4}s^2+0.011s+0.1 \\
K_tK_b &= 0.01 \\
\frac{\Omega}{V} &= \frac{0.1}{10^{-4}s^2+0.011s+0.11} = \frac{1000}{s^2+110s+1100}
\end{aligned}
\]

\(\omega_n=\sqrt{1100}=33.17\,\text{rad/s}\), \(\zeta=110/(2\cdot33.17)=1.66\): el motor es **sobreamortiguado**. Ganancia de continua: \(1000/1100=0.909\,\text{rad/s per V}\).

**Ejercicio 2 (Nivel 1 · Básico)**

¿Qué pasa con \(\Omega/V\) en continua (\(s=0\))?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Evaluación en estado estacionario (\(s=0\)) de la función de transferencia electromecánica del motor DC.
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\frac{\Omega}{V}(0) &= \frac{K_t}{Rb+K_tK_b}
\end{aligned}
\]
En continua el motor gira a velocidad proporcional al voltaje, limitada por la fricción y la contraelectromotriz.
- **Comprobación:** Si \(b\to 0\), la velocidad tiende a \(V/K_b\) (el voltaje iguala a la fuerza contraelectromotriz \(e=K_b\omega\)). \(\checkmark\)

</details>

**Ejercicio 3 (Nivel 2 · Aplicación)**

Con los datos del ejemplo, ¿qué ganancia de continua tendría el motor si \(b=0\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Sustitución de \(b=0\) en la ganancia DC \(\frac{\Omega}{V}(0)=\frac{K_t}{Rb+K_tK_b}\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\frac{\Omega}{V}(0) &= \frac{0.1}{0+0.01} = 10\,\text{rad/s por V}
\end{aligned}
\]
Sin fricción, la única limitación es la contraelectromotriz; la velocidad de continua sería mucho mayor (y el modelo más idealizado).
- **Comprobación:** Coincide con \(1/K_b = 1/0.1 = 10\,\text{rad/s por V}\), pues sin par de carga ni fricción la corriente en régimen permanente es cero. \(\checkmark\)

</details>

### Tema 4: Sistemas térmicos e hidráulicos

#### Explicación

**Térmico.** Balance de energía: calor que entra menos calor que sale.

\[
\begin{aligned}
C_t\frac{dT}{dt} &= q_{in}-\frac{T-T_a}{R_t} \\
\frac{T(s)}{Q_{in}(s)} &= \frac{R_t}{R_tC_t s+1}
\end{aligned}
\]

\(\tau=R_tC_t\): masa térmica por resistencia térmica. Es un primer orden.

**Hidráulico (tanque).** Con área \(A\), entrada \(q_{in}\) y salida por válvula \(q_{out}=h/R\):

\[
\begin{aligned}
A\frac{dh}{dt} &= q_{in}-\frac{h}{R} \\
\frac{H(s)}{Q_{in}(s)} &= \frac{R}{RAs+1}
\end{aligned}
\]

\(\tau=RA\). Cuanto más grande el tanque o más estrecha la salida, más lento responde.

![Modelos de primer orden para un sistema térmico (capacitancia y resistencia térmica) y un tanque hidráulico lineal](/content/figures/eng-editorial/c1-m5-termico-hidraulico.svg)

#### Ejemplos

**Ejemplo resuelto.** Tanque con \(A=2\,\text{m}^2\), \(R=0.5\,\text{s/m}^2\).

\[
\begin{aligned}
\tau &= RA = (0.5)(2) = 1\,\text{s}, \qquad G(s)=\frac{0.5}{s+1}
\end{aligned}
\]

Ante un escalón de \(0.2\,\text{m}^3/\text{s}\), el nivel final es \(0.5(0.2)=0.1\,\text{m}\).

**Ejercicio 4 (Nivel 2 · Aplicación)**

Un horno tiene \(R_t=0.02\,\text{K/W}\) y \(C_t=5000\,\text{J/K}\). Halla \(\tau\) y el valor final ante \(1000\,\text{W}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Modelo térmico de primer orden \(\frac{T(s)}{Q_{in}(s)}=\frac{R_t}{R_t C_t s + 1}\), con constante de tiempo \(\tau=R_t C_t\) y ganancia estática \(R_t\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\tau &= R_tC_t = (0.02)(5000) = 100\,\text{s} \\
\Delta T_{\infty} &= R_t(1000) = 20\,\text{K}
\end{aligned}
\]
Tarda unos \(300\,\text{s}\) (\(3\tau\)) en llegar al 95% del aumento de \(20\,\text{K}\).
- **Comprobación:** Análisis dimensional: \((\text{K/W})(\text{J/K}) = \text{J/W} = \text{s}\) para \(\tau\), y \((\text{K/W})\cdot \text{W} = \text{K}\) para \(\Delta T_\infty\). \(\checkmark\)

</details>

### Tema 5: Analogías entre dominios

#### Explicación

| Concepto | Eléctrico | Mecánico traslación | Térmico | Hidráulico |
|---|---|---|---|---|
| Variable de flujo | Corriente \(i\) | Fuerza \(F\) | Calor \(q\) | Caudal \(q\) |
| Variable de esfuerzo | Voltaje \(v\) | Velocidad \(\dot x\) | Temperatura \(T\) | Nivel \(h\) |
| Almacenamiento | \(C\), \(L\) | \(m\), \(1/k\) | \(C_t\) | \(A\) |
| Disipación | \(R\) | \(1/b\) | \(R_t\) | \(R\) |

Cada columna se lee en el mismo orden: \(C\) hace el papel de \(m\) y \(L\) el de \(1/k\). Esta es la analogía **fuerza-corriente** (la fuerza se comporta como la corriente). Sale de comparar \(i = v/R\) con \(F = b\,\dot x\): como \(\dot x\) está en el lugar de \(v\), la resistencia equivale a \(1/b\).

Muchos libros usan también la analogía **fuerza-tensión** (la fuerza se comporta como el voltaje): entonces \(m \leftrightarrow L\), \(k \leftrightarrow 1/C\) y \(b \leftrightarrow R\). Las dos son correctas; antes de responder un ejercicio, mira cuál te piden.

La analogía permite reutilizar la intuición: un tanque grande es un condensador grande; una válvula estrecha es una resistencia grande.

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un motor DC tiene \(R=2\,\Omega\), \(L=0\), \(J=0.02\), \(b=0.02\), \(K_t=K_b=0.5\). Halla \(\Omega/V\), \(\tau\) y la ganancia de continua.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Modelo de motor DC con inductancia despreciable (\(L\approx 0\)): \(\frac{\Omega}{V}=\frac{K_t}{R(Js+b)+K_t K_b}\), que se reduce a un sistema de primer orden.
- **Mapa de la pregunta — TE PIDEN:** La función de transferencia, la constante de tiempo \(\tau\) y \(G(0)\).
\[
\begin{aligned}
\frac{\Omega}{V} &= \frac{0.5}{2(0.02s+0.02)+0.25} = \frac{0.5}{0.04s+0.29} \\
&= \frac{12.5}{s+7.25} \implies \tau = \frac{1}{7.25} = 0.138\,\text{s} \\
G(0) &= \frac{12.5}{7.25} = 1.724\,\text{rad/s por V}
\end{aligned}
\]
- **Comprobación:** El polo en \(s=-7.25\) es real negativo (estable) y \(G(0)=0.5/(0.04+0.25)=0.5/0.29\approx 1.724\) coincide con el límite DC. \(\checkmark\)

</details>

![Tabla visual de analogías entre variables de esfuerzo, flujo, resistencia y almacenamiento en dominios eléctrico, mecánico, térmico e hidráulico](/content/figures/eng-editorial/c1-m5-analogias-dominios.svg)

#### Ejemplos

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 3; Nise, *Sistemas de control moderno*, Cap. 2.

## Taller 5: ¿Se puede ignorar la bobina del motor?

> **Qué vas a resolver:** el motor del Tema 3, primero completo y después sin inductancia. Mides cuánto se equivoca el modelo sencillo y cuándo está permitido usarlo.

### Paso 1. El modelo completo

Con \(R=1\), \(L=0.01\), \(J=0.01\), \(b=0.1\) y \(K_t=K_b=0.1\), el Tema 3 dio \(\frac{\Omega}{V} = \frac{1000}{s^2+110s+1100}\). Sus polos son \(\frac{-110\pm\sqrt{12100-4400}}{2}\): \(-11.1\) y \(-98.9\).

### Paso 2. El modelo sencillo

Con \(L=0\): \(\frac{K_t}{R(Js+b)+K_tK_b} = \frac{0.1}{0.01s+0.11} = \frac{10}{s+11}\). Un solo polo, en −11.

### Paso 3. ¿Cuándo vale?

El polo eléctrico (−98.9) es casi 9 veces más rápido que el mecánico (−11.1). La corriente se acomoda antes de que el eje alcance a moverse. Si \(L\) fuera diez veces mayor, los polos se acercarían y el atajo dejaría de servir.

### Paso 4. Compruébalo

`taller5.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

R, J, b, K = 1.0, 0.01, 0.1, 0.1
t = np.linspace(0, 0.8, 801)
_, simple = step(lti([K], [R * J, R * b + K * K]), T=t)
for L in (0.01, 0.1):
    G = lti([K], np.polymul([L, R], [J, b]) + [0, 0, K * K])
    _, w = step(G, T=t)
    print(f"L = {L}: polos {np.round(G.poles, 1)}   valor final {w[-1]:.3f}   error máximo del modelo simple {100 * abs(w - simple).max() / w[-1]:.0f} %")
    plt.plot(t, w, label=f"completo, L = {L}")
plt.plot(t, simple, "k--", label="sin bobina")
plt.xlabel("tiempo (s)")
plt.ylabel("velocidad (rad/s)")
plt.legend()
plt.savefig("m5-motor.png")
```

```bash
python3 taller5.py
```

```salida
L = 0.01: polos [-98.9 -11.1]   valor final 0.909   error máximo del modelo simple 8 %
L = 0.1: polos [-10.+3.2j -10.-3.2j]   valor final 0.909   error máximo del modelo simple 38 %
```

![Con bobina pequeña los dos modelos casi coinciden; con una diez veces mayor el motor oscila y el modelo sencillo falla](./figures/m5-motor.png)

Con la bobina grande los polos son complejos: el motor **se pasa** y regresa. El modelo sencillo no puede mostrar eso, porque con un solo polo nunca hay oscilación.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Ganancia 1.0 en vez de 0.909 | Olvidaste \(K_tK_b\) | El motor genera su propia tensión al girar: \(\frac{0.1}{0.1+0.01}\). |
| Polo positivo | Sumaste la fuerza contraelectromotriz | Se opone: \(V = RI + L\dot I + K_b\omega\). |
| Unidades que no cuadran | \(J\) en g·cm² o velocidad en rpm | Pasa todo a kg·m² y rad/s antes de empezar. |

## Autoevaluación interactiva

```practica
id: c1m5-wn
pregunta: Masa-resorte con \(k=8\ \text{N/m}\) y \(m=2\ \text{kg}\). Frecuencia natural \(\omega_n=\sqrt{k/m}\)?
respuesta: 2
unidad: rad/s
pista: \(\omega_n=\sqrt{k/m}\).
solucion: \(\sqrt{8/2}=\sqrt4=2\ \text{rad/s}\).
paso: \(\sqrt{8/2}=\sqrt4=2\ \text{rad/s}\).
paso: Resultado comprobado: 2.
```

```practica
id: c1m5-analog
pregunta: En la analogía fuerza-tensión, ¿a qué equivale la masa?
opciones:
- [x] A una inductancia
- A una resistencia
- A una fuente de tensión
- A un interruptor
pista: La masa almacena energía cinética, como el inductor la magnética.
solucion: Masa ↔ inductancia; resorte ↔ 1/C; amortiguador ↔ resistencia.
paso: Masa ↔ inductancia; resorte ↔ 1/C; amortiguador ↔ resistencia.
paso: Verifica unidades y consistencia del resultado.
```

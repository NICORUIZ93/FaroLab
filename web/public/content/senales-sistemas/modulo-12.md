# Módulo 12: Puente a Ogata: modelado de sistemas físicos y diagramas de bloques

**Vienes de:** [Señales y Sistemas, módulo 11](/curso/senales-sistemas/11) — completaste toda la base matemática, de circuitos y de transformadas.
**Necesitas:** EDO de 2.º orden ([Cálculo, capítulo 7](/curso/calculo/7)) y Laplace ([Módulo 8](/curso/senales-sistemas/8)).
**Al terminar podrás:**
- Deducir la función de transferencia de sistemas mecánicos (masa-resorte-amortiguador) y motores DC.
- **Deducir la fórmula de realimentación negativa** \(\frac{Y(s)}{R(s)} = \frac{G(s)}{1 + G(s)H(s)}\).
- Entrar directamente a [Control 1 (Ogata), módulo 0](/curso/control-1/0) con agilidad total.

### Antes de empezar: el problema en palabras y los símbolos

Un carro con su suspensión, un motor y un circuito RLC parecen no tener nada en común. Escritos en \(s\) son **la misma ecuación con otros nombres**. Por eso Control 1 puede hablar de «la planta» sin decir qué es. Este módulo te enseña a pasar de un objeto físico a \(G(s)\), y a cerrar un lazo.

| Mecánico | Eléctrico (RLC serie) | Qué hacen |
|---|---|---|
| Masa \(m\) | Bobina \(L\) | Se resisten a cambiar de velocidad (o de corriente) |
| Fricción \(b\) | Resistencia \(R\) | Gastan energía |
| Resorte \(k\) | \(1/C\) | Guardan energía y la devuelven |

### Tema 1: Sistemas mecánicos, motor DC y lazo cerrado deducido · Experto · 45 min

#### Explicación

**Problema de apertura**
Estás a un paso de Ogata: modela un sistema mecánico y deduce la fórmula universal de realimentación negativa \(Y/R = G/(1 + GH)\).

1. **Sistema masa-resorte-amortiguador:** por la segunda ley de Newton (\(\sum F = m\ddot{x}\)), la fuerza externa \(f(t)\) vence la inercia, la fricción viscosa \(b\dot{x}\) y el resorte \(kx\): \(m\ddot{x} + b\dot{x} + kx = f(t)\). Con Laplace (reposo inicial):

\[
\boxed{\,\frac{X(s)}{F(s)} = \frac{1}{m s^2 + b s + k}\,}
\]

2. **Diagrama de bloques con realimentación negativa:** observa las señales en el sumador de la figura: \(E(s) = R(s) - H(s)Y(s)\) y \(Y(s) = G(s)E(s)\). Sustituyendo \(E(s)\):

\[
\begin{aligned}
Y(s) &= G(s)\bigl[R(s) - H(s)Y(s)\bigr] \\
Y(s)\bigl[1 + G(s)H(s)\bigr] &= G(s)R(s) \implies \boxed{\,\frac{Y(s)}{R(s)} = \frac{G(s)}{1 + G(s)H(s)}\,}
\end{aligned}
\]

![Lazo cerrado canónico con realimentación negativa](/content/figures/senales/s12-lazo-cerrado.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Sistemas mecánicos, motor DC y lazo cerrado deducido)**

**Ejemplo.** Sistema masa-resorte-amortiguador \(m\ddot{x}+b\dot{x}+kx=F(t)\). En el dominio \(s\) (condiciones iniciales nulas):
- \((ms^2+bs+k)X(s)=F(s)\Rightarrow H(s)=\dfrac{X(s)}{F(s)}=\dfrac{1}{ms^2+bs+k}\).
- Es un sistema de segundo orden; sus polos (raíces de \(ms^2+bs+k\)) fijan la frecuencia natural \(\omega_n=\sqrt{k/m}\) y el amortiguamiento. Este \(H(s)\) es la puerta de entrada a Control 1 (Ogata).

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-12-1
pregunta: Una masa de 1 kg con \(b=6\) y \(k=25\) recibe una fuerza escalón de 50 N. ¿Cuál es el desplazamiento final?
respuesta: 2
unidad: m
tolerancia: 1%
pista: En reposo final las derivadas son cero.
solucion: \(kx=F\), así que \(x=50/25=2\) m.
paso: En reposo final las derivadas son cero.
paso: \(kx=F\), así que \(x=50/25=2\) m.
```

### Tema 2: Simulacro integrador y paso a Control 1 (Ogata) · Experto · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Examen · Mecánica)**

![Masa-resorte-amortiguador](/content/figures/senales/senales-sistemas-m12-fig2-611.svg)

Un sistema tiene \(m = 2\,\text{kg}, b = 6\,\text{N}\cdot\text{s/m}, k = 8\,\text{N/m}\). Halla \(X(s)/F(s)\) y sus polos.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(G(s) = \frac{1}{2s^2 + 6s + 8} = \frac{0.5}{s^2 + 3s + 4}\). Polos en \(s = \mathbf{-1.5 \pm j1.323}\).

</details>

**Ejercicio 2 (Examen · Bloques)**

![Reducción de lazo cerrado](/content/figures/senales/senales-sistemas-m12-fig3-611.svg)

En el lazo cerrado de la figura, \(G(s) = \dfrac{10}{s(s+2)}\) y \(H(s) = 1\) (realimentación unitaria). Halla \(T(s) = Y(s)/R(s)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[T(s) = \frac{\frac{10}{s(s+2)}}{1 + \frac{10}{s(s+2)}} = \mathbf{\frac{10}{s^2 + 2s + 10}}\]

</details>

**Ejercicio 3 (Examen · Motor DC)**

![Modelo eléctrico-mecánico](/content/figures/senales/senales-sistemas-m12-fig4-611.svg)

Un motor DC tiene \(V_a = I_a R_a + K_e\omega\) y par \(\tau = K_t I_a = J\dot{\omega} + b\omega\) (con \(L_a \approx 0\)). Despeja \(\Omega(s)/V_a(s)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Acoplamiento electromecánico de un motor DC (fuerza contraelectromotriz \(K_e \omega\) y par \(K_t I_a\)) y Transformada de Laplace con condiciones iniciales nulas (\(\dot{\omega} \leftrightarrow s\Omega(s)\)).
- **Desarrollo paso a paso:** Sustituyendo \(I_a = (V_a - K_e\omega)/R_a\): \((Js + b + \frac{K_t K_e}{R_a})\Omega(s) = \frac{K_t}{R_a}V_a(s) \implies \mathbf{\frac{\Omega(s)}{V_a(s)} = \frac{K_t}{R_a(Js + b) + K_t K_e}}\).
- **Comprobación:** En régimen permanente (\(s = 0\)), si no hay fricción (\(b = 0\)), \(\frac{\omega}{V_a} = \frac{1}{K_e}\) (velocidad en vacío donde \(K_e \omega = V_a\)); además el polo \(s = -\frac{R_a b + K_t K_e}{R_a J} < 0\) garantiza estabilidad.

</details>

**Ejercicio 4 (Examen · Analogías)**

![Analogía fuerza-voltaje](/content/figures/senales/senales-sistemas-m12-fig5-611.svg)

En la analogía fuerza-voltaje entre sistema mecánico y circuito RLC serie, ¿a qué elemento eléctrico equivalen la masa \(m\), la fricción \(b\) y el resorte \(k\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(m \leftrightarrow L\) (inductor), \(b \leftrightarrow R\) (resistor), \(k \leftrightarrow 1/C\) (inverso de capacitancia).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice el efecto sobre la salida si la ganancia del lazo abierto \(GH \gg 1\).

<details>
<summary>Comprobar predicción</summary>

\(Y/R \approx 1/H\) (independiente de perturbaciones de \(G\)).

</details>

**Detecta el error**

Un compañero usó \(\frac{G}{1 - GH}\) para un lazo con realimentación negativa. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Sigue las señales: \(E = R-HY\) y \(Y = GE\). Entonces \(Y = GR-GHY\), \(Y(1+GH) = GR\) y \(\frac YR = \frac{G}{1+GH}\). El menos del sumador se vuelve más al pasar al otro lado.

</details>

## Taller 12: Del amortiguador al lazo cerrado

> **Qué vas a resolver:** modelas una masa de 2 kg con resorte y fricción, encuentras el circuito que se comporta igual, y cierras el lazo para que llegue a donde quieres. Es el puente completo a Control 1.

### Paso 1. Las fuerzas

Sobre la masa actúan tu fuerza \(f\), el freno \(-b\dot x\) y el resorte \(-kx\). Newton: \(2\ddot x = f - 6\dot x - 8x\). En \(s\), con todo en reposo:

\[
G(s) = \frac{X}{F} = \frac{1}{2s^2+6s+8} = \frac{0{,}5}{s^2+3s+4}
\]

Comparando con \(s^2+2\zeta\omega_n s+\omega_n^2\): \(\omega_n = \sqrt4 = 2\) rad/s y \(\zeta = \frac{3}{2\cdot2} = 0{,}75\).

### Paso 2. Su gemelo eléctrico

Un RLC serie con \(L=2\), \(R=6\) y \(\frac1C=8\) (\(C = 0{,}125\) F) cumple \(2\ddot q+6\dot q+8q = v\). Es la misma ecuación con la carga \(q\) en el lugar de la posición.

### Paso 3. Cerrar el lazo

Mides la posición y empujas en proporción al error: \(f = K(r-x)\). La fórmula \(\frac{G}{1+GH}\) da:

\[
\frac{X}{R} = \frac{K\cdot0{,}5}{s^2+3s+4+0{,}5K}
\]

En reposo (\(s=0\)) llega a \(\frac{0{,}5K}{4+0{,}5K}\). Con \(K=8\) llega a 0,5: la mitad de lo pedido. Con \(K=72\), a 0,9. Nunca a 1, porque sin error no habría fuerza que sostenga el resorte. En Control 1 lo arreglas con un integrador.

### Paso 4. Compruébalo

`taller12.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

t = np.linspace(0, 5, 1000)
_, x = step(lti([1], [2, 6, 8]), T=t)
_, q = step(lti([1 / 2], [1, 6 / 2, 1 / (2 * 0.125)]), T=t)
print("masa y circuito dan lo mismo:", np.allclose(x, q))

for K in (8, 72):
    _, y = step(lti([0.5 * K], [1, 3, 4 + 0.5 * K]), T=t)
    print(f"K = {K:2d}: llega a {y[-1]:.3f} (a mano {0.5 * K / (4 + 0.5 * K):.3f}), sobrepico {100 * (y.max() / y[-1] - 1):.0f} %")
    plt.plot(t, y, label=f"K = {K}")
plt.axhline(1, color="gray", ls=":", label="lo que pediste")
plt.xlabel("tiempo (s)")
plt.ylabel("posición")
plt.legend()
plt.savefig("m12-lazo.png")
```

```bash
python3 taller12.py
```

```salida
masa y circuito dan lo mismo: True
K =  8: llega a 0.500 (a mano 0.500), sobrepico 14 %
K = 72: llega a 0.900 (a mano 0.900), sobrepico 46 %
```

![Con más ganancia se acerca a la referencia pero oscila más](./figures/m12-lazo.png)

Ahí está el dilema de todo Control 1 en una gráfica: subir la ganancia reduce el error y aumenta la oscilación.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\omega_n = \sqrt8\) | No dividiste entre la masa | El coeficiente de \(s^2\) debe ser 1: divide todo entre 2. |
| Denominador \(4 - 0{,}5K\) | Usaste \(1-GH\) | Realimentación negativa: \(1+GH\). |
| Llega a 8 con \(K=8\) | Confundiste la ganancia con el valor final | Evalúa el lazo cerrado en \(s=0\). |

## Resumen de fórmulas
Ya tienes toda la base matemática, física, de circuitos y de transformadas. Continúa ahora con el curso principal: [Control 1 (Ogata), módulo 0: Cómo estudiar Control 1](/curso/control-1/0).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Caps. 2–3.

**Procedimiento y ejemplo resuelto paso a paso (Simulacro integrador y paso a Control 1 (Ogata))**

**Ejemplo integrador.** Dado \(H(s)=\dfrac{1}{s^2+3s+2}\): factoriza el denominador \((s+1)(s+2)\), identifica **polos** en \(-1\) y \(-2\) (ambos con parte real negativa → **estable**), y antitransforma la respuesta al impulso \(h(t)=(e^{-t}-e^{-2t})u(t)\). Con esto pasas a Control 1: el mismo \(H(s)\) se analiza con lugar de raíces y Bode (Ogata).

## Autoevaluación del capítulo

```practica
id: ss-bloques
pregunta: Dos bloques en cascada con funciones de transferencia \(H_1=2\) y \(H_2=3\). ¿La función de transferencia total?
respuesta: 6
unidad: 
tolerancia: 1%
pista: En cascada se multiplican.
solucion: \(H=H_1 H_2=2\cdot3=6\).
paso: \(H=H_1 H_2=2\cdot3=6\).
paso: Resultado comprobado: 6.
```
```practica
id: ss12-paralelo
pregunta: Si dos bloques con funciones de transferencia G₁(s) = 3 y G₂(s) = 5 se conectan en paralelo sumando sus salidas, ¿cuál es la transferencia equivalente?
respuesta: 8
tolerancia: 0
pista: En paralelo, las ramas comparten entrada y sus salidas se suman.
paso: La transferencia equivalente en paralelo es G_eq = G₁ + G₂.
paso: G_eq = 3 + 5 = 8.
```

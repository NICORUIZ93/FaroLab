# Módulo 12: Puente a Ogata: modelado de sistemas físicos y diagramas de bloques

**Vienes de:** [Señales y Sistemas, módulo 11](/curso/senales-sistemas/11) — completaste toda la base matemática, de circuitos y de transformadas.
**Necesitas:** EDO de 2.º orden ([Cálculo, capítulo 7](/curso/calculo/7)) y Laplace ([Módulo 8](/curso/senales-sistemas/8)).
**Al terminar podrás:**
- Deducir la función de transferencia de sistemas mecánicos (masa-resorte-amortiguador) y motores DC.
- **Deducir la fórmula de realimentación negativa** \(\frac{Y(s)}{R(s)} = \frac{G(s)}{1 + G(s)H(s)}\).
- Entrar directamente a [Control 1 (Ogata), módulo 0](/curso/control-1/0) con agilidad total.

### Tema 1: Sistemas mecánicos, motor DC y lazo cerrado deducido · Experto · 45 min

#### Problema de apertura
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

#### Procedimiento y ejemplo resuelto paso a paso (Sistemas mecánicos, motor DC y lazo cerrado deducido)

**Ejemplo.** Sistema masa-resorte-amortiguador \(m\ddot{x}+b\dot{x}+kx=F(t)\). En el dominio \(s\) (condiciones iniciales nulas):
- \((ms^2+bs+k)X(s)=F(s)\Rightarrow H(s)=\dfrac{X(s)}{F(s)}=\dfrac{1}{ms^2+bs+k}\).
- Es un sistema de segundo orden; sus polos (raíces de \(ms^2+bs+k\)) fijan la frecuencia natural \(\omega_n=\sqrt{k/m}\) y el amortiguamiento. Este \(H(s)\) es la puerta de entrada a Control 1 (Ogata).


### Tema 2: Simulacro integrador y paso a Control 1 (Ogata) · Aplicación · 60 min

#### Ejercicio 1 (Examen · Mecánica)

![Masa-resorte-amortiguador](/content/figures/senales/senales-sistemas-m12-fig2-611.svg)

Un sistema tiene \(m = 2\,\text{kg}, b = 6\,\text{N}\cdot\text{s/m}, k = 8\,\text{N/m}\). Halla \(X(s)/F(s)\) y sus polos.

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Un sistema tiene \(m = 2\,\text{kg}, b = 6\,\text{N}\cdot\text{s/m}, k = 8\,\text{N/m}\). Halla \(X(s)/F(s)\) y sus polos.
- **Desarrollo paso a paso:** \(G(s) = \frac{1}{2s^2 + 6s + 8} = \frac{0.5}{s^2 + 3s + 4}\). Polos en \(s = \mathbf{-1.5 \pm j1.323}\).

</details>

#### Ejercicio 2 (Examen · Bloques)

![Reducción de lazo cerrado](/content/figures/senales/senales-sistemas-m12-fig3-611.svg)

En el lazo cerrado de la figura, \(G(s) = \dfrac{10}{s(s+2)}\) y \(H(s) = 1\) (realimentación unitaria). Halla \(T(s) = Y(s)/R(s)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** En el lazo cerrado de la figura, \(G(s) = \dfrac{10}{s(s+2)}\) y \(H(s) = 1\) (realimentación unitaria). Halla \(T(s) = Y(s)/R(s)\).
- **Desarrollo paso a paso:** \[T(s) = \frac{\frac{10}{s(s+2)}}{1 + \frac{10}{s(s+2)}} = \mathbf{\frac{10}{s^2 + 2s + 10}}\]

</details>

#### Ejercicio 3 (Examen · Motor DC)

![Modelo eléctrico-mecánico](/content/figures/senales/senales-sistemas-m12-fig4-611.svg)

Un motor DC tiene \(V_a = I_a R_a + K_e\omega\) y par \(\tau = K_t I_a = J\dot{\omega} + b\omega\) (con \(L_a \approx 0\)). Despeja \(\Omega(s)/V_a(s)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Acoplamiento electromecánico de un motor DC (fuerza contraelectromotriz \(K_e \omega\) y par \(K_t I_a\)) y Transformada de Laplace con condiciones iniciales nulas (\(\dot{\omega} \leftrightarrow s\Omega(s)\)).
- **Mapa de la pregunta — TE DAN:** Un motor DC tiene \(V_a = I_a R_a + K_e\omega\) y par \(\tau = K_t I_a = J\dot{\omega} + b\omega\) (con \(L_a \approx 0\)). Despeja \(\Omega(s)/V_a(s)\).
- **Desarrollo paso a paso:** Sustituyendo \(I_a = (V_a - K_e\omega)/R_a\): \((Js + b + \frac{K_t K_e}{R_a})\Omega(s) = \frac{K_t}{R_a}V_a(s) \implies \mathbf{\frac{\Omega(s)}{V_a(s)} = \frac{K_t}{R_a(Js + b) + K_t K_e}}\).
- **Comprobación:** En régimen permanente (\(s = 0\)), si no hay fricción (\(b = 0\)), \(\frac{\omega}{V_a} = \frac{1}{K_e}\) (velocidad en vacío donde \(K_e \omega = V_a\)); además el polo \(s = -\frac{R_a b + K_t K_e}{R_a J} < 0\) garantiza estabilidad.

</details>

#### Ejercicio 4 (Examen · Analogías)

![Analogía fuerza-voltaje](/content/figures/senales/senales-sistemas-m12-fig5-611.svg)

En la analogía fuerza-voltaje entre sistema mecánico y circuito RLC serie, ¿a qué elemento eléctrico equivalen la masa \(m\), la fricción \(b\) y el resorte \(k\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** En la analogía fuerza-voltaje entre sistema mecánico y circuito RLC serie, ¿a qué elemento eléctrico equivalen la masa \(m\), la fricción \(b\) y el resorte \(k\)?
- **Desarrollo paso a paso:** \(m \leftrightarrow L\) (inductor), \(b \leftrightarrow R\) (resistor), \(k \leftrightarrow 1/C\) (inverso de capacitancia).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice el efecto sobre la salida si la ganancia del lazo abierto \(GH \gg 1\).

<details>
<summary>Comprobar predicción</summary>

\(Y/R \approx 1/H\) (independiente de perturbaciones de \(G\)).

</details>

#### Detecta el error
Un compañero usó \(\frac{G}{1 - GH}\) para un sumador con realimentación negativa. Corrige el signo del denominador.

## Resumen de fórmulas
Ya tienes toda la base matemática, física, de circuitos y de transformadas. Continúa ahora con el curso principal: [Control 1 (Ogata), módulo 0: Cómo estudiar Control 1](/curso/control-1/0).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Caps. 2–3.

#### Procedimiento y ejemplo resuelto paso a paso (Simulacro integrador y paso a Control 1 (Ogata))

**Ejemplo integrador.** Dado \(H(s)=\dfrac{1}{s^2+3s+2}\): factoriza el denominador \((s+1)(s+2)\), identifica **polos** en \(-1\) y \(-2\) (ambos con parte real negativa → **estable**), y antitransforma la respuesta al impulso \(h(t)=(e^{-t}-e^{-2t})u(t)\). Con esto pasas a Control 1: el mismo \(H(s)\) se analiza con lugar de raíces y Bode (Ogata).



## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-bloques
pregunta: Dos bloques en cascada con funciones de transferencia \(H_1=2\) y \(H_2=3\). ¿La función de transferencia total?
respuesta: 6
unidad: 
tolerancia: 1%
pista: En cascada se multiplican.
solucion: \(H=H_1 H_2=2\cdot3=6\).
```

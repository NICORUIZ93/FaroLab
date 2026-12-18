# Módulo 4: Sistemas descritos por ecuaciones diferenciales

**Vienes de:** [Señales y Sistemas, módulo 3](/curso/senales-sistemas/3).

**Sigues con:** [Módulo 5: Transformada de Laplace: definición y pares básicos](/curso/senales-sistemas/5).
**Necesitas:** EDO de 1.er y 2.º orden ([Cálculo, capítulo 7](/curso/calculo/7)).
**Al terminar podrás:**
- Separar la respuesta total en respuesta de **entrada cero** + **estado cero** (y natural + forzada).
- Hallar la respuesta al impulso \(h(t)\) de un sistema LTI de primer orden.

### Tema 1: Entrada cero, estado cero y respuesta al impulso · Aplicación · 35 min

#### Problema de apertura
Un sistema parte con energía almacenada \(y(0^-) = 4\) y además recibe una entrada \(u(t)\). ¿Cómo separas el efecto de la memoria del efecto de la entrada?

En todo sistema LTI descrito por una EDO lineal, la respuesta total es la suma de dos términos independientes:
- **Respuesta de entrada cero (\(y_{zi}\)):** debida solo a las condiciones iniciales (con entrada \(u(t) = 0\)).
- **Respuesta de estado cero (\(y_{zs}\)):** debida solo a la entrada \(u(t)\) (con todas las condiciones iniciales en cero).

Para un sistema \(\tau \dot{y} + y = K\,u(t)\) en reposo inicial, si \(u(t) = \delta(t)\) (un impulso de área 1 en \(t=0\)), al integrar entre \(0^-\) y \(0^+\) resulta \(\tau y(0^+) = K \implies y(0^+) = K/\tau\), y luego decae libremente:

\[
\boxed{\,h(t) = \frac{K}{\tau} e^{-t/\tau}\,u(t)\,}
\]

![Respuesta de entrada cero vs forzada](/content/figures/senales/s03-convolucion.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Entrada cero, estado cero y respuesta al impulso)

**Ejemplo.** Para el sistema \(y''+3y'+2y=x(t)\), la respuesta al impulso sale de \(H(s)=\dfrac{1}{s^2+3s+2}=\dfrac{1}{(s+1)(s+2)}\):
- Fracciones parciales: \(\dfrac{1}{(s+1)(s+2)}=\dfrac{1}{s+1}-\dfrac{1}{s+2}\).
- \(h(t)=\mathcal{L}^{-1}\{H(s)\}=\mathbf{(e^{-t}-e^{-2t})\,u(t)}\).
- La **respuesta a entrada cero** depende de las condiciones iniciales; la de **estado cero** es \(x*h\).


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Entrada cero vs estado cero](/content/figures/senales/senales-sistemas-m4-fig2-813.svg)

Para \(\dot{y} + 2y = 6u(t)\) con \(y(0^-) = 4\), halla \(y_{zi}(t)\) y \(y_{zs}(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(y_{zi}(t) = \mathbf{4e^{-2t}}\) (para \(t\ge 0\)); \(y_{zs}(t) = \mathbf{3(1 - e^{-2t})}\) (respuesta al escalón desde cero). Total: \(y(t) = 3 + e^{-2t}\).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Respuesta al impulso de 1.er orden](/content/figures/senales/senales-sistemas-m4-fig3-813.svg)

Halla \(h(t)\) del sistema \(2\dot{y} + 4y = 8x(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Dividiendo entre 4: \(0.5\dot{y} + y = 2x(t)\) (\(\tau = 0.5, K = 2\)). Luego \(h(t) = \frac{2}{0.5}e^{-2t}u(t) = \mathbf{4e^{-2t}u(t)}\).

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Respuesta transitoria vs permanente](/content/figures/senales/senales-sistemas-m4-fig4-813.svg)

En \(y(t) = 5 + 3e^{-2t} - e^{-5t}\) (\(t\ge 0\)), identifica la parte transitoria y la parte permanente.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Transitoria: \(\mathbf{3e^{-2t} - e^{-5t}}\) (tiende a 0); Permanente: \(\mathbf{5}\).

</details>

#### Ejercicio 4 (Nivel 3 · Examen)

![Comprobación por convolución](/content/figures/senales/senales-sistemas-m4-fig5-813.svg)

Calcula la respuesta al escalón \(y(t) = \int_0^t h(\tau)\,d\tau\) para \(h(t) = 4e^{-2t}u(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Calcula la respuesta al escalón \(y(t) = \int_0^t h(\tau)\,d\tau\) para \(h(t) = 4e^{-2t}u(t)\).
- **Desarrollo paso a paso:** \[y(t) = \int_0^t 4e^{-2\tau}\,d\tau = \mathbf{2(1 - e^{-2t})u(t)}\]

</details>

#### Práctica guiada (predice antes de desplegar)
Predice qué parte tiende a cero en todo sistema estable.

<details>
<summary>Comprobar predicción</summary>

La respuesta transitoria.

</details>

#### Detecta el error
Un compañero calculó la respuesta al escalón de un sistema no lineal sumando entrada cero y estado cero. Explica por qué exige linealidad.

## Resumen de fórmulas
\(y_{\text{total}} = y_{zi} + y_{zs}\); \(h(t) = \frac{K}{\tau}e^{-t/\tau}u(t)\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 2.4.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-caracteristica
pregunta: Para \(y''+3y'+2y=x\), la ecuación característica \(s^2+3s+2=0\) tiene una raíz \(-1\). ¿La otra?
respuesta: -2
unidad: 
tolerancia: 0
pista: Factoriza \((s+1)(s+2)\).
solucion: \(s=-1,-2\).
```

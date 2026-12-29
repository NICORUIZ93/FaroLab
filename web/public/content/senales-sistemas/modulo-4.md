# Módulo 4: Sistemas descritos por ecuaciones diferenciales

**Vienes de:** [Señales y Sistemas, módulo 3](/curso/senales-sistemas/3).

**Sigues con:** [Módulo 5: Transformada de Laplace: definición y pares básicos](/curso/senales-sistemas/5).
**Necesitas:** EDO de 1.er y 2.º orden ([Cálculo, capítulo 7](/curso/calculo/7)).
**Al terminar podrás:**
- Separar la respuesta total en respuesta de **entrada cero** + **estado cero** (y natural + forzada).
- Hallar la respuesta al impulso \(h(t)\) de un sistema LTI de primer orden.

### Antes de empezar: el problema en palabras y los símbolos

Una olla ya está tibia y además la pones al fuego. Su temperatura depende de dos cosas independientes: del calor que **ya tenía** y del que **le das**. Si el sistema es lineal puedes calcular cada una por separado y sumarlas. Esa separación es todo el módulo.

| Símbolo | Qué es |
|---|---|
| \(y_{zi}\) | Entrada cero: solo la memoria, sin entrada (*zero input*) |
| \(y_{zs}\) | Estado cero: solo la entrada, partiendo de cero (*zero state*) |
| \(0^-\) | Justo **antes** de \(t=0\) |
| \(\tau\) | Constante de tiempo: en \(\tau\) segundos se recorre el 63 % |
| \(K\) | Ganancia: a cuánto llega con entrada 1 |

### Tema 1: Entrada cero, estado cero y respuesta al impulso · Aplicación · 35 min

#### Explicación

**Problema de apertura**
Un sistema parte con energía almacenada \(y(0^-) = 4\) y además recibe una entrada \(u(t)\). ¿Cómo separas el efecto de la memoria del efecto de la entrada?

En todo sistema LTI descrito por una EDO lineal, la respuesta total es la suma de dos términos independientes:
- **Respuesta de entrada cero (\(y_{zi}\)):** debida solo a las condiciones iniciales (con entrada \(u(t) = 0\)).
- **Respuesta de estado cero (\(y_{zs}\)):** debida solo a la entrada \(u(t)\) (con todas las condiciones iniciales en cero).

Para un sistema \(\tau \dot{y} + y = K\,u(t)\) en reposo inicial, si \(u(t) = \delta(t)\) (un impulso de área 1 en \(t=0\)), al integrar entre \(0^-\) y \(0^+\) resulta \(\tau y(0^+) = K \implies y(0^+) = K/\tau\), y luego decae libremente:

\[
\boxed{\,h(t) = \frac{K}{\tau} e^{-t/\tau}\,u(t)\,}
\]

![Respuesta de entrada cero vs forzada](/content/figures/senales/s03-convolucion.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Entrada cero, estado cero y respuesta al impulso)**

**Ejemplo.** Para el sistema \(y''+3y'+2y=x(t)\), la respuesta al impulso sale de \(H(s)=\dfrac{1}{s^2+3s+2}=\dfrac{1}{(s+1)(s+2)}\):
- Fracciones parciales: \(\dfrac{1}{(s+1)(s+2)}=\dfrac{1}{s+1}-\dfrac{1}{s+2}\).
- \(h(t)=\mathcal{L}^{-1}\{H(s)\}=\mathbf{(e^{-t}-e^{-2t})\,u(t)}\).
- La **respuesta a entrada cero** depende de las condiciones iniciales; la de **estado cero** es \(x*h\).

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-4-1
pregunta: Para \(y'+5y=10x(t)\), ¿cuánto vale la respuesta al impulso en \(t=0^+\)?
respuesta: 10
tolerancia: 1%
pista: Escribe \(H(s)\) y halla su transformada inversa.
solucion: \(H(s)=10/(s+5)\), así que \(h=10e^{-5t}u(t)\) y \(h(0^+)=10\).
paso: Escribe \(H(s)\) y halla su transformada inversa.
paso: \(H(s)=10/(s+5)\), así que \(h=10e^{-5t}u(t)\) y \(h(0^+)=10\).
```

### Tema 2: Práctica de respuesta entrada cero y estado cero en EDO · Aplicación · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Entrada cero vs estado cero](/content/figures/senales/senales-sistemas-m4-fig2-813.svg)

Para \(\dot{y} + 2y = 6u(t)\) con \(y(0^-) = 4\), halla \(y_{zi}(t)\) y \(y_{zs}(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(y_{zi}(t) = \mathbf{4e^{-2t}}\) (para \(t\ge 0\)); \(y_{zs}(t) = \mathbf{3(1 - e^{-2t})}\) (respuesta al escalón desde cero). Total: \(y(t) = 3 + e^{-2t}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Respuesta al impulso de 1.er orden](/content/figures/senales/senales-sistemas-m4-fig3-813.svg)

Halla \(h(t)\) del sistema \(2\dot{y} + 4y = 8x(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Dividiendo entre 4: \(0.5\dot{y} + y = 2x(t)\) (\(\tau = 0.5, K = 2\)). Luego \(h(t) = \frac{2}{0.5}e^{-2t}u(t) = \mathbf{4e^{-2t}u(t)}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Respuesta transitoria vs permanente](/content/figures/senales/senales-sistemas-m4-fig4-813.svg)

En \(y(t) = 5 + 3e^{-2t} - e^{-5t}\) (\(t\ge 0\)), identifica la parte transitoria y la parte permanente.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Transitoria: \(\mathbf{3e^{-2t} - e^{-5t}}\) (tiende a 0); Permanente: \(\mathbf{5}\).

</details>

**Ejercicio 4 (Nivel 3 · Examen)**

![Comprobación por convolución](/content/figures/senales/senales-sistemas-m4-fig5-813.svg)

Calcula la respuesta al escalón \(y(t) = \int_0^t h(\tau)\,d\tau\) para \(h(t) = 4e^{-2t}u(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[y(t) = \int_0^t 4e^{-2\tau}\,d\tau = \mathbf{2(1 - e^{-2t})u(t)}\]

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué parte tiende a cero en todo sistema estable.

<details>
<summary>Comprobar predicción</summary>

La respuesta transitoria.

</details>

**Detecta el error**

Un compañero halló la respuesta de un sistema **no lineal** sumando la de entrada cero y la de estado cero. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Sumar efectos por separado es superposición, y solo la cumplen los lineales. Con \(\dot y = -y^2\), partir de \(y(0) = 2\) no da el doble que partir de 1: en \(t = 1\) valen \(\frac{2}{3}\) y \(\frac12\).

</details>

## Taller 4: La olla tibia

> **Qué vas a resolver:** \(5\dot y + y = 80\) con \(y(0^-) = 30\) (temperatura por encima del ambiente, tiempo en minutos). Calculas las dos partes, las sumas y compruebas que la separación solo vale si el sistema es lineal.

### Paso 1. Entrada cero: apaga el fuego

\(5\dot y + y = 0\). La raíz es \(5r+1=0 \Rightarrow r=-0{,}2\). Con \(y(0)=30\): \(y_{zi} = 30e^{-0{,}2t}\).

### Paso 2. Estado cero: olla fría, fuego encendido

\(5\dot y + y = 80\) con \(y(0)=0\). El valor final es 80 (cuando \(\dot y=0\)). Con la fórmula de primer orden: \(y_{zs} = 80(1-e^{-0{,}2t})\).

### Paso 3. Sumar

\[
y = 30e^{-0{,}2t} + 80 - 80e^{-0{,}2t} = 80 - 50e^{-0{,}2t}
\]

Comprueba los dos extremos: en \(t=0\) da \(80-50 = 30\), y cuando pasa mucho tiempo da 80. Correcto.

Hay otra forma de partir la misma respuesta: \(-50e^{-0{,}2t}\) es la **transitoria** (se apaga) y \(80\) la **permanente** (se queda). Son dos cortes distintos de la misma suma: no los mezcles.

### Paso 4. Compruébalo

`taller4.py`

```python
import numpy as np
from scipy.integrate import solve_ivp

t = np.array([0, 5, 10, 25])
def resolver(f, y0):
    return solve_ivp(f, (0, 25), [y0], t_eval=t, rtol=1e-9).y[0]

lineal = lambda fuego: (lambda s, y: (fuego - y) / 5)
memoria, entrada, junto = resolver(lineal(0), 30), resolver(lineal(80), 0), resolver(lineal(80), 30)
print("memoria :", np.round(memoria, 2))
print("entrada :", np.round(entrada, 2))
print("suma    :", np.round(memoria + entrada, 2))
print("juntas  :", np.round(junto, 2))

# Con pérdidas por radiación (dependen de y⁴) deja de ser lineal
raro = lambda fuego: (lambda s, y: (fuego - y - 1e-6 * y**4) / 5)
print("no lineal, suma :", np.round(resolver(raro(0), 30) + resolver(raro(80), 0), 2))
print("no lineal, junto:", np.round(resolver(raro(80), 30), 2))
```

```bash
python3 taller4.py
```

```salida
memoria : [30.   11.04  4.06  0.2 ]
entrada : [ 0.   50.57 69.17 79.46]
suma    : [30.   61.61 73.23 79.66]
juntas  : [30.   61.61 73.23 79.66]
no lineal, suma : [30.   60.13 65.45 63.81]
no lineal, junto: [30.   57.49 62.76 63.62]
```

En el sistema lineal, «suma» y «juntas» son iguales. En el no lineal son distintas: sumar por separado daría una temperatura equivocada.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(y = 110 - 80e^{-0{,}2t}\) | Dejaste los 30 sin que decaigan | La memoria también se apaga: \(30e^{-0{,}2t}\). |
| Exponente \(-5t\) | Usaste \(\tau\) en vez de \(1/\tau\) | \(r = -1/5 = -0{,}2\). |
| \(y(0) = 0\) | Olvidaste sumar la entrada cero | La respuesta completa debe cumplir la condición inicial. |

## Resumen de fórmulas
\(y_{\text{total}} = y_{zi} + y_{zs}\); \(h(t) = \frac{K}{\tau}e^{-t/\tau}u(t)\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 2.4.

## Autoevaluación del capítulo

```practica
id: ss-caracteristica
pregunta: Para \(y''+3y'+2y=x\), la ecuación característica \(s^2+3s+2=0\) tiene una raíz \(-1\). ¿La otra?
respuesta: -2
unidad: 
tolerancia: 0
pista: Factoriza \((s+1)(s+2)\).
solucion: \(s=-1,-2\).
paso: \(s=-1,-2\).
paso: Resultado comprobado: -2.
```
```practica
id: ss4-bibo
pregunta: Un sistema LTI continuo y causal es estable BIBO si y solo si todos sus polos cumplen:
opciones:
- Re(p) > 0
- Re(p) = 0
- [x] Re(p) < 0 (semiplano izquierdo abierto)
- Im(p) = 0
pista: Los modos exponenciales e^(pt) deben decaer a cero cuando t → ∞.
paso: Para que e^(Re(p)·t) tienda a cero, la parte real debe ser estrictamente negativa.
paso: Todos los polos deben ubicarse en Re(p) < 0.
```

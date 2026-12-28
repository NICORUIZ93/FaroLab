# Módulo 2: Sistemas y sus propiedades

**Vienes de:** [Señales y Sistemas, módulo 1](/curso/senales-sistemas/1).

**Sigues con:** [Módulo 3: Respuesta al impulso y convolución](/curso/senales-sistemas/3).
**Necesitas:** Funciones ([Matemáticas Base, capítulo 6](/curso/matematicas-base/6)).
**Al terminar podrás:**
- Demostrar o refutar linealidad, invarianza temporal, causalidad y estabilidad BIBO de cualquier sistema.

### Antes de empezar: el problema en palabras y los símbolos

Un sistema es una caja: entra una señal y sale otra. Antes de aplicar cualquier fórmula del curso hay que hacerle cuatro preguntas a la caja. Las dos primeras (lineal e invariante) son el **permiso** para usar convolución y Laplace. Las otras dos (causal y estable) dicen si se puede construir y si no va a estallar.

| Pregunta | En palabras |
|---|---|
| ¿Lineal? | El doble de entrada da el doble de salida, y dos entradas juntas dan la suma de las dos salidas |
| ¿Invariante? | Se comporta igual hoy que mañana |
| ¿Causal? | No necesita conocer el futuro |
| ¿Estable (BIBO)? | Si la entrada no se pasa de cierto tamaño, la salida tampoco |

### Tema 1: Linealidad, invarianza temporal, causalidad y estabilidad BIBO · Fundamentos · 45 min

#### Explicación

**Problema de apertura**
¿Cómo sabes si puedes aplicar superposición y funciones de transferencia a un sistema físico real?

Un sistema \(T\{\cdot\}\) transforma una entrada \(x(t)\) en una salida \(y(t) = T\{x(t)\}\):
- **Lineal:** cumple **aditividad** y **homogeneidad** juntas: \(T\{a x_1(t) + b x_2(t)\} = a\,T\{x_1(t)\} + b\,T\{x_2(t)\}\). (Observa que \(y(t) = 2x(t) + 3\) **no es lineal** por el desplazamiento \(+3\): si \(x=0\), \(y=3 \neq 0\).)
- **Invariante en el tiempo (TI):** si retrasar la entrada produce exactamente la salida retrasada: \(T\{x(t - t_0)\} = y(t - t_0)\).
- **Causal:** \(y(t_0)\) depende solo de \(x(t)\) para \(t \le t_0\) (no ve el futuro).
- **Estable BIBO:** toda entrada acotada (\(\lvert x(t)\rvert \le M_x < \infty\)) produce una salida acotada (\(\lvert y(t)\rvert \le M_y < \infty\)).

![Señales elementales de prueba](/content/figures/senales/senales-elementales.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Linealidad, invarianza temporal, causalidad y estabilidad BIBO)**

**Ejemplo.** Clasifica \(y(t)=2x(t)+1\):
- **¿Lineal?** No: con \(x=0\) da \(y=1\neq 0\); el término \(+1\) rompe la homogeneidad.
- En cambio \(y[n]=x[n]+x[n-1]\) **sí** es lineal e invariante en el tiempo, y es **BIBO estable**: si \(|x[n]|\le M\), entonces \(|y[n]|\le 2M\) (acotada).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Linealidad, invarianza temporal, causalidad y estabilidad BIBO»:** revisa signos, unidades y cada paso algebraico.

## Taller 2: Interrogar cuatro cajas

> **Qué vas a resolver:** aplicar las cuatro preguntas a cuatro sistemas reales, primero con lápiz y después con un programa que busca contraejemplos.

### Paso 1. La receta para linealidad

Escribe la salida para \(a\,x_1 + b\,x_2\) y compárala con \(a\,y_1 + b\,y_2\). Con el amplificador que se satura no hace falta cuenta: si 1 V da 10 V y 2 V también da 10 V (porque llegó al límite), no es lineal.

### Paso 2. La receta para invarianza

Hay dos caminos y deben coincidir:

1. Atrasar la entrada y pasarla por la caja.
2. Pasar la entrada por la caja y atrasar la salida.

Para el sistema \(y(t) = t\,x(t)\) (un volumen que sube con el tiempo), el camino 1 da \(t\,x(t-t_0)\) y el camino 2 da \((t-t_0)\,x(t-t_0)\). No coinciden: no es invariante.

### Paso 3. Las cuatro cajas

| Sistema | Lineal | Invariante | Causal | Estable |
|---|---|---|---|---|
| Promedio de 3 muestras: \(\frac{x[n]+x[n-1]+x[n-2]}{3}\) | sí | sí | sí | sí |
| Volumen creciente: \(n\,x[n]\) | sí | no | sí | no |
| Amplificador saturado: \(10x\) con tope ±10 | no | sí | sí | sí |
| Acumulador: \(y[n] = y[n-1]+x[n]\) | sí | sí | sí | no |

El acumulador no es estable: una entrada constante de 1, que no crece, produce 1, 2, 3, 4… sin fin.

### Paso 4. Un programa que busca contraejemplos

`taller2.py`

```python
import numpy as np

n = np.arange(400)
azar = np.random.default_rng(0)
atrasar = lambda x, k: np.concatenate([np.zeros(k), x[:-k]])

cajas = {
    "promedio de 3": lambda x: (x + atrasar(x, 1) + atrasar(x, 2)) / 3,
    "volumen creciente": lambda x: n * x,
    "amplificador saturado": lambda x: np.clip(10 * x, -10, 10),
    "acumulador": lambda x: np.cumsum(x),
}
a, b = 2.0, -3.0
for nombre, f in cajas.items():
    x1, x2 = azar.standard_normal(400), azar.standard_normal(400)
    lineal = np.allclose(f(a * x1 + b * x2), a * f(x1) + b * f(x2))
    invariante = np.allclose(f(atrasar(x1, 7)), atrasar(f(x1), 7))
    crece = abs(f(np.ones(400))).max()
    print(f"{nombre:>22}: lineal={lineal!s:5} invariante={invariante!s:5} salida máxima con entrada 1: {crece:.0f}")
```

```bash
python3 taller2.py
```

```salida
         promedio de 3: lineal=True  invariante=True  salida máxima con entrada 1: 1
     volumen creciente: lineal=True  invariante=False salida máxima con entrada 1: 399
 amplificador saturado: lineal=False invariante=True  salida máxima con entrada 1: 10
            acumulador: lineal=True  invariante=True  salida máxima con entrada 1: 400
```

El programa solo puede **refutar**: un contraejemplo basta para decir «no». Para decir «sí» hace falta la demostración del Paso 1, porque ninguna cantidad de pruebas cubre todas las señales posibles.

### Si algo falla

| Concluiste | Qué pasó | Cómo se arregla |
|---|---|---|
| \(y = 2x + 3\) es lineal | Viste una recta y la llamaste lineal | Prueba con entrada 0: sale 3 y debería salir 0. |
| El acumulador es estable | Probaste con una entrada que se apaga | Hay que probar con una que **no** se apague, como la constante. |
| Todo sistema lineal es invariante | Mezclaste dos preguntas distintas | \(n\,x[n]\) es lineal y no es invariante. |

### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Básico)**

![Prueba de linealidad](/content/figures/senales/senales-sistemas-m2-fig2-44.svg)

Determina si \(y(t) = t\,x(t)\) es lineal e invariante en el tiempo.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Criterios de linealidad (\(T\{ax_1+bx_2\} = aT\{x_1\}+bT\{x_2\}\)) e invarianza temporal (\(T\{x(t-t_0)\} = y(t-t_0)\)).
- **Desarrollo paso a paso:** **Lineal:** sí, \(t(ax_1 + bx_2) = a(tx_1) + b(tx_2)\). **No es invariante en el tiempo:** si entramos \(x(t-t_0)\) sale \(t\,x(t-t_0) \neq (t-t_0)x(t-t_0)\).
- **Comprobación:** El coeficiente \(t\) multiplica explícitamente a la entrada y depende del reloj absoluto, rompiendo la invarianza temporal.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Sistema cuadrático](/content/figures/senales/senales-sistemas-m2-fig3-44.svg)

¿Es lineal el sistema \(y(t) = x^2(t)\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Prueba de homogeneidad \(T\{a x(t)\} = a T\{x(t)\}\): basta un contraejemplo para refutar la linealidad.
- **Desarrollo paso a paso:** **No:** \((2x)^2 = 4x^2 \neq 2x^2\) (viola homogeneidad).
- **Comprobación:** Tampoco cumple aditividad: \((x_1 + x_2)^2 = x_1^2 + 2x_1 x_2 + x_2^2 \neq x_1^2 + x_2^2\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Causalidad](/content/figures/senales/senales-sistemas-m2-fig4-44.svg)

Determina si \(y(t) = x(t + 1)\) y \(y(t) = \int_{-\infty}^{t} x(\tau)\,d\tau\) son causales.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Definición de causalidad: la salida en \(t_0\) solo puede depender de la entrada para \(t \le t_0\).
- **Desarrollo paso a paso:** \(x(t+1)\) requiere el valor futuro en \(t+1\) (**no causal**). El integrador solo integra hasta \(t\) (**causal**).
- **Comprobación:** Evaluando en \(t_0 = 0\): \(x(0+1)=x(1)\) usa un instante futuro (\(1 > 0\)), mientras \(\int_{-\infty}^0 x(\tau)\,d\tau\) solo usa \(\tau \le 0\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Estabilidad BIBO del integrador](/content/figures/senales/senales-sistemas-m2-fig5-44.svg)

¿Es BIBO estable el integrador ideal \(y(t) = \int_0^t x(\tau)\,d\tau\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Criterio de estabilidad BIBO: toda entrada acotada \(|x(t)| \le M_x < \infty\) debe producir salida acotada \(|y(t)| \le M_y < \infty\).
- **Desarrollo paso a paso:** **No:** ante la entrada acotada \(x(t) = u(t)\) (\(\le 1\)), la salida \(y(t) = t\,u(t) \to \infty\).
- **Comprobación:** Basta exhibir una entrada acotada (\(M_x = 1\)) cuya salida diverge cuando \(t \to \infty\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Prueba completa LTI](/content/figures/senales/senales-sistemas-m2-fig6-44.svg)

Analiza linealidad, invarianza, causalidad y estabilidad BIBO de \(y(t) = 3x(t - 2) + \int_0^\infty e^{-\tau} x(t - \tau)\,d\tau\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Representación LTI por convolución con \(h(t) = 3\delta(t - 2) + e^{-t}u(t)\): un sistema LTI es causal si \(h(t)=0\) para \(t<0\) y BIBO estable si \(\int_{-\infty}^{\infty} |h(t)|\,dt < \infty\).
- **Desarrollo paso a paso:** Es **lineal**, **invariante en el tiempo**, **causal** (solo usa \(t - 2 \le t\) y \(t - \tau \le t\) para \(\tau \ge 0\)) y **BIBO estable** (pues \(\int_{-\infty}^{\infty} |h(t)|\,dt = 3 + \int_0^\infty e^{-\tau}d\tau = 4 < \infty\)).
- **Comprobación:** Al retrasar \(x(t)\) en \(t_0\), \(y(t)\) se retrasa exactamente en \(t_0\); además, si \(|x(t)| \le M\), \(|y(t)| \le 4M < \infty\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice si \(y(t) = 2x(t) + 3\) es lineal.

<details>
<summary>Comprobar predicción</summary>

No es lineal (no pasa por el origen cuando \(x = 0\)).

</details>

**Detecta el error**

Un compañero dijo que \(y(t) = t\,x(t)\) es invariante en el tiempo porque es lineal. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Son propiedades distintas. Retrasa la entrada 1 s: la salida es \(t\,x(t-1)\). Retrasa la salida 1 s: \((t-1)\,x(t-1)\). No coinciden, así que **no** es invariante. Es un amplificador cuya ganancia crece con el reloj.

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas
Sistema **LTI** = Lineal + Invariante en el tiempo.

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 1.5–1.6.

## Autoevaluación del capítulo

```practica
id: ss-lineal
pregunta: Un sistema \(y=3x\). Si \(x=4\), ¿cuánto vale \(y\)? (y comprueba que es lineal)
respuesta: 12
unidad: 
tolerancia: 1%
pista: Multiplica la entrada por la ganancia.
solucion: \(y=3\cdot4=12\); es lineal porque cumple superposición.
paso: \(y=3\cdot4=12\); es lineal porque cumple superposición.
paso: Resultado comprobado: 12.
```

```practica
id: ss-causal
pregunta: Un sistema \(y(t)=x(t-1)\) (retardo). ¿Es causal? (1 = sí, 0 = no)
respuesta: 1
unidad: 
tolerancia: 0
pista: Causal: la salida solo depende del presente y pasado.
solucion: Usa \(x(t-1)\), que es pasado: es causal (1).
paso: Usa \(x(t-1)\), que es pasado: es causal (1).
paso: Resultado comprobado: 1.
```

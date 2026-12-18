# Módulo 2: Sistemas y sus propiedades

**Vienes de:** [Señales y Sistemas, módulo 1](/curso/senales-sistemas/1).

**Sigues con:** [Módulo 3: Respuesta al impulso y convolución](/curso/senales-sistemas/3).
**Necesitas:** Funciones ([Matemáticas Base, capítulo 6](/curso/matematicas-base/6)).
**Al terminar podrás:**
- Demostrar o refutar linealidad, invarianza temporal, causalidad y estabilidad BIBO de cualquier sistema.

### Tema 1: Linealidad, invarianza temporal, causalidad y estabilidad BIBO · Básico · 45 min

#### Problema de apertura
¿Cómo sabes si puedes aplicar superposición y funciones de transferencia a un sistema físico real?

Un sistema \(T\{\cdot\}\) transforma una entrada \(x(t)\) en una salida \(y(t) = T\{x(t)\}\):
- **Lineal:** cumple **aditividad** y **homogeneidad** juntas: \(T\{a x_1(t) + b x_2(t)\} = a\,T\{x_1(t)\} + b\,T\{x_2(t)\}\). (Observa que \(y(t) = 2x(t) + 3\) **no es lineal** por el desplazamiento \(+3\): si \(x=0\), \(y=3 \neq 0\).)
- **Invariante en el tiempo (TI):** si retrasar la entrada produce exactamente la salida retrasada: \(T\{x(t - t_0)\} = y(t - t_0)\).
- **Causal:** \(y(t_0)\) depende solo de \(x(t)\) para \(t \le t_0\) (no ve el futuro).
- **Estable BIBO:** toda entrada acotada (\(\lvert x(t)\rvert \le M_x < \infty\)) produce una salida acotada (\(\lvert y(t)\rvert \le M_y < \infty\)).

![Señales elementales de prueba](/content/figures/senales/senales-elementales.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Linealidad, invarianza temporal, causalidad y estabilidad BIBO)

**Ejemplo.** Clasifica \(y(t)=2x(t)+1\):
- **¿Lineal?** No: con \(x=0\) da \(y=1\neq 0\); el término \(+1\) rompe la homogeneidad.
- En cambio \(y[n]=x[n]+x[n-1]\) **sí** es lineal e invariante en el tiempo, y es **BIBO estable**: si \(|x[n]|\le M\), entonces \(|y[n]|\le 2M\) (acotada).


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Prueba de linealidad](/content/figures/senales/senales-sistemas-m2-fig2-44.svg)

Determina si \(y(t) = t\,x(t)\) es lineal e invariante en el tiempo.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Criterios de linealidad (\(T\{ax_1+bx_2\} = aT\{x_1\}+bT\{x_2\}\)) e invarianza temporal (\(T\{x(t-t_0)\} = y(t-t_0)\)).
- **Desarrollo paso a paso:** **Lineal:** sí, \(t(ax_1 + bx_2) = a(tx_1) + b(tx_2)\). **No es invariante en el tiempo:** si entramos \(x(t-t_0)\) sale \(t\,x(t-t_0) \neq (t-t_0)x(t-t_0)\).
- **Comprobación:** El coeficiente \(t\) multiplica explícitamente a la entrada y depende del reloj absoluto, rompiendo la invarianza temporal.

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Sistema cuadrático](/content/figures/senales/senales-sistemas-m2-fig3-44.svg)

¿Es lineal el sistema \(y(t) = x^2(t)\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Prueba de homogeneidad \(T\{a x(t)\} = a T\{x(t)\}\): basta un contraejemplo para refutar la linealidad.
- **Desarrollo paso a paso:** **No:** \((2x)^2 = 4x^2 \neq 2x^2\) (viola homogeneidad).
- **Comprobación:** Tampoco cumple aditividad: \((x_1 + x_2)^2 = x_1^2 + 2x_1 x_2 + x_2^2 \neq x_1^2 + x_2^2\).

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Causalidad](/content/figures/senales/senales-sistemas-m2-fig4-44.svg)

Determina si \(y(t) = x(t + 1)\) y \(y(t) = \int_{-\infty}^{t} x(\tau)\,d\tau\) son causales.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Definición de causalidad: la salida en \(t_0\) solo puede depender de la entrada para \(t \le t_0\).
- **Desarrollo paso a paso:** \(x(t+1)\) requiere el valor futuro en \(t+1\) (**no causal**). El integrador solo integra hasta \(t\) (**causal**).
- **Comprobación:** Evaluando en \(t_0 = 0\): \(x(0+1)=x(1)\) usa un instante futuro (\(1 > 0\)), mientras \(\int_{-\infty}^0 x(\tau)\,d\tau\) solo usa \(\tau \le 0\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Estabilidad BIBO del integrador](/content/figures/senales/senales-sistemas-m2-fig5-44.svg)

¿Es BIBO estable el integrador ideal \(y(t) = \int_0^t x(\tau)\,d\tau\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Criterio de estabilidad BIBO: toda entrada acotada \(|x(t)| \le M_x < \infty\) debe producir salida acotada \(|y(t)| \le M_y < \infty\).
- **Desarrollo paso a paso:** **No:** ante la entrada acotada \(x(t) = u(t)\) (\(\le 1\)), la salida \(y(t) = t\,u(t) \to \infty\).
- **Comprobación:** Basta exhibir una entrada acotada (\(M_x = 1\)) cuya salida diverge cuando \(t \to \infty\).

</details>

#### Ejercicio 5 (Nivel 3 · Examen)

![Prueba completa LTI](/content/figures/senales/senales-sistemas-m2-fig6-44.svg)

Analiza linealidad, invarianza, causalidad y estabilidad BIBO de \(y(t) = 3x(t - 2) + \int_0^\infty e^{-\tau} x(t - \tau)\,d\tau\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Analiza linealidad, invarianza, causalidad y estabilidad BIBO de \(y(t) = 3x(t - 2) + \int_0^\infty e^{-\tau} x(t - \tau)\,d\tau\).
- **Regla aplicada y por qué:** Representación LTI por convolución con \(h(t) = 3\delta(t - 2) + e^{-t}u(t)\): un sistema LTI es causal si \(h(t)=0\) para \(t<0\) y BIBO estable si \(\int_{-\infty}^{\infty} |h(t)|\,dt < \infty\).
- **Desarrollo paso a paso:** Es **lineal**, **invariante en el tiempo**, **causal** (solo usa \(t - 2 \le t\) y \(t - \tau \le t\) para \(\tau \ge 0\)) y **BIBO estable** (pues \(\int_{-\infty}^{\infty} |h(t)|\,dt = 3 + \int_0^\infty e^{-\tau}d\tau = 4 < \infty\)).
- **Comprobación:** Al retrasar \(x(t)\) en \(t_0\), \(y(t)\) se retrasa exactamente en \(t_0\); además, si \(|x(t)| \le M\), \(|y(t)| \le 4M < \infty\).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice si \(y(t) = 2x(t) + 3\) es lineal.

<details>
<summary>Comprobar predicción</summary>

No es lineal (no pasa por el origen cuando \(x = 0\)).

</details>

#### Detecta el error
Un compañero dijo que \(y(t) = t\,x(t)\) es invariante en el tiempo porque es lineal. Demuestra por qué falla la invarianza.

## Resumen de fórmulas
Sistema **LTI** = Lineal + Invariante en el tiempo.

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 1.5–1.6.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-lineal
pregunta: Un sistema \(y=3x\). Si \(x=4\), ¿cuánto vale \(y\)? (y comprueba que es lineal)
respuesta: 12
unidad: 
tolerancia: 1%
pista: Multiplica la entrada por la ganancia.
solucion: \(y=3\cdot4=12\); es lineal porque cumple superposición.
```

```practica
id: ss-causal
pregunta: Un sistema \(y(t)=x(t-1)\) (retardo). ¿Es causal? (1 = sí, 0 = no)
respuesta: 1
unidad: 
tolerancia: 0
pista: Causal: la salida solo depende del presente y pasado.
solucion: Usa \(x(t-1)\), que es pasado: es causal (1).
```

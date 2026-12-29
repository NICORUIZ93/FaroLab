# Módulo 0: ¿Qué es una ecuación diferencial? Comprobar soluciones

Una ecuación diferencial es una ecuación en la que la incógnita no es un número sino una **función**, y en la que aparecen sus derivadas. En este capítulo no resuelves nada todavía: aprendes a leerlas (orden y linealidad) y a **comprobar** si una función es solución. Es lo primero que hace cualquiera que trabaje con estas ecuaciones, y es lo que usarás para revisar tus propias respuestas en todo el curso.

> 📖 **Lee en tu libro** (los enlaces abren el PDF en esa página, en tu red de casa): Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), secciones 1.1 «Definiciones y terminología» ([PDF 18–25](libro:zill-edo#18)) y 1.2 «Problemas con valores iniciales» ([PDF 29–32](libro:zill-edo#29)).

**Para ir más allá:** [introducción a las ecuaciones diferenciales](https://www.youtube.com/watch?v=4I4pGVSMZ3w&t=0s).

**Necesitas:** derivar potencias, exponenciales, seno y coseno ([Cálculo](/curso/calculo/0)).

**Al terminar podrás:**
- Decir el orden de una ecuación diferencial y si es lineal.
- Comprobar si una función es solución sustituyéndola en la ecuación.
- Usar una condición inicial para elegir la constante de una familia de soluciones.

**Sigues con:** [Módulo 1: Integración directa: cuando la derivada solo depende de x](/curso/ecuaciones-diferenciales/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

## Aprende construyendo

### Tema 1: Para arrancar · Fundamentos · 5 min

#### Explicación

Una ecuación diferencial relaciona una función desconocida con una o más de sus derivadas. Antes de resolverlas necesitas reconocer con soltura qué función al derivarse produce cada término elemental (potencias, exponenciales, senos, cosenos y logaritmos), porque verificar una solución consiste precisamente en derivar y sustituir.

Empieza por algo que ya sabes hacer: derivar.

![Anatomía de una ecuación diferencial ordinaria: incógnita función y(x), orden máximo de derivada y criterio de linealidad](/content/figures/math-editorial/ed-m0-anatomia-edo.svg)

#### Ejemplos

```practica
id: edo0-gancho
tipo: gancho
nivel: 1
pregunta: Si \(y = x^2\), ¿cuánto vale \(y'\)?
expresion: 2x
pista: Baja el exponente y réstale uno.
solucion: \(y' = 2x\). Ya está: la igualdad \(y' = 2x\) es una ecuación diferencial, y \(y = x^2\) es una de sus soluciones.
paso: \(y' = 2x\). Ya está: la igualdad \(y' = 2x\) es una ecuación diferencial, y \(y = x^2\) es una de sus soluciones.
```

### Tema 2: La idea en pocas palabras · Fundamentos · 10 min

#### Explicación

**Qué es.** Una ecuación con una función desconocida \(y(x)\) y sus derivadas, por ejemplo \(y' = 2y\).

**Resolverla** es encontrar la función. **Comprobar** una solución es más fácil: derivas la función propuesta, la sustituyes en la ecuación y miras si queda una identidad (lo mismo a los dos lados, para todo \(x\)).

**Orden:** la derivada más alta que aparece. \(y'' + y = 0\) es de orden 2.

**Lineal:** \(y\) y sus derivadas aparecen solo a la primera potencia, sin multiplicarse entre sí ni dentro de funciones como \(\sin y\). \(y' + x^2 y = \cos x\) es lineal; \(y' + y^2 = 0\) no lo es.

**Constantes y condición inicial:** una ecuación tiene una familia de soluciones, como \(y = Ce^{2x}\). Un dato como \(y(0) = 3\) fija la constante.

#### Ejemplos

![Familia de soluciones de y′ = −y y la que pasa por (0, 4)](/content/figures/ecuaciones-diferenciales/familia-soluciones.svg)

**Ejemplo resuelto.** Comprueba que \(y = 3e^{2x}\) resuelve \(y' = 2y\) con \(y(0) = 3\).

1. Deriva: \(y' = 6e^{2x}\).
2. Calcula el otro lado: \(2y = 6e^{2x}\).
3. Son iguales, así que es solución.
4. Dato inicial: \(y(0) = 3e^0 = 3\).

Es de orden 1, porque solo aparece \(y'\), y es lineal.

#### Comprueba que funciona

```practica
id: ap-ecuaciones-diferenciales-0-2
pregunta: La familia \(y=Ce^{2x}\) resuelve \(y'=2y\). Si \(y(0)=7\), ¿cuánto vale \(C\)?
respuesta: 7
tolerancia: 1%
pista: Sustituye \(x=0\) en la familia.
solucion: \(e^0=1\), así que \(C=7\).
paso: Sustituye \(x=0\) en la familia.
paso: \(e^0=1\), así que \(C=7\).
```

### Tema 3: La escalera resuelta · Fundamentos · 25 min

#### Explicación

Lee cada escalón y tapa la respuesta antes de mirarla. Cada uno añade una sola cosa nueva.

**Escalón 1 · ●○○○○ — ¿\(y = x^3\) es solución de \(y' = 3x^2\)?**

Derivas: \(y' = 3x^2\). Coincide con el lado derecho. **Sí.**

**Escalón 2 · ●○○○○ — Orden de \(y'' + 3y' = x\).**

La derivada más alta es \(y''\). **Orden 2.**

**Escalón 3 · ●●○○○ — ¿\(y = e^{2x}\) es solución de \(y' = 2y\)?**

\(y' = 2e^{2x}\) y \(2y = 2e^{2x}\). Son iguales. **Sí.**

**Escalón 4 · ●●○○○ — ¿Y \(y = 5e^{2x}\)?**

\(y' = 10e^{2x} = 2(5e^{2x}) = 2y\). **También.** Cualquier \(y = Ce^{2x}\) sirve: es una **familia** de soluciones.

**Escalón 5 · ●●●○○ — Elige la que cumple \(y(0) = 4\) en \(y = Ce^{-x}\).**

\(y(0) = Ce^{0} = C = 4\). **\(y = 4e^{-x}\).**

**Escalón 6 · ●●●○○ — ¿\(y = \sin x\) es solución de \(y'' + y = 0\)?**

\(y' = \cos x\), \(y'' = -\sin x\). Entonces \(y'' + y = -\sin x + \sin x = 0\). **Sí.**

**Escalón 7 · ●●●●○ — ¿Para qué valores de \(r\) es \(y = e^{rx}\) solución de \(y'' - 5y' + 6y = 0\)?**

\(y' = re^{rx}\), \(y'' = r^2e^{rx}\). Sustituyendo: \(e^{rx}(r^2 - 5r + 6) = 0\). Como \(e^{rx}\) nunca vale cero, \(r^2 - 5r + 6 = 0\): **\(r = 2\) o \(r = 3\).** Esta idea vuelve en el capítulo de orden superior.

**Escalón 8 · ●●●●● — Familia de dos constantes: \(y = C_1e^{x} + C_2e^{-x}\) resuelve \(y'' - y = 0\). Encuentra la que cumple \(y(0) = 1\), \(y'(0) = 3\).**

\(y(0) = C_1 + C_2 = 1\) y \(y'(0) = C_1 - C_2 = 3\). Sumando: \(C_1 = 2\), y \(C_2 = -1\). **\(y = 2e^{x} - e^{-x}\).** Orden 2 → dos constantes → hacen falta dos condiciones.

![Escalera de clasificación progresiva de ecuaciones diferenciales por orden, linealidad y homogeneidad](/content/figures/math-editorial/ed-m0-escalera-clasificacion.svg)

#### Ejemplos

> **Error común:** comprobar la solución en un solo punto. Que coincida en \(x = 0\) no basta: tiene que coincidir para todo \(x\) del intervalo.

#### Comprueba que funciona

```practica
id: ap-ecuaciones-diferenciales-0-3
pregunta: Para comprobar que \(y=x^2+3\) resuelve \(y'=2x\), calcula \(y'\) en \(x=4\).
respuesta: 8
tolerancia: 1%
pista: Deriva la función propuesta.
solucion: \(y'=2x\), que en 4 vale 8: coincide con la ecuación.
paso: Deriva la función propuesta.
paso: \(y'=2x\), que en 4 vale 8: coincide con la ecuación.
```

### Tema 4: Tu escalera · Fundamentos · 35 min

#### Explicación

Comprobar si una función propuesta satisface una ecuación diferencial evita memorizar trucos sin sentido. Calcula las derivadas que pide la ecuación, sustituye en ambos lados y verifica si la igualdad se cumple para todo \(x\) del dominio; si aparece un término sobrante, la función no es solución.

Ahora tú. Empiezan fáciles y suben de a un escalón. Puedes escribir las funciones así: `x^3`, `e^(2x)`, `3sen(x)`, `ln(x)`.

![Lista de autochequeo sin spoilers para clasificar y comprobar soluciones de ecuaciones diferenciales](/content/figures/math-editorial/ed-m0-verificacion-escalera.svg)

#### Ejemplos

```practica
id: edo0-e1
tipo: escalon
nivel: 1
pregunta: ¿\(y = x^4\) es solución de \(y' = 4x^3\)?
opciones:
- [x] Sí
- No
pista: Deriva \(x^4\) y compara.
solucion: \(y' = 4x^3\): coincide, así que sí.
paso: \(y' = 4x^3\): coincide, así que sí.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: edo0-e2
tipo: escalon
nivel: 1
pregunta: ¿De qué orden es \(y''' - y' = \sin x\)?
respuesta: 3
tolerancia: 0
pista: Busca la derivada con más primas.
solucion: Aparece \(y'''\): orden 3.
paso: Aparece \(y'''\): orden 3.
```

```practica
id: edo0-e3
tipo: escalon
nivel: 2
pregunta: ¿Cuál de estas funciones es solución de \(y' = 3y\)?
opciones:
- \(y = 3e^{x}\)
- [x] \(y = e^{3x}\)
- \(y = x^3\)
- \(y = e^{x/3}\)
pista: Deriva cada una y mira si te da el triple de la función.
solucion: \(y = e^{3x}\) da \(y' = 3e^{3x} = 3y\). Las demás no: por ejemplo \(3e^x\) da \(y' = 3e^x = y\), no \(3y\).
paso: \(y = e^{3x}\) da \(y' = 3e^{3x} = 3y\). Las demás no: por ejemplo \(3e^x\) da \(y' = 3e^x = y\), no \(3y\).
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: edo0-e4
tipo: escalon
nivel: 2
pregunta: ¿Es lineal la ecuación \(y' + y^2 = x\)?
opciones:
- Sí
- [x] No
pista: Mira la potencia a la que aparece \(y\).
solucion: No: aparece \(y^2\). En una lineal, \(y\) y sus derivadas van solo a la primera potencia.
paso: No: aparece \(y^2\). En una lineal, \(y\) y sus derivadas van solo a la primera potencia.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: edo0-e5
tipo: escalon
nivel: 3
pregunta: ¿Para qué valor de \(r\) es \(y = e^{rx}\) solución de \(y' + 4y = 0\)?
respuesta: -4
tolerancia: 0
pista: Sustituye: \(re^{rx} + 4e^{rx} = 0\).
solucion: \(e^{rx}(r + 4) = 0\), y como \(e^{rx} \neq 0\), \(r = -4\).
paso: \(e^{rx}(r + 4) = 0\), y como \(e^{rx} \neq 0\), \(r = -4\).
```

```practica
id: edo0-e6
tipo: escalon
nivel: 3
pregunta: La familia \(y = Ce^{3x}\) resuelve \(y' = 3y\). Escribe la solución que cumple \(y(0) = 5\).
expresion: 5e^(3x)
pista: Evalúa la familia en \(x = 0\): queda \(C\).
solucion: \(y(0) = C = 5\), así que \(y = 5e^{3x}\).
paso: \(y(0) = C = 5\), así que \(y = 5e^{3x}\).
```

```practica
id: edo0-e7
tipo: escalon
nivel: 4
pregunta: \(y = e^{rx}\) es solución de \(y'' - y' - 6y = 0\) para dos valores de \(r\). Escribe el **positivo**.
respuesta: 3
tolerancia: 0
pista: Sustituye y llegas a \(r^2 - r - 6 = 0\). Factoriza.
solucion: \(r^2 - r - 6 = (r - 3)(r + 2) = 0\): \(r = 3\) o \(r = -2\).
paso: \(r^2 - r - 6 = (r - 3)(r + 2) = 0\): \(r = 3\) o \(r = -2\).
```

```practica
id: edo0-e8
tipo: escalon
nivel: 4
pregunta: \(y = C_1e^{x} + C_2e^{-x}\) resuelve \(y'' - y = 0\). Escribe la solución con \(y(0) = 0\) y \(y'(0) = 2\).
expresion: e^x - e^(-x)
pista: Plantea \(C_1 + C_2 = 0\) y \(C_1 - C_2 = 2\).
solucion: \(C_1 = 1\), \(C_2 = -1\): \(y = e^{x} - e^{-x}\) (que también se escribe \(2\sinh x\)).
paso: \(C_1 = 1\), \(C_2 = -1\): \(y = e^{x} - e^{-x}\) (que también se escribe \(2\sinh x\)).
```

```practica
id: edo0-e9
tipo: escalon
nivel: 5
pregunta: La familia \(y = \dfrac{1}{C - x}\) resuelve \(y' = y^2\). Escribe la solución que cumple \(y(0) = \tfrac{1}{2}\).
expresion: 1/(2 - x)
intervalo: -1..1.5
pista: \(y(0) = 1/C\). ¿Qué \(C\) da \(\tfrac12\)?
solucion: \(1/C = 1/2\), así que \(C = 2\) y \(y = \dfrac{1}{2 - x}\). Solo vale para \(x < 2\): en \(x = 2\) la solución se dispara.
paso: \(1/C = 1/2\), así que \(C = 2\) y \(y = \dfrac{1}{2 - x}\). Solo vale para \(x < 2\): en \(x = 2\) la solución se dispara.
```

### Tema 5: ¿Es solución o no? Y una aplicación real · Aplicación · 20 min

#### Explicación

En problemas reales de circuitos, enfriamiento o crecimiento poblacional, el modelo nace como una razón de cambio y la solución describe cómo evoluciona la magnitud en el tiempo. Identificar el orden, la linealidad y si una función propuesta satisface el modelo te permite validar cualquier resultado antes de usarlo.

**Mezcla.** Aquí ya no te dicen qué hacer: decide tú.

![Ley de enfriamiento de Newton dT/dt = -k(T - Ta): curva exponencial convergiendo a la temperatura ambiente Ta](/content/figures/math-editorial/ed-m0-enfriamiento-newton.svg)

#### Ejemplos

```practica
id: edo0-mix1
tipo: mezcla
nivel: 3
pregunta: ¿Cuál **no** es solución de \(y'' + 4y = 0\)?
opciones:
- \(y = \sin 2x\)
- \(y = \cos 2x\)
- \(y = 3\sin 2x - \cos 2x\)
- [x] \(y = \cos x\)
pista: Para \(\cos(kx)\), la segunda derivada es \(-k^2\cos(kx)\). ¿Qué \(k\) cancela el \(4y\)?
solucion: Con \(y = \cos x\): \(y'' + 4y = -\cos x + 4\cos x = 3\cos x \neq 0\). Las otras tres tienen \(k = 2\) y se cancelan.
paso: Con \(y = \cos x\): \(y'' + 4y = -\cos x + 4\cos x = 3\cos x \neq 0\). Las otras tres tienen \(k = 2\) y se cancelan.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: edo0-mix2
tipo: mezcla
nivel: 4
pregunta: ¿\(y = x\,e^{x}\) es solución de \(y'' - 2y' + y = 0\)?
opciones:
- [x] Sí
- No
pista: \(y' = e^{x}(1 + x)\) y \(y'' = e^{x}(2 + x)\).
solucion: \(e^{x}\big[(2 + x) - 2(1 + x) + x\big] = e^{x}\cdot 0 = 0\). Sí lo es.
paso: \(e^{x}\big[(2 + x) - 2(1 + x) + x\big] = e^{x}\cdot 0 = 0\). Sí lo es.
paso: Verifica unidades y consistencia del resultado.
```

**Aplicación: el café que se enfría.** La ley de enfriamiento de Newton dice que un objeto se enfría más rápido cuanto más caliente está respecto al ambiente: \(T' = -k\,(T - T_a)\). Para un café a \(90\,^\circ\text{C}\) en una sala a \(20\,^\circ\text{C}\), con \(k = 0{,}1\) por minuto, la solución es \(T(t) = 20 + 70e^{-0{,}1t}\). Compruébalo: \(T' = -7e^{-0{,}1t}\) y \(-0{,}1(T - 20) = -0{,}1\cdot 70e^{-0{,}1t} = -7e^{-0{,}1t}\). Coinciden. Zill lo plantea en la sección 1.3 ([PDF 37](libro:zill-edo#37)).

```practica
id: edo0-cafe
tipo: escalon
nivel: 3
pregunta: Con \(T(t) = 20 + 70e^{-0{,}1t}\), ¿a qué temperatura (en °C) está el café a los 10 minutos?
respuesta: 45.75
tolerancia: 1%
pista: \(e^{-1} \approx 0{,}368\).
solucion: \(T(10) = 20 + 70e^{-1} \approx 20 + 25{,}75 = 45{,}75\,^\circ\text{C}\).
paso: \(T(10) = 20 + 70e^{-1} \approx 20 + 25{,}75 = 45{,}75\,^\circ\text{C}\).
```

## Problemas de tu libro

Las respuestas de los impares están en el PDF desde la página [**403**](libro:zill-edo#403) («Ejercicios 1.1» y «Ejercicios 1.2»).

| Sección | Página (PDF) | Qué practicas | Para comprobar |
|---|---|---|---|
| Ejercicios 1.1 | [26](libro:zill-edo#26) | 1–8 orden y linealidad · 15–18 comprobar una solución | 1–17 impares |
| Ejercicios 1.1 | [27](libro:zill-edo#27) | 27–30 valores de \(m\) para \(y = e^{mx}\) | 27, 29 |
| Ejercicios 1.2 | [33](libro:zill-edo#33) | 1–14 elegir la constante con una condición inicial | 1–13 impares |

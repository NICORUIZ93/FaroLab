# Módulo 2: Variables separables

**Objetivo:** resolver ecuaciones de la forma \(\dfrac{dy}{dx} = g(x)\,h(y)\) separando las variables e integrando.

**Fuente:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), sección 2.2 ([PDF 61–66](libro:zill-edo#61)).

**Cómo están escritos los pasos:** cada paso hace **una sola operación** y dice qué regla usa. Las reglas están en la tabla del Tema 1.

**Vienes de:** [Módulo 1: Integración directa: cuando la derivada solo depende de x](/curso/ecuaciones-diferenciales/1).

**Sigues con:** [Módulo 3: Ecuaciones lineales de primer orden y el factor integrante](/curso/ecuaciones-diferenciales/3).

## Aprende construyendo

### Tema 1: Reglas necesarias para separar e integrar · Fundamentos · 15 min

#### Explicación
Estas son todas las reglas que usa el capítulo. Si fallas alguna práctica de este tema, repasa la [integración directa](/curso/ecuaciones-diferenciales/1) antes de seguir.

| # | Regla | Qué dice |
|---|---|---|
| R1 | Integral de \(1/u\) | \(\displaystyle\int \frac{du}{u} = \ln\lvert u\rvert + C\) |
| R2 | Integral de una potencia | \(\displaystyle\int u^n\,du = \frac{u^{n+1}}{n+1} + C\), si \(n \ne -1\) |
| R3 | Integral de una constante | \(\displaystyle\int k\,du = k\,u + C\) |
| R4 | Integrales trigonométricas | \(\displaystyle\int \cos u\,du = \sin u + C\) y \(\displaystyle\int \sin u\,du = -\cos u + C\) |
| R5 | Integral de \(e^{u}\) | \(\displaystyle\int e^{u}\,du = e^{u} + C\) |
| R5b | Integral de \(e^{ku}\) (\(k\) un número) | \(\displaystyle\int e^{ku}\,du = \frac{1}{k}\,e^{ku} + C\). Se comprueba derivando: \(\left(\frac{1}{k}e^{ku}\right)' = \frac{1}{k}\,e^{ku}\cdot k = e^{ku}\) |
| R6 | Integral del arcotangente | \(\displaystyle\int \frac{du}{1 + u^2} = \arctan u + C\) |
| R7 | \(e\) deshace a \(\ln\) | \(e^{\ln u} = u\) (para \(u > 0\)) |
| R8 | \(\ln\) deshace a \(e\) | \(\ln\left(e^{u}\right) = u\) |
| R9 | Exponente con suma | \(e^{a + b} = e^{a}\,e^{b}\) |
| R11 | \(\tan\) deshace a \(\arctan\) | \(\tan(\arctan u) = u\) |
| R12 | Valor absoluto | si \(\lvert u\rvert = c\) con \(c > 0\), entonces \(u = c\) o \(u = -c\); se escribe \(u = \pm c\) |

![Caja de herramientas algebraicas para EDO separables: factorización, leyes de potencias, logaritmos e integrales inmediatas](/content/figures/math-editorial/ed-m2-prerequisitos-separables.svg)

#### Ejemplos

```practica
id: edo2-pre1
tipo: gancho
nivel: 1
pregunta: Calcula \(\displaystyle\int \frac{dy}{y}\) (para \(y > 0\)). Escribe la respuesta en función de \(y\).
expresion: ln(y)
variable: y
constante: si
pista: Es la regla R1 con \(u = y\).
paso: Se aplica la regla R1 con \(u = y\): \(\displaystyle\int \frac{dy}{y} = \ln\lvert y\rvert + C\).
paso: Como \(y > 0\), el valor absoluto no cambia nada: \(\lvert y\rvert = y\).
paso: Resultado: \(\ln y + C\).
```

```practica
id: edo2-pre2
tipo: gancho
nivel: 1
pregunta: Si \(\ln y = 3x\), ¿cuánto vale \(y\)?
expresion: e^(3x)
pista: Eleva \(e\) a cada lado y usa la regla R7.
paso: Se parte de \(\ln y = 3x\).
paso: Se eleva \(e\) a cada lado de la igualdad: \(e^{\ln y} = e^{3x}\).
paso: Se simplifica el lado izquierdo con la regla R7 (\(e^{\ln u} = u\)): \(e^{\ln y} = y\).
paso: Resultado: \(y = e^{3x}\).
```

```practica
id: edo2-pre3
tipo: gancho
nivel: 1
pregunta: Escribe \(e^{x^2 + 5}\) como un producto. ¿Por qué número queda multiplicado \(e^{x^2}\)? (Responde con el valor numérico, por ejemplo 148,4.)
respuesta: 148.41
tolerancia: 0.5%
pista: Regla R9 con \(a = x^2\) y \(b = 5\).
paso: Se aplica la regla R9 (\(e^{a + b} = e^{a}e^{b}\)) con \(a = x^2\) y \(b = 5\): \(e^{x^2 + 5} = e^{x^2}\,e^{5}\).
paso: El número que multiplica es \(e^{5}\).
paso: Con calculadora: \(e^{5} \approx 148{,}41\).
```

#### Comprueba que funciona

Las integrales de \(1/y\), \(y^n\) y \(e^{ky}\) deben coincidir con la tabla. Conserva el valor absoluto en \(\ln|y|\) hasta conocer el signo de la solución.

### Tema 2: Reconocer y separar variables · Fundamentos · 30 min

#### Explicación
```video
id: _qfPVq9o_F0
inicio: 0:00
titulo: Variables separables: método para resolver ecuaciones diferenciales de primer orden. Ejemplos
canal: Matemáticas sencillas
datos: 281 636 vistas · 4107 me gusta · 19 min (datos de YouTube, 8 dic 2026). Elegido tras leer su transcripción: definición, cómo reconocerla y el ejemplo dy/dx = 2xy resuelto en pasos numerados, con la comprobación al final.
```

**Definición** (Zill, Definición 2.2.1, [PDF 61](libro:zill-edo#61)): una ecuación de primer orden es **separable** si se puede escribir como

\[
\frac{dy}{dx} = g(x)\,h(y)
\]

es decir, un factor que solo tiene \(x\) multiplicado por otro que solo tiene \(y\).

**Método** (Zill, [PDF 62](libro:zill-edo#62)): pasar todo lo de \(y\) a un lado y todo lo de \(x\) al otro, e integrar cada lado:

\[
\int \frac{dy}{h(y)} = \int g(x)\,dx
\]

#### Ejemplos

```pasos
titulo: Resolver \(\dfrac{dy}{dx} = x\,y\)
paso: **Reconocer.** El lado derecho es \(x\) multiplicado por \(y\). Entonces \(g(x) = x\) y \(h(y) = y\): es separable.
paso: **Pasar \(dx\) a la derecha.** Se multiplican los dos lados por \(dx\): \(dy = x\,y\,dx\).
paso: **Pasar \(y\) a la izquierda.** Se dividen los dos lados entre \(y\): \(\dfrac{dy}{y} = x\,dx\). Dividir entre \(y\) solo se puede si \(y \ne 0\); el caso \(y = 0\) se revisa al final.
paso: **Poner la integral a cada lado.** \(\displaystyle\int \frac{dy}{y} = \int x\,dx\).
paso: **Integrar el lado izquierdo** con la regla R1: \(\displaystyle\int \frac{dy}{y} = \ln\lvert y\rvert + C_1\).
paso: **Integrar el lado derecho** con la regla R2 (\(n = 1\)): \(\displaystyle\int x\,dx = \frac{x^{2}}{2} + C_2\).
paso: **Escribir la igualdad.** \(\ln\lvert y\rvert + C_1 = \dfrac{x^2}{2} + C_2\).
paso: **Pasar \(C_1\) a la derecha.** Se resta \(C_1\) a los dos lados: \(\ln\lvert y\rvert = \dfrac{x^2}{2} + C_2 - C_1\).
paso: **Juntar las constantes.** \(C_2 - C_1\) es una sola constante cualquiera; se llama \(C\): \(\ln\lvert y\rvert = \dfrac{x^2}{2} + C\). Por esto, desde ahora se escribe una sola constante.
paso: **Elevar \(e\) a cada lado.** \(e^{\ln\lvert y\rvert} = e^{\frac{x^2}{2} + C}\).
paso: **Simplificar la izquierda** con la regla R7 (\(e^{\ln u} = u\)): \(\lvert y\rvert = e^{\frac{x^2}{2} + C}\).
paso: **Separar el exponente** con la regla R9 (\(e^{a+b} = e^{a}e^{b}\)): \(\lvert y\rvert = e^{C}\,e^{x^2/2}\).
paso: **Quitar el valor absoluto** con la regla R12: \(y = \pm\,e^{C}\,e^{x^2/2}\).
paso: **Renombrar la constante.** \(\pm e^{C}\) es un número fijo distinto de cero; se llama \(A\): \(y = A\,e^{x^2/2}\).
paso: **Revisar el caso \(y = 0\).** Si \(y = 0\): el lado izquierdo es \(y' = 0\) y el derecho es \(x\cdot 0 = 0\). Cumple. Y \(y = 0\) es \(y = A\,e^{x^2/2}\) con \(A = 0\).
paso: **Solución general.** \(y = A\,e^{x^2/2}\), con \(A\) cualquier número.
paso: **Comprobar: derivar.** La derivada de \(e^{x^2/2}\) es \(e^{x^2/2}\) por la derivada del exponente (regla de la cadena), y la derivada de \(\frac{x^2}{2}\) es \(x\). Entonces \(y' = A\,e^{x^2/2}\cdot x\).
paso: **Comprobar: comparar.** \(A\,e^{x^2/2}\cdot x = x\cdot\big(A\,e^{x^2/2}\big) = x\,y\). Es igual al lado derecho de la ecuación. ✓
```

**Verlo en el campo de direcciones** (Zill 2.1, [PDF 51–52](libro:zill-edo#51)). En cada punto \((x, y)\) se dibuja una rayita con la pendiente que dice la ecuación, \(x\,y\). Una solución es una curva que en cada punto sigue esa rayita. Toca un punto y mira la solución \(y = A\,e^{x^2/2}\) que pasa por él: cada punto elige su \(A\).

```animacion
campo-xy
```

#### Comprueba que funciona

En cada ecuación, identifica un factor que dependa solo de \(x\) y otro solo de \(y\). Después de separar, verifica que las variables queden en lados distintos antes de integrar.

### Tema 3: Construir la solución general paso a paso · Aplicación · 45 min

#### Explicación
En una ecuación separable \(g(y)\,dy = f(x)\,dx\), el objetivo es agrupar todo lo que depende de \(y\) en un miembro y todo lo que depende de \(x\) en el otro antes de integrar ambos lados. Agrega una sola constante \(C\) en el lado de \(x\) y despeja \(y\) de forma explícita cuando sea algebraicamente posible.

Cada nivel agrega **una sola** cosa nueva (marcada con «Lo nuevo»). Los pasos que se repiten se escriben completos.

![Cuatro pasos para construir la solución general de una EDO separable: factorizar, separar, integrar con una sola +C y despejar](/content/figures/math-editorial/ed-m2-solucion-general-pasos.svg)

#### Ejemplos

```pasos
titulo: Nivel 1 · \(y' = 2y\) — la constante dentro del exponencial
paso: **Reconocer.** \(y' = 2\cdot y\): \(g(x) = 2\) y \(h(y) = y\). Es separable.
paso: **Cambiar \(y'\) por \(\dfrac{dy}{dx}\).** \(\dfrac{dy}{dx} = 2y\).
paso: **Pasar \(dx\) a la derecha.** Se multiplica por \(dx\): \(dy = 2y\,dx\).
paso: **Pasar \(y\) a la izquierda.** Se divide entre \(y\) (supone \(y \ne 0\)): \(\dfrac{dy}{y} = 2\,dx\).
paso: **Poner la integral a cada lado.** \(\displaystyle\int \frac{dy}{y} = \int 2\,dx\).
paso: **Integrar la izquierda** con R1: \(\ln\lvert y\rvert\).
paso: **Integrar la derecha** con R3: \(2x\).
paso: **Escribir la igualdad con una constante.** \(\ln\lvert y\rvert = 2x + C\).
paso: **Elevar \(e\) a cada lado.** \(e^{\ln\lvert y\rvert} = e^{2x + C}\).
paso: **Simplificar la izquierda** con R7: \(\lvert y\rvert = e^{2x + C}\).
paso: **Lo nuevo: separar el exponente** con R9: \(e^{2x + C} = e^{C}\,e^{2x}\). Queda \(\lvert y\rvert = e^{C}\,e^{2x}\). La constante sale del exponente y pasa a multiplicar.
paso: **Quitar el valor absoluto** con R12: \(y = \pm e^{C}\,e^{2x}\).
paso: **Renombrar.** \(A = \pm e^{C}\). Con \(A = 0\) se incluye \(y = 0\), que también cumple (\(0 = 2\cdot 0\)): \(y = A\,e^{2x}\).
paso: **Comprobar.** Derivar: \(y' = A\,e^{2x}\cdot 2 = 2\,\big(A\,e^{2x}\big) = 2y\). ✓
```

```pasos
titulo: Nivel 2 · \(y' = \dfrac{x}{y}\) — la solución puede quedar implícita
paso: **Reconocer.** \(\dfrac{x}{y} = x\cdot\dfrac{1}{y}\): \(g(x) = x\) y \(h(y) = \dfrac{1}{y}\). Es separable.
paso: **Cambiar \(y'\) por \(\dfrac{dy}{dx}\).** \(\dfrac{dy}{dx} = \dfrac{x}{y}\).
paso: **Pasar \(dx\) a la derecha.** \(dy = \dfrac{x}{y}\,dx\).
paso: **Pasar \(y\) a la izquierda.** Se multiplican los dos lados por \(y\): \(y\,dy = x\,dx\).
paso: **Poner la integral a cada lado.** \(\displaystyle\int y\,dy = \int x\,dx\).
paso: **Integrar la izquierda** con R2 (\(n = 1\)): \(\dfrac{y^2}{2}\).
paso: **Integrar la derecha** con R2 (\(n = 1\)): \(\dfrac{x^2}{2}\).
paso: **Escribir la igualdad con una constante.** \(\dfrac{y^2}{2} = \dfrac{x^2}{2} + C\).
paso: **Quitar los denominadores.** Se multiplican los dos lados por 2: \(y^2 = x^2 + 2C\).
paso: **Renombrar.** \(2C\) es otra constante cualquiera; se llama \(K\): \(y^2 = x^2 + K\).
paso: **Lo nuevo: no hace falta despejar \(y\).** La relación \(y^2 = x^2 + K\) ya es la solución. Se llama **solución implícita** porque \(y\) no quedó sola.
paso: **Comprobar: derivar el lado izquierdo.** \(y\) depende de \(x\), así que la derivada de \(y^2\) es \(2y\) por la derivada de \(y\) (regla de la cadena): \(2y\,y'\).
paso: **Comprobar: derivar el lado derecho.** La derivada de \(x^2 + K\) es \(2x\) (la constante \(K\) da cero).
paso: **Comprobar: igualar y despejar.** \(2y\,y' = 2x\). Se divide entre \(2y\): \(y' = \dfrac{x}{y}\). Es la ecuación original. ✓
```

```pasos
titulo: Nivel 3 · \(y' = y^2\) — una solución que se pierde al dividir
paso: **Reconocer.** \(y' = 1\cdot y^2\): \(g(x) = 1\) y \(h(y) = y^2\). Es separable.
paso: **Cambiar \(y'\) por \(\dfrac{dy}{dx}\) y pasar \(dx\).** \(dy = y^2\,dx\).
paso: **Pasar \(y^2\) a la izquierda.** Se divide entre \(y^2\): \(\dfrac{dy}{y^2} = dx\). **Esto supone \(y \ne 0\).**
paso: **Escribir como potencia.** \(\dfrac{1}{y^2} = y^{-2}\), así que \(\displaystyle\int y^{-2}\,dy = \int dx\).
paso: **Integrar la izquierda** con R2 (\(n = -2\)): \(\dfrac{y^{-2+1}}{-2+1} = \dfrac{y^{-1}}{-1}\).
paso: **Simplificar.** \(\dfrac{y^{-1}}{-1} = -y^{-1} = -\dfrac{1}{y}\).
paso: **Integrar la derecha** con R3 (\(k = 1\)): \(x\).
paso: **Escribir la igualdad con una constante.** \(-\dfrac{1}{y} = x + C\).
paso: **Cambiar el signo.** Se multiplican los dos lados por \(-1\): \(\dfrac{1}{y} = -x - C\).
paso: **Invertir los dos lados.** Si \(\frac{1}{y} = w\), entonces \(y = \frac{1}{w}\): \(y = \dfrac{1}{-x - C}\).
paso: **Sacar el signo del denominador.** \(-x - C = -(x + C)\), así que \(y = \dfrac{1}{-(x + C)} = \dfrac{-1}{x + C}\).
paso: **Lo nuevo: revisar lo que se dividió.** Con \(y = 0\): \(y' = 0\) y \(y^2 = 0\). Cumple la ecuación.
paso: **¿Sale de la fórmula?** \(\dfrac{-1}{x + C}\) nunca vale cero, porque el numerador es \(-1\). Ningún \(C\) da \(y = 0\): esa solución se perdió al dividir. Zill la llama *pérdida de una solución* ([PDF 63](libro:zill-edo#63)).
paso: **Respuesta completa.** \(y = \dfrac{-1}{x + C}\), y además \(y = 0\).
```

```pasos
titulo: Nivel 4 · \(y' = y\cos x\) con \(y(0) = 2\) — usar la condición inicial
paso: **Reconocer.** \(g(x) = \cos x\) y \(h(y) = y\). Es separable.
paso: **Separar.** Se multiplica por \(dx\) y se divide entre \(y\): \(\dfrac{dy}{y} = \cos x\,dx\).
paso: **Poner la integral a cada lado.** \(\displaystyle\int \frac{dy}{y} = \int \cos x\,dx\).
paso: **Integrar la izquierda** con R1: \(\ln\lvert y\rvert\).
paso: **Integrar la derecha** con R4: \(\sin x\).
paso: **Escribir la igualdad con una constante.** \(\ln\lvert y\rvert = \sin x + C\).
paso: **Elevar \(e\) a cada lado.** \(e^{\ln\lvert y\rvert} = e^{\sin x + C}\).
paso: **Simplificar la izquierda** con R7: \(\lvert y\rvert = e^{\sin x + C}\).
paso: **Separar el exponente** con R9: \(\lvert y\rvert = e^{C}\,e^{\sin x}\).
paso: **Quitar el valor absoluto** con R12: \(y = \pm e^{C}\,e^{\sin x}\).
paso: **Renombrar.** \(A = \pm e^{C}\): \(y = A\,e^{\sin x}\).
paso: **Lo nuevo: usar \(y(0) = 2\).** «\(y(0) = 2\)» significa: cuando \(x = 0\), \(y = 2\). Se reemplazan: \(2 = A\,e^{\sin 0}\).
paso: **Calcular \(\sin 0\).** \(\sin 0 = 0\), así que \(2 = A\,e^{0}\).
paso: **Calcular \(e^{0}\).** \(e^{0} = 1\), así que \(2 = A\cdot 1 = A\).
paso: **Respuesta.** \(y = 2\,e^{\sin x}\). Zill resuelve un problema con valor inicial en el Ejemplo 4 ([PDF 63](libro:zill-edo#63)).
paso: **Comprobar la condición.** \(y(0) = 2\,e^{\sin 0} = 2\,e^{0} = 2\). ✓
paso: **Comprobar la ecuación.** \(y' = 2\,e^{\sin x}\cdot\cos x = \big(2\,e^{\sin x}\big)\cos x = y\cos x\). ✓
```

```pasos
titulo: Nivel 5 · \(y' = e^{x - y}\) — primero hay que hacer visible el producto
paso: **Lo nuevo: la ecuación no parece separable a primera vista.** \(e^{x - y}\) es un solo exponencial, no un producto.
paso: **Escribir el exponente como suma.** \(x - y = x + (-y)\).
paso: **Separar el exponente** con R9: \(e^{x + (-y)} = e^{x}\,e^{-y}\). Ahora sí: \(g(x) = e^{x}\) y \(h(y) = e^{-y}\).
paso: **Pasar \(dx\) a la derecha.** \(dy = e^{x}\,e^{-y}\,dx\).
paso: **Pasar \(e^{-y}\) a la izquierda.** Dividir entre \(e^{-y}\) es multiplicar por \(e^{y}\), porque \(e^{-y}\,e^{y} = e^{0} = 1\): \(e^{y}\,dy = e^{x}\,dx\).
paso: **Poner la integral a cada lado.** \(\displaystyle\int e^{y}\,dy = \int e^{x}\,dx\).
paso: **Integrar los dos lados** con R5: \(e^{y} = e^{x} + C\).
paso: **Aplicar \(\ln\) a los dos lados.** \(\ln(e^{y}) = \ln(e^{x} + C)\).
paso: **Simplificar la izquierda** con R8: \(y = \ln(e^{x} + C)\).
paso: **Cuidado:** \(\ln(e^{x} + C)\) **no** se puede separar en \(\ln e^{x} + \ln C\). El logaritmo de una suma no es la suma de los logaritmos.
```

#### Comprueba que funciona

Al terminar cada nivel, deriva la solución obtenida y sustituye \(y\) y \(y'\) en la ecuación original. Anota por separado cualquier solución que se haya excluido al dividir.

### Tema 4: Aplicar condiciones iniciales · Aplicación · 45 min

#### Explicación
Una condición inicial \(y(x_0) = y_0\) selecciona una única curva dentro de la familia general de soluciones. Sustituye \(x = x_0\) y \(y = y_0\) justo después de integrar (antes o después de despejar \(y\), lo que sea más limpio) para despejar \(C\) y comprobar que el resultado cumple el punto dado.

Escribe funciones así: `2e^(3x)`, `sqrt(x^3 + 4)`, `ln(e^x + 1)`, `tan(sin(x))`. Si te rindes, la solución aparece paso por paso.

![Selección de una única curva solución mediante la condición inicial y(x0) = y0 dentro de una familia uniparamétrica](/content/figures/math-editorial/ed-m2-pvi-curva-unica.svg)

#### Ejemplos

```practica
id: edo2-e1
tipo: escalon
nivel: 1
pregunta: Resuelve \(y' = 3y\) con \(y(0) = 2\).
expresion: 2e^(3x)
pista: Igual que el nivel 1, con 3 en lugar de 2. Al final usa \(y(0) = 2\).
paso: Separar: \(\dfrac{dy}{y} = 3\,dx\).
paso: Poner la integral a cada lado: \(\displaystyle\int \frac{dy}{y} = \int 3\,dx\).
paso: Integrar la izquierda con R1: \(\ln\lvert y\rvert\).
paso: Integrar la derecha con R3: \(3x\).
paso: Igualdad con una constante: \(\ln\lvert y\rvert = 3x + C\).
paso: Elevar \(e\) a cada lado: \(e^{\ln\lvert y\rvert} = e^{3x + C}\).
paso: Simplificar la izquierda con R7: \(\lvert y\rvert = e^{3x + C}\).
paso: Separar el exponente con R9: \(\lvert y\rvert = e^{C}\,e^{3x}\).
paso: Quitar el valor absoluto con R12: \(y = \pm e^{C}\,e^{3x}\).
paso: Renombrar \(A = \pm e^{C}\): \(y = A\,e^{3x}\).
paso: Usar \(y(0) = 2\) (cuando \(x = 0\), \(y = 2\)): \(2 = A\,e^{3\cdot 0}\).
paso: Calcular el exponente: \(3\cdot 0 = 0\), así que \(2 = A\,e^{0}\).
paso: Calcular \(e^{0} = 1\): \(2 = A\).
paso: Respuesta: \(y = 2e^{3x}\).
```

```practica
id: edo2-e3
tipo: escalon
nivel: 2
pregunta: Resuelve \(y' = -2xy\) con \(y(0) = 1\).
expresion: e^(-x^2)
pista: Separa: \(\dfrac{dy}{y} = -2x\,dx\).
paso: Separar: \(\dfrac{dy}{y} = -2x\,dx\).
paso: Poner la integral a cada lado: \(\displaystyle\int \frac{dy}{y} = \int -2x\,dx\).
paso: Integrar la izquierda con R1: \(\ln\lvert y\rvert\).
paso: Integrar la derecha con R2 (\(n = 1\)): \(-2\cdot\dfrac{x^2}{2} = -x^2\).
paso: Igualdad con una constante: \(\ln\lvert y\rvert = -x^2 + C\).
paso: Elevar \(e\) a cada lado: \(e^{\ln\lvert y\rvert} = e^{-x^2 + C}\).
paso: Simplificar la izquierda con R7: \(\lvert y\rvert = e^{-x^2 + C}\).
paso: Separar el exponente con R9: \(\lvert y\rvert = e^{C}\,e^{-x^2}\).
paso: Quitar el valor absoluto con R12: \(y = \pm e^{C}\,e^{-x^2}\).
paso: Renombrar \(A = \pm e^{C}\): \(y = A\,e^{-x^2}\).
paso: Usar \(y(0) = 1\): \(1 = A\,e^{-0^2}\).
paso: Calcular: \(-0^2 = 0\) y \(e^{0} = 1\), así que \(1 = A\).
paso: Respuesta: \(y = e^{-x^2}\).
```

```practica
id: edo2-e4
tipo: escalon
nivel: 2
pregunta: Resuelve \(y' = \dfrac{y}{x}\) con \(y(1) = 3\) (para \(x > 0\)).
expresion: 3x
pista: Separa: \(\dfrac{dy}{y} = \dfrac{dx}{x}\).
paso: Separar: se multiplica por \(dx\) y se divide entre \(y\): \(\dfrac{dy}{y} = \dfrac{dx}{x}\).
paso: Poner la integral a cada lado: \(\displaystyle\int \frac{dy}{y} = \int \frac{dx}{x}\).
paso: Integrar la izquierda con R1: \(\ln\lvert y\rvert\).
paso: Integrar la derecha con R1: \(\ln x\) (como \(x > 0\), no hace falta el valor absoluto).
paso: Igualdad con una constante: \(\ln\lvert y\rvert = \ln x + C\).
paso: Elevar \(e\) a cada lado: \(e^{\ln\lvert y\rvert} = e^{\ln x + C}\).
paso: Simplificar la izquierda con R7: \(\lvert y\rvert = e^{\ln x + C}\).
paso: Separar el exponente con R9: \(\lvert y\rvert = e^{C}\,e^{\ln x}\).
paso: Simplificar \(e^{\ln x}\) con R7: \(e^{\ln x} = x\), así que \(\lvert y\rvert = e^{C}\,x\).
paso: Quitar el valor absoluto con R12: \(y = \pm e^{C}\,x\).
paso: Renombrar \(A = \pm e^{C}\): \(y = A\,x\).
paso: Usar \(y(1) = 3\): \(3 = A\cdot 1\), así que \(A = 3\).
paso: Respuesta: \(y = 3x\).
```

```practica
id: edo2-e5
tipo: escalon
nivel: 3
pregunta: Resuelve \(y' = \dfrac{x^2}{y}\) con \(y(0) = 2\). Escribe \(y\) despejada.
expresion: sqrt(2x^3/3 + 4)
pista: Separa: \(y\,dy = x^2\,dx\). Como \(y(0) = 2\) es positivo, al final toma la raíz positiva.
paso: Separar: se multiplica por \(dx\) y por \(y\): \(y\,dy = x^2\,dx\).
paso: Poner la integral a cada lado: \(\displaystyle\int y\,dy = \int x^2\,dx\).
paso: Integrar la izquierda con R2 (\(n = 1\)): \(\dfrac{y^2}{2}\).
paso: Integrar la derecha con R2 (\(n = 2\)): \(\dfrac{x^3}{3}\).
paso: Igualdad con una constante: \(\dfrac{y^2}{2} = \dfrac{x^3}{3} + C\).
paso: Usar \(y(0) = 2\), es decir \(x = 0\), \(y = 2\): \(\dfrac{2^2}{2} = \dfrac{0^3}{3} + C\).
paso: Calcular: \(\dfrac{4}{2} = 0 + C\), así que \(C = 2\).
paso: Reemplazar \(C\): \(\dfrac{y^2}{2} = \dfrac{x^3}{3} + 2\).
paso: Multiplicar los dos lados por 2: \(y^2 = \dfrac{2x^3}{3} + 4\).
paso: Sacar raíz cuadrada a los dos lados: \(y = \pm\sqrt{\dfrac{2x^3}{3} + 4}\).
paso: Elegir el signo: en \(x = 0\) debe dar \(y = 2\), que es positivo. Con \(+\): \(\sqrt{4} = 2\). ✓ Entonces \(y = \sqrt{\dfrac{2x^3}{3} + 4}\).
```

```practica
id: edo2-e6
tipo: escalon
nivel: 3
pregunta: Resuelve \(y' = e^{x - y}\) con \(y(0) = \ln 2\).
expresion: ln(e^x + 1)
pista: Primero escribe \(e^{x - y}\) como producto con R9.
paso: Escribir el exponente como suma: \(x - y = x + (-y)\).
paso: Separar el exponente con R9: \(e^{x - y} = e^{x}\,e^{-y}\). Ahora la ecuación es \(\dfrac{dy}{dx} = e^{x}\,e^{-y}\): separable.
paso: Pasar \(dx\) a la derecha: \(dy = e^{x}\,e^{-y}\,dx\).
paso: Pasar \(e^{-y}\) a la izquierda: dividir entre \(e^{-y}\) es multiplicar por \(e^{y}\) (porque \(e^{-y}\,e^{y} = e^{0} = 1\)): \(e^{y}\,dy = e^{x}\,dx\).
paso: Poner la integral a cada lado: \(\displaystyle\int e^{y}\,dy = \int e^{x}\,dx\).
paso: Integrar los dos lados con R5: \(e^{y} = e^{x} + C\).
paso: Usar \(y(0) = \ln 2\): \(e^{\ln 2} = e^{0} + C\).
paso: Simplificar: \(e^{\ln 2} = 2\) por R7, y \(e^{0} = 1\). Queda \(2 = 1 + C\), así que \(C = 1\).
paso: Reemplazar \(C\): \(e^{y} = e^{x} + 1\).
paso: Aplicar \(\ln\) a los dos lados: \(\ln(e^{y}) = \ln(e^{x} + 1)\).
paso: Simplificar la izquierda con R8 (\(\ln e^{u} = u\)): \(y = \ln(e^{x} + 1)\).
```

```practica
id: edo2-e7
tipo: escalon
nivel: 4
pregunta: Resuelve \(y' = y^2\) con \(y(0) = 1\).
expresion: 1/(1 - x)
intervalo: -2..0.8
pista: Del nivel 3: \(y = \dfrac{-1}{x + C}\).
paso: Del nivel 3, la solución general es \(y = \dfrac{-1}{x + C}\).
paso: Usar \(y(0) = 1\): \(1 = \dfrac{-1}{0 + C} = \dfrac{-1}{C}\).
paso: Multiplicar los dos lados por \(C\): \(C = -1\).
paso: Reemplazar \(C\): \(y = \dfrac{-1}{x + (-1)} = \dfrac{-1}{x - 1}\).
paso: Multiplicar arriba y abajo por \(-1\) (no cambia el valor): \(y = \dfrac{1}{-x + 1} = \dfrac{1}{1 - x}\).
paso: Ojo: en \(x = 1\) el denominador vale cero. La solución vale para \(x < 1\).
```

```practica
id: edo2-e8
tipo: escalon
nivel: 4
pregunta: Resuelve \(y' = (1 + y^2)\cos x\) con \(y(0) = 0\).
expresion: tan(sin(x))
pista: Separa y usa la regla R6 a la izquierda.
paso: Reconocer: \(g(x) = \cos x\) y \(h(y) = 1 + y^2\).
paso: Separar: se multiplica por \(dx\) y se divide entre \(1 + y^2\): \(\dfrac{dy}{1 + y^2} = \cos x\,dx\).
paso: Poner la integral a cada lado: \(\displaystyle\int \frac{dy}{1 + y^2} = \int \cos x\,dx\).
paso: Integrar la izquierda con R6: \(\arctan y\).
paso: Integrar la derecha con R4: \(\sin x\).
paso: Igualdad con una constante: \(\arctan y = \sin x + C\).
paso: Usar \(y(0) = 0\): \(\arctan 0 = \sin 0 + C\).
paso: Calcular: \(\arctan 0 = 0\) y \(\sin 0 = 0\), así que \(0 = 0 + C\) y \(C = 0\).
paso: Queda \(\arctan y = \sin x\).
paso: Aplicar \(\tan\) a los dos lados: \(\tan(\arctan y) = \tan(\sin x)\).
paso: Simplificar la izquierda con R11: \(y = \tan(\sin x)\).
```

```practica
id: edo2-e9
tipo: escalon
nivel: 5
pregunta: Resuelve \(y' = e^{2x + y}\) con \(y(0) = 0\).
expresion: -ln(3/2 - e^(2x)/2)
intervalo: -2..0.3
pista: Primero separa el exponente con R9: \(e^{2x + y} = e^{2x}e^{y}\).
paso: Separar el exponente con R9: \(e^{2x + y} = e^{2x}\,e^{y}\). Ahora \(g(x) = e^{2x}\) y \(h(y) = e^{y}\).
paso: Pasar \(dx\) a la derecha: \(dy = e^{2x}\,e^{y}\,dx\).
paso: Pasar \(e^{y}\) a la izquierda: dividir entre \(e^{y}\) es multiplicar por \(e^{-y}\): \(e^{-y}\,dy = e^{2x}\,dx\).
paso: Poner la integral a cada lado: \(\displaystyle\int e^{-y}\,dy = \int e^{2x}\,dx\).
paso: Integrar la izquierda con R5b (\(k = -1\)): \(\displaystyle\int e^{-y}\,dy = \frac{1}{-1}\,e^{-y} = -e^{-y}\).
paso: Integrar la derecha con R5b (\(k = 2\)): \(\displaystyle\int e^{2x}\,dx = \frac{1}{2}\,e^{2x}\).
paso: Igualdad con una constante: \(-e^{-y} = \dfrac{1}{2}e^{2x} + C\).
paso: Usar \(y(0) = 0\): \(-e^{0} = \dfrac{1}{2}e^{0} + C\), es decir, \(-1 = \dfrac{1}{2} + C\).
paso: Despejar: \(C = -1 - \dfrac{1}{2} = -\dfrac{3}{2}\).
paso: Reemplazar \(C\): \(-e^{-y} = \dfrac{1}{2}e^{2x} - \dfrac{3}{2}\).
paso: Multiplicar por \(-1\): \(e^{-y} = \dfrac{3}{2} - \dfrac{1}{2}e^{2x}\).
paso: Aplicar \(\ln\) a los dos lados: \(\ln\left(e^{-y}\right) = \ln\left(\dfrac{3}{2} - \dfrac{1}{2}e^{2x}\right)\).
paso: Simplificar la izquierda con R8: \(-y = \ln\left(\dfrac{3}{2} - \dfrac{1}{2}e^{2x}\right)\).
paso: Multiplicar por \(-1\): \(y = -\ln\left(\dfrac{3}{2} - \dfrac{1}{2}e^{2x}\right)\). Vale mientras lo de adentro del logaritmo sea positivo (\(x < \tfrac12\ln 3\)).
```

#### Comprueba que funciona

Sustituye el punto inicial en la solución particular y comprueba la ecuación diferencial. Revisa también que raíces y logaritmos estén definidos en el intervalo de la solución.

### Tema 5: Revisar soluciones perdidas y reconocer el método · Aplicación · 10 min

#### Explicación

Al separar variables suele ser necesario dividir por una expresión que contiene \(y\), como \(y - 2\) o \(y^2\). Ese paso supone que el divisor no es cero, por lo que puedes perder soluciones constantes (llamadas **soluciones singulares**). Sustituye aparte los ceros del divisor en la ecuación original para confirmar si también son soluciones válidas.

Al dividir por una expresión que contiene \(y\), comprueba aparte los valores que hacen cero esa expresión. Una ecuación puede admitirlos como soluciones aunque no aparezcan en la familia obtenida.

![Revisión de soluciones perdidas al dividir por h(y) = 0 en una ecuación diferencial separable](/content/figures/math-editorial/ed-m2-soluciones-singulares.svg)

#### Ejemplos

```practica
id: edo2-mix1
tipo: mezcla
nivel: 2
pregunta: \(y' = \cos x\). ¿Qué método es?
opciones:
- [x] Integración directa
- Variables separables
- Ninguno de los dos
pista: ¿Aparece \(y\) a la derecha?
paso: A la derecha solo hay \(x\): no aparece \(y\).
paso: Entonces basta integrar con R4: \(y = \displaystyle\int \cos x\,dx = \sin x + C\). Es integración directa.
```

```practica
id: edo2-mix2
tipo: mezcla
nivel: 3
pregunta: \(y' = y\sin x\). ¿Qué método es?
opciones:
- Integración directa
- [x] Variables separables
- Ninguno de los dos
pista: ¿Es un producto de «solo \(x\)» por «solo \(y\)»?
paso: A la derecha aparece \(y\): no es integración directa.
paso: El lado derecho es \(\sin x\) por \(y\): \(g(x) = \sin x\) y \(h(y) = y\). Es separable.
paso: Separar: \(\dfrac{dy}{y} = \sin x\,dx\).
paso: Integrar la izquierda con R1 (\(\ln\lvert y\rvert\)) y la derecha con R4 (\(-\cos x\)): \(\ln\lvert y\rvert = -\cos x + C\).
paso: Elevar \(e\) a cada lado: \(e^{\ln\lvert y\rvert} = e^{-\cos x + C}\).
paso: Simplificar la izquierda con R7: \(\lvert y\rvert = e^{-\cos x + C}\).
paso: Separar el exponente con R9: \(\lvert y\rvert = e^{C}\,e^{-\cos x}\).
paso: Quitar el valor absoluto (R12) y renombrar \(A = \pm e^{C}\): \(y = A\,e^{-\cos x}\).
```

```practica
id: edo2-mix3
tipo: mezcla
nivel: 3
pregunta: \(y' = x + y\). ¿Qué método es?
opciones:
- Integración directa
- Variables separables
- [x] Ninguno de los dos
pista: Una suma de \(x\) y \(y\), ¿se puede escribir como producto?
paso: Aparece \(y\) a la derecha, así que no es integración directa.
paso: \(x + y\) es una suma. No se puede escribir como \(g(x)\cdot h(y)\), así que no es separable.
paso: Es una ecuación **lineal** de primer orden; se resuelve en el capítulo 5.
```

#### Comprueba que funciona

Para clasificar una ecuación, separa primero los factores que dependen de \(x\) y de \(y\). Si hay una división por una expresión con \(y\), sustituye aparte sus ceros en la ecuación original.

### Tema 6: Practicar con ejercicios de Zill · Aplicación · 60 min

#### Explicación
Dominar las ecuaciones separables requiere identificar rápido si el lado derecho se factoriza como producto \(f(x)\,h(y)\). Si aparece una suma como \(x + y\) que no se puede factorizar, la ecuación no es separable y necesitarás otro método (como factor integrante lineal).

Resuelve en tu cuaderno y compara con las respuestas de los impares, que empiezan en [PDF 403](libro:zill-edo#403) (Ejercicios 2.2).

![Guía de diagnóstico para practicar ejercicios de ecuaciones separables de Zill: reconocimiento, separación, integración y verificación](/content/figures/math-editorial/ed-m2-guia-practica-zill.svg)

#### Ejemplos

| Ejercicios | Página | Problemas | Para comprobar |
|---|---|---|---|
| Zill 2.2 | [PDF 66](libro:zill-edo#66) | 1–22: resolver separando variables | impares |
| Zill 2.2 | [PDF 66](libro:zill-edo#66) | 23–28: con condición inicial | 23, 25, 27 |

#### Comprueba que funciona

Al comparar tu desarrollo con las respuestas, confirma la ecuación, la condición inicial y el intervalo donde cada expresión está definida.

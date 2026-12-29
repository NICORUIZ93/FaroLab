# Módulo 1: Integración directa: cuando la derivada solo depende de x

El caso más sencillo de todos: la ecuación te da la derivada como una función de \(x\) y nada más, \(y' = f(x)\). Para encontrar \(y\) solo hay que integrar. Aquí repasas las integrales que más se usan, aprendes a fijar la constante con una condición inicial e integras dos veces para resolver el lanzamiento vertical.

> 📖 **Lee en tu libro** (los enlaces abren el PDF en esa página, en tu red de casa): Zill (9.ª ed.), sección 2.2, el **Ejemplo 5** y el comentario sobre \(dy/dx = g(x)\) ([PDF 65](libro:zill-edo#65)); y la segunda ley de Newton en la sección 1.3 ([PDF 40–41](libro:zill-edo#40)).

**Para ir más allá:** [integración directa](https://www.youtube.com/watch?v=4I4pGVSMZ3w&t=58s).

**Necesitas:** el [capítulo 0](/curso/ecuaciones-diferenciales/0) y las integrales básicas ([Cálculo](/curso/calculo/0)).

**Al terminar podrás:**
- Reconocer una ecuación \(y' = f(x)\) y resolverla integrando.
- Usar la condición inicial para calcular la constante.
- Integrar dos veces una ecuación \(y'' = f(x)\) con dos condiciones.

**Vienes de:** [Módulo 0: ¿Qué es una ecuación diferencial? Comprobar soluciones](/curso/ecuaciones-diferenciales/0).

**Sigues con:** [Módulo 2: Variables separables](/curso/ecuaciones-diferenciales/2).

## Aprende construyendo

### Tema 1: Para arrancar · Fundamentos · 5 min

#### Explicación

El caso más sencillo de una ecuación diferencial es \(y' = f(x)\), donde la derivada depende solo de la variable independiente \(x\). Resolverla equivale a encontrar todas las antiderivadas de \(f(x)\) sumando una constante arbitraria \(C\), que representa la familia infinita de curvas desplazadas verticalmente.

```practica
id: edo1-gancho
tipo: gancho
nivel: 1
pregunta: Resuelve \(y' = 2\). Escribe \(y\) (puedes añadir \(+\,C\) o no).
expresion: 2x
constante: si
pista: ¿Qué función tiene derivada 2?
solucion: \(y = 2x + C\). La recta de pendiente 2, subida o bajada tanto como quieras.
paso: \(y = 2x + C\). La recta de pendiente 2, subida o bajada tanto como quieras.
paso: Resultado comprobado: 2x.
```

![Concepto de campo de direcciones: en cada punto (x, y) la EDO y′ = f(x, y) dibuja una pequeña flecha con esa pendiente](/content/figures/math-editorial/ed-m1-campo-pendientes-idea.svg)

#### Ejemplos

Aplica **Para arrancar** sobre un caso numérico con unidades explícitas y verifica el signo y orden de magnitud del resultado.

### Tema 2: La idea en pocas palabras · Fundamentos · 10 min

#### Explicación

**Cómo reconocerla:** después de despejar \(y'\), al otro lado **no aparece \(y\)**, solo \(x\): \(y' = x\cos x\), \(y' = e^{3x}\), \(y'' = 6x\).

**Cómo se resuelve:** integras los dos lados respecto a \(x\):

\[
y' = f(x) \quad\Longrightarrow\quad y = \int f(x)\,dx + C
\]

**La constante** aparece siempre, y la fija una condición inicial \(y(x_0) = y_0\): sustituyes y despejas \(C\).

**Orden 2:** \(y'' = f(x)\) se integra dos veces. Salen dos constantes, \(C_1\) y \(C_2\), y hacen falta dos condiciones, normalmente \(y(0)\) y \(y'(0)\).

![Línea de fase de una EDO autónoma y′ = f(y) mostrando equilibrios estable (sumidero), inestable (fuente) y semiestable](/content/figures/math-editorial/ed-m1-autonomas-linea-fase.svg)

#### Ejemplos

Si al otro lado aparece \(y\) (como en \(y' = xy\)), **no** es integración directa: eso es el capítulo 2.

#### Comprueba que funciona

```practica
id: ap-ecuaciones-diferenciales-1-2
pregunta: Resuelve \(y'=\cos x\) con \(y(0)=2\). ¿Cuánto vale \(y(\pi/2)\)?
respuesta: 3
tolerancia: 1%
pista: Integra ambos lados y usa la condición inicial.
solucion: \(y=\operatorname{sen}x+2\), así que vale 3.
paso: Integra ambos lados y usa la condición inicial.
paso: \(y=\operatorname{sen}x+2\), así que vale 3.
```

### Tema 3: La escalera resuelta · Fundamentos · 25 min

#### Explicación

**Escalón 1 · ●○○○○ — \(y' = 6x\).**

\(y = \int 6x\,dx = 3x^2 + C\).

**Escalón 2 · ●○○○○ — \(y' = x^3 - 4x + 1\).**

Término a término: \(y = \tfrac{x^4}{4} - 2x^2 + x + C\).

**Escalón 3 · ●●○○○ — \(y' = e^{3x}\).**

\(\int e^{ax}dx = \tfrac{1}{a}e^{ax}\): \(y = \tfrac13 e^{3x} + C\).

**Escalón 4 · ●●○○○ — \(y' = \cos 2x\).**

\(\int \cos(ax)\,dx = \tfrac{1}{a}\sin(ax)\): \(y = \tfrac12\sin 2x + C\).

**Escalón 5 · ●●●○○ — \(y' = \dfrac{1}{x}\).**

\(y = \ln|x| + C\). El valor absoluto permite \(x < 0\).

**Escalón 6 · ●●●○○ — \(y' = 4x\), con \(y(1) = 5\).**

\(y = 2x^2 + C\). Con \(x = 1\): \(2 + C = 5\), así que \(C = 3\). **\(y = 2x^2 + 3\).**

**Escalón 7 · ●●●●○ — \(y'' = 6x\).**

Primera vez: \(y' = 3x^2 + C_1\). Segunda vez: \(y = x^3 + C_1x + C_2\).

**Escalón 8 · ●●●●● — Lanzas una pelota hacia arriba a \(20\ \text{m/s}\) desde el suelo. ¿Qué altura máxima alcanza?**

La gravedad da \(h'' = -9{,}8\). Integrando: \(h' = -9{,}8t + 20\) (porque \(h'(0) = 20\)). Otra vez: \(h = -4{,}9t^2 + 20t\) (porque \(h(0) = 0\)). La altura es máxima cuando \(h' = 0\): \(t = 20/9{,}8 \approx 2{,}04\ \text{s}\), y ahí \(h \approx 20{,}4\ \text{m}\).

![Altura de la pelota en el tiempo, con su punto más alto](/content/figures/ecuaciones-diferenciales/lanzamiento.svg)

#### Ejemplos

> **Error común:** olvidar la constante y luego no poder cumplir la condición inicial. Escribe \(+\,C\) **justo** al integrar, no al final.

#### Comprueba que funciona

```practica
id: ap-ecuaciones-diferenciales-1-3
pregunta: Resuelve \(y'=4x^3-2x\) con \(y(1)=5\). ¿Cuánto vale \(y(2)\)?
respuesta: 17
tolerancia: 1%
pista: Integra y halla \(C\) con el punto dado.
solucion: \(y=x^4-x^2+5\), así que \(y(2)=17\).
paso: Integra y halla \(C\) con el punto dado.
paso: \(y=x^4-x^2+5\), así que \(y(2)=17\).
```

### Tema 4: Tu escalera · Fundamentos · 35 min

#### Explicación

Al integrar una ecuación de primer orden siempre aparece una constante \(C\) que describe toda la familia de soluciones. Cuando el problema entrega una condición inicial \(y(x_0) = y_0\), sustituyes ese punto para fijar el único valor de \(C\) cuya curva pasa exactamente por el estado inicial.

Si la pregunta no trae condición inicial, puedes escribir \(+\,C\) o dejarlo fuera: se acepta igual.

![Secuencia de análisis cualitativo para bosquejar soluciones de una EDO autónoma sin resolverla algebraicamente](/content/figures/math-editorial/ed-m1-flujo-cualitativo.svg)

#### Ejemplos

```practica
id: edo1-e1
tipo: escalon
nivel: 1
pregunta: Resuelve \(y' = 8x^3\).
expresion: 2x^4
constante: si
pista: \(\int x^n dx = \frac{x^{n+1}}{n+1}\).
solucion: \(y = 8\cdot\frac{x^4}{4} + C = 2x^4 + C\).
paso: \(y = 8\cdot\frac{x^4}{4} + C = 2x^4 + C\).
paso: Resultado comprobado: 2x^4.
```

```practica
id: edo1-e2
tipo: escalon
nivel: 1
pregunta: Resuelve \(y' = 5 - 2x\).
expresion: 5x - x^2
constante: si
pista: Integra cada término por separado.
solucion: \(y = 5x - x^2 + C\).
paso: \(y = 5x - x^2 + C\).
paso: Resultado comprobado: 5x - x^2.
```

```practica
id: edo1-e3
tipo: escalon
nivel: 2
pregunta: Resuelve \(y' = e^{-x}\).
expresion: -e^(-x)
constante: si
pista: \(\int e^{ax}dx = \frac{1}{a}e^{ax}\), con \(a = -1\).
solucion: \(y = -e^{-x} + C\). Compruébalo derivando: \((-e^{-x})' = e^{-x}\).
paso: \(y = -e^{-x} + C\). Compruébalo derivando: \((-e^{-x})' = e^{-x}\).
paso: Resultado comprobado: -e^(-x).
```

```practica
id: edo1-e4
tipo: escalon
nivel: 2
pregunta: Resuelve \(y' = \sin 3x\).
expresion: -cos(3x)/3
constante: si
pista: La integral de \(\sin(ax)\) es \(-\frac{1}{a}\cos(ax)\).
solucion: \(y = -\tfrac13\cos 3x + C\).
paso: \(y = -\tfrac13\cos 3x + C\).
paso: Resultado comprobado: -cos(3x)/3.
```

```practica
id: edo1-e5
tipo: escalon
nivel: 3
pregunta: Resuelve \(y' = \dfrac{3}{x} + \sqrt{x}\) para \(x > 0\).
expresion: 3ln(x) + (2/3)x^(3/2)
constante: si
pista: \(\sqrt{x} = x^{1/2}\).
solucion: \(y = 3\ln x + \tfrac23 x^{3/2} + C\).
paso: \(y = 3\ln x + \tfrac23 x^{3/2} + C\).
paso: Resultado comprobado: 3ln(x) + (2/3)x^(3/2).
```

```practica
id: edo1-e6
tipo: escalon
nivel: 3
pregunta: Resuelve \(y' = 2x + 1\) con \(y(0) = 3\).
expresion: x^2 + x + 3
pista: Integra, sustituye \(x = 0\) y despeja \(C\).
solucion: \(y = x^2 + x + C\) y \(y(0) = C = 3\): \(y = x^2 + x + 3\).
paso: \(y = x^2 + x + C\) y \(y(0) = C = 3\): \(y = x^2 + x + 3\).
paso: Resultado comprobado: x^2 + x + 3.
```

```practica
id: edo1-e7
tipo: escalon
nivel: 4
pregunta: Resuelve \(y' = e^{2x}\) con \(y(0) = 0\).
expresion: (e^(2x) - 1)/2
pista: Al integrar sale \(\tfrac12 e^{2x} + C\). En \(x = 0\), \(e^0 = 1\).
solucion: \(\tfrac12 + C = 0\), así que \(C = -\tfrac12\) e \(y = \tfrac12(e^{2x} - 1)\).
paso: \(\tfrac12 + C = 0\), así que \(C = -\tfrac12\) e \(y = \tfrac12(e^{2x} - 1)\).
paso: Resultado comprobado: (e^(2x) - 1)/2.
```

```practica
id: edo1-e8
tipo: escalon
nivel: 4
pregunta: Resuelve \(y' = x\,e^{x^2}\) con \(y(0) = 1\).
expresion: e^(x^2)/2 + 1/2
intervalo: 0..1.5
pista: Sustitución \(u = x^2\), \(du = 2x\,dx\).
solucion: \(\int x e^{x^2}dx = \tfrac12 e^{x^2} + C\). Con \(y(0) = \tfrac12 + C = 1\), \(C = \tfrac12\): \(y = \tfrac12 e^{x^2} + \tfrac12\).
paso: \(\int x e^{x^2}dx = \tfrac12 e^{x^2} + C\). Con \(y(0) = \tfrac12 + C = 1\), \(C = \tfrac12\): \(y = \tfrac12 e^{x^2} + \tfrac12\).
paso: Resultado comprobado: e^(x^2)/2 + 1/2.
```

```practica
id: edo1-e9
tipo: escalon
nivel: 5
pregunta: Resuelve \(y'' = 12x^2\) con \(y(0) = 1\) y \(y'(0) = 0\).
expresion: x^4 + 1
pista: Integra una vez y usa \(y'(0)\); integra otra vez y usa \(y(0)\).
solucion: \(y' = 4x^3 + C_1\), con \(C_1 = 0\). \(y = x^4 + C_2\), con \(C_2 = 1\). Entonces \(y = x^4 + 1\).
paso: \(y' = 4x^3 + C_1\), con \(C_1 = 0\). \(y = x^4 + C_2\), con \(C_2 = 1\). Entonces \(y = x^4 + 1\).
paso: Resultado comprobado: x^4 + 1.
```

```practica
id: edo1-e10
tipo: escalon
nivel: 5
pregunta: Lanzas una piedra hacia arriba a \(15\ \text{m/s}\) desde \(2\ \text{m}\) de altura (\(h'' = -9{,}8\)). ¿En qué instante llega a su altura máxima?
respuesta: 1.531
unidad: s
tolerancia: 1%
pista: \(h' = -9{,}8t + 15\). En el punto más alto la velocidad es cero.
solucion: \(-9{,}8t + 15 = 0\), así que \(t = 15/9{,}8 \approx 1{,}53\ \text{s}\). La altura inicial no cambia ese instante.
paso: \(-9{,}8t + 15 = 0\), así que \(t = 15/9{,}8 \approx 1{,}53\ \text{s}\). La altura inicial no cambia ese instante.
paso: Resultado comprobado: 1.531.
```

### Tema 5: ¿Qué método es? Y una aplicación real · Aplicación · 15 min

#### Explicación

Reconocer si una ecuación se resuelve por integración directa ahorra trabajo innecesario: comprueba que \(y\) no aparezca del lado derecho junto a \(x\). Cuando además conoces el valor inicial de posición, carga o temperatura, la integración directa entrega la trayectoria exacta en un solo paso.

```practica
id: edo1-mix1
tipo: mezcla
nivel: 2
pregunta: ¿Cuál de estas ecuaciones se resuelve **integrando directamente**?
opciones:
- \(y' = xy\)
- [x] \(y'' = e^{x}\)
- \(y' + y = x\)
- \(y' = y^2\)
pista: Busca la que, al despejar la derivada, no tiene \(y\) al otro lado.
solucion: Solo \(y'' = e^{x}\): el lado derecho depende solo de \(x\). Las otras tienen \(y\) a la derecha; \(y' = xy\) y \(y' = y^2\) son separables (capítulo 2) y \(y' + y = x\) es lineal (capítulo 5).
paso: Solo \(y'' = e^{x}\): el lado derecho depende solo de \(x\). Las otras tienen \(y\) a la derecha; \(y' = xy\) y \(y' = y^2\) son separables (capítulo 2) y \(y' + y = x\) es lineal (capítulo 5).
paso: Verifica unidades y consistencia del resultado.
```

![Curva logística en forma de S para dP/dt = r P (1 - P/K) convergiendo a la capacidad de carga K](/content/figures/math-editorial/ed-m1-crecimiento-logistico.svg)

#### Ejemplos

```practica
id: edo1-mix2
tipo: mezcla
nivel: 3
pregunta: ¿Y esta? \(\;x^2\,y' = 1\)
opciones:
- [x] Integración directa, después de despejar: \(y' = 1/x^2\)
- No se puede, porque \(x\) multiplica a la derivada
pista: Despeja \(y'\) antes de decidir.
solucion: \(y' = x^{-2}\), así que \(y = -\tfrac1x + C\). Siempre despeja primero.
paso: \(y' = x^{-2}\), así que \(y = -\tfrac1x + C\). Siempre despeja primero.
paso: Verifica unidades y consistencia del resultado.
```

**Aplicación: la carga de un capacitor.** La corriente es la derivada de la carga: \(q' = i(t)\). Si sabes cómo cambia la corriente, integras y tienes la carga. Es exactamente una ecuación de este capítulo.

```practica
id: edo1-carga
tipo: escalon
nivel: 3
pregunta: Por un capacitor descargado entra una corriente \(i(t) = 0{,}5\,t\) (en A). ¿Cuánta carga tiene a los 4 s?
respuesta: 4
unidad: C
tolerancia: 1%
pista: \(q = \int 0{,}5t\,dt = 0{,}25t^2 + C\), con \(q(0) = 0\).
solucion: \(q(4) = 0{,}25\cdot 16 = 4\ \text{C}\).
paso: \(q(4) = 0{,}25\cdot 16 = 4\ \text{C}\).
paso: Resultado comprobado: 4.
```

## Problemas de tu libro

Respuestas de los impares en el PDF desde la página [**403**](libro:zill-edo#403) («Ejercicios 2.2»).

| Sección | Página (PDF) | Qué practicas | Para comprobar |
|---|---|---|---|
| Ejercicios 2.2 | [66](libro:zill-edo#66) | 1–3 integración directa | 1, 3 |
| Ejercicios 1.3 | [43](libro:zill-edo#43) | lee los modelos de caída de los cuerpos (segunda ley de Newton) | — |

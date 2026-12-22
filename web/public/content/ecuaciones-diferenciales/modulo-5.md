# Módulo 5: Ecuaciones lineales homogéneas de segundo orden con coeficientes constantes

**Objetivo:** resolver \(a y'' + b y' + c y = 0\) con la ecuación característica \(a r^{2} + b r + c = 0\), distinguiendo los tres casos (raíces reales distintas, raíz repetida y raíces complejas) y aplicando dos condiciones iniciales.

**Vienes de:** [Módulo 4: Ecuaciones exactas](/curso/ecuaciones-diferenciales/4).

**Sigues con:** [Módulo 6: Ecuaciones no homogéneas y coeficientes indeterminados](/curso/ecuaciones-diferenciales/6).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), secciones 4.1 «Teoría preliminar» y 4.3 «Ecuaciones lineales homogéneas con coeficientes constantes». (Los ejemplos de abajo están verificados con cálculo simbólico.)

**Necesitas:** derivar exponenciales, senos y cosenos, y resolver ecuaciones cuadráticas ([Cálculo](/curso/calculo/0) y [Matemáticas Base](/curso/matematicas-base/0)); el factor integrante del [capítulo 3](/curso/ecuaciones-diferenciales/3).

**Al terminar podrás:**
- Escribir la ecuación característica de una EDO homogénea de segundo orden.
- Reconocer el caso según el discriminante y escribir la solución general correcta.
- Combinar dos soluciones independientes con constantes \(C_1\) y \(C_2\).
- Fijar \(C_1\) y \(C_2\) con dos condiciones iniciales.

## Aprende construyendo

### Tema 1: La ecuación característica · Intermedio · 25 min

#### Explicación

Una EDO lineal homogénea de segundo orden con coeficientes constantes es

\[
a y'' + b y' + c y = 0 .
\]

La clave: se prueba una solución de la forma \(y = e^{rx}\). Como \(y' = r e^{rx}\) y \(y'' = r^{2} e^{rx}\), al sustituir y factorizar \(e^{rx}\) (que nunca es cero) queda la **ecuación característica**

\[
a r^{2} + b r + c = 0 .
\]

Sus raíces \(r\) deciden la forma de la solución. Hay **tres casos** según el discriminante \(b^{2}-4ac\): dos raíces reales distintas, una raíz real repetida, o dos raíces complejas conjugadas.

#### Ejemplos

```pasos
titulo: Escribir la ecuación característica
paso: \(y'' - 5y' + 6y = 0 \;\to\; r^{2} - 5r + 6 = 0\).
paso: \(y'' + 4y = 0 \;\to\; r^{2} + 4 = 0\).
```

#### Comprueba que funciona

Para \(y'' - 5y' + 6y = 0\), escribe la característica \(r^{2} - 5r + 6 = 0\). Para \(y'' + 4y = 0\), es \(r^{2} + 4 = 0\).

### Tema 2: Caso 1 — raíces reales distintas · Intermedio · 30 min

#### Explicación

Si \(b^{2}-4ac > 0\), hay dos raíces reales distintas \(r_1 \ne r_2\), y la solución general es

\[
y = C_1 e^{r_1 x} + C_2 e^{r_2 x}.
\]

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 5y' + 6y = 0\)
paso: **Ecuación característica.** \(r^{2} - 5r + 6 = 0\).
paso: **Factorizar.** \((r-2)(r-3) = 0\), de donde \(r_1 = 2\) y \(r_2 = 3\).
paso: **Caso.** Dos raíces reales distintas.
paso: **Solución general.** \(y = C_1 e^{2x} + C_2 e^{3x}\).
paso: **Comprobar.** \(y' = 2C_1 e^{2x} + 3C_2 e^{3x}\), \(y'' = 4C_1 e^{2x} + 9C_2 e^{3x}\); al sustituir, \(y'' - 5y' + 6y = 0\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' - y = 0\). La característica \(r^{2}-1=0\) da \(r = \pm 1\), así que \(y = C_1 e^{x} + C_2 e^{-x}\).

### Tema 3: Caso 2 — raíz real repetida · Intermedio · 30 min

#### Explicación

Si \(b^{2}-4ac = 0\), hay una sola raíz real \(r\) (doble). Una solución es \(e^{rx}\); la segunda, independiente, se obtiene multiplicando por \(x\):

\[
y = (C_1 + C_2 x)\,e^{rx}.
\]

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 4y' + 4y = 0\)
paso: **Ecuación característica.** \(r^{2} - 4r + 4 = 0\).
paso: **Factorizar.** \((r-2)^{2} = 0\), raíz doble \(r = 2\).
paso: **Caso.** Raíz real repetida: se añade el factor \(x\) a la segunda solución.
paso: **Solución general.** \(y = (C_1 + C_2 x)\,e^{2x}\).
paso: **Comprobar.** Con \(y = (C_1 + C_2 x)e^{2x}\) se obtiene \(y'' - 4y' + 4y = 0\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' + 6y' + 9y = 0\). La característica \((r+3)^{2}=0\) da \(r=-3\) doble, así que \(y = (C_1 + C_2 x)e^{-3x}\).

### Tema 4: Caso 3 — raíces complejas conjugadas · Intermedio · 35 min

#### Explicación

Si \(b^{2}-4ac < 0\), las raíces son complejas \(r = \alpha \pm \beta i\). Usando la fórmula de Euler, la solución general se escribe con senos y cosenos reales:

\[
y = e^{\alpha x}\big(C_1 \cos \beta x + C_2 \sin \beta x\big).
\]

#### Ejemplos

```pasos
titulo: Resolver \(y'' + 4y = 0\)
paso: **Ecuación característica.** \(r^{2} + 4 = 0\), es decir \(r^{2} = -4\).
paso: **Raíces.** \(r = \pm 2i\), o sea \(\alpha = 0\) y \(\beta = 2\).
paso: **Solución general.** \(y = C_1 \cos 2x + C_2 \sin 2x\).
paso: **Comprobar.** \(y'' = -4C_1\cos 2x - 4C_2\sin 2x = -4y\), así \(y'' + 4y = 0\). ✓
```

```pasos
titulo: Resolver \(y'' - 2y' + 5y = 0\)
paso: **Ecuación característica.** \(r^{2} - 2r + 5 = 0\).
paso: **Fórmula general.** \(r = \dfrac{2 \pm \sqrt{4 - 20}}{2} = 1 \pm 2i\), así \(\alpha = 1\), \(\beta = 2\).
paso: **Solución general.** \(y = e^{x}\big(C_1 \cos 2x + C_2 \sin 2x\big)\).
paso: **Comprobar.** Sustituyendo, \(y'' - 2y' + 5y = 0\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' + y = 0\): raíces \(\pm i\) (\(\alpha=0,\beta=1\)), solución \(y = C_1 \cos x + C_2 \sin x\).

### Tema 5: Problemas con dos condiciones iniciales · Intermedio · 35 min

#### Explicación

Una EDO de segundo orden necesita **dos** condiciones (típicamente \(y(x_0)\) y \(y'(x_0)\)) para fijar \(C_1\) y \(C_2\). Se deriva la solución general, se arma un sistema de dos ecuaciones y se despeja.

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 5y' + 6y = 0\) con \(y(0)=1\), \(y'(0)=0\)
paso: **Solución general** (del Tema 2): \(y = C_1 e^{2x} + C_2 e^{3x}\).
paso: **Derivar.** \(y' = 2C_1 e^{2x} + 3C_2 e^{3x}\).
paso: **Aplicar \(y(0)=1\).** \(C_1 + C_2 = 1\).
paso: **Aplicar \(y'(0)=0\).** \(2C_1 + 3C_2 = 0\).
paso: **Resolver el sistema.** De la primera, \(C_1 = 1 - C_2\); sustituyendo: \(2(1-C_2) + 3C_2 = 0 \Rightarrow 2 + C_2 = 0 \Rightarrow C_2 = -2\), \(C_1 = 3\).
paso: **Solución particular.** \(y = 3e^{2x} - 2e^{3x}\).
paso: **Comprobar.** \(y(0) = 3 - 2 = 1\) ✓ y \(y'(0) = 6 - 6 = 0\) ✓.
```

#### Comprueba que funciona

Con \(y = C_1 \cos 2x + C_2 \sin 2x\) (de \(y''+4y=0\)) y las condiciones \(y(0)=0\), \(y'(0)=2\): de \(y(0)=0\) sale \(C_1=0\); como \(y'=-2C_1\sin 2x + 2C_2\cos 2x\), \(y'(0)=2C_2=2\Rightarrow C_2=1\). Solución: \(y = \sin 2x\).

## Problemas de tu libro

Practica con Zill (9.ª ed.), sección 4.3, resolviendo ecuaciones homogéneas en los tres casos y los problemas con valores iniciales. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: edo5-raices
pregunta: Para \(y''-5y'+6y=0\), ¿cuál es el PRODUCTO de las raíces de su ecuación característica?
respuesta: 6
tolerancia: 0
pista: La característica es \(r^{2}-5r+6=0\); el producto es el término independiente.
paso: La ecuación característica es \(r^{2}-5r+6=0\), con raíces \(2\) y \(3\).
paso: Su producto es \(2\cdot 3 = 6\).
```

```practica
id: edo5-suma
pregunta: Para esa misma ecuación, ¿cuál es la SUMA de las raíces características?
respuesta: 5
tolerancia: 0
pista: La suma de raíces de \(r^2-5r+6\) es el opuesto del coeficiente de \(r\).
paso: Las raíces son \(2\) y \(3\).
paso: Su suma es \(5\).
```

# Módulo 2: Aplicaciones de la derivada

Con la derivada puedes encontrar el mejor valor posible de un diseño (máximos y mínimos), relacionar ritmos de cambio, resolver límites difíciles y aproximar funciones complicadas por rectas. Esta última idea, la linealización, es la que usa Ogata para estudiar sistemas no lineales. Cierra con el **Taller 2**: la máxima transferencia de potencia y una linealización.

**Al terminar podrás:**
- Resolver problemas de tasas relacionadas y optimización (incluyendo máxima transferencia de potencia).
- Aplicar la Regla de L'Hôpital en límites \(0/0\) e \(\infty/\infty\).
- Aproximar funciones no lineales mediante linealización local (base de linealización en Ogata).

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), secciones 2.6, 3.1, 3.7, 3.9 y 8.7 (PDF 167–189, 236–262 y 587–597).

**Vienes de:** [Módulo 1: La derivada y sus reglas](/curso/calculo/1).

**Sigues con:** [Módulo 3: La integral: antiderivada, integral definida y Teorema Fundamental](/curso/calculo/3).

## Aprende construyendo

### Tema 1: Tasas relacionadas · Fundamentos · 25 min

> 📖 Larson 2.6 (PDF 167–172). Estudia los **Ejemplos 2.6.1–2.6.6** y el recuadro de estrategia para resolver problemas de razones relacionadas.

#### Explicación

En tasas relacionadas varias magnitudes cambian a la vez respecto al tiempo \(t\) porque están atadas por una ley geométrica o física (Pitágoras, volumen de un cono, ley de Ohm). Si dos variables \(x(t)\) e \(y(t)\) están conectadas por una ecuación, derivar ambos lados respecto a \(t\) con la regla de la cadena relaciona sus velocidades \(\frac{dx}{dt}\) y \(\frac{dy}{dt}\). El error fatal es sustituir datos instantáneos *antes* de derivar: primero escribes la ecuación general, luego derivas, y solo al final evalúas el instante concreto.

![Problema clásico de tasas relacionadas: escalera deslizando contra una pared conectando dx/dt y dy/dt por Pitágoras](/content/figures/math-editorial/calc-m2-tasas-relacionadas.svg)

#### Ejemplos

Una escalera de \(5\,\text{m}\) resbala: su base se aleja de la pared a \(1\,\text{m/s}\). ¿A qué velocidad baja el tope cuando la base está a \(3\,\text{m}\)?

```pasos
titulo: Tasas relacionadas con Pitágoras
paso: La ley que ata todo es \(x^2+y^2=25\) (válida para todo \(t\)).
paso: Deriva respecto a \(t\): \(2x\,x'+2y\,y'=0\).
paso: Con \(x=3\) es \(y=4\); sustituye \(x'=1\): \(y'=-\frac{x\,x'}{y}=-\frac{3}{4}=-0{,}75\,\text{m/s}\).
```

#### Comprueba que funciona

El signo negativo indica que el tope **baja**, como debe ser. Fíjate que sustituimos \(x=3\) solo al final: si lo hiciéramos antes de derivar, el término cambiante desaparecería y el resultado sería erróneo.

### Tema 2: Máximos, mínimos y problemas de optimización · Aplicación · 40 min

> 📖 Larson 3.1 (PDF 182–186) y 3.7 (PDF 236–240). Estudia los **Ejemplos 3.1.2–3.1.4** (extremos en un intervalo cerrado) y **3.7.1–3.7.5** (optimización).

#### Explicación

En un máximo o mínimo suave interior, la recta tangente es horizontal: \(f'(x) = 0\) (**punto crítico**). Si \(f''(x) < 0\) la curva es cóncava hacia abajo (máximo local); si \(f''(x) > 0\) es cóncava hacia arriba (mínimo local).

![Máxima transferencia de potencia y linealización](/content/figures/calculo/m04-optimizacion-lineal.svg)

#### Ejemplos

Una fuente \(V_{\text{th}}\) con resistencia interna \(R_{\text{th}}\) alimenta una carga \(R_L\), con potencia \(P(R_L) = \dfrac{V_{\text{th}}^2 R_L}{(R_{\text{th}} + R_L)^2}\). Halla el \(R_L>0\) que la maximiza. Derivamos con la regla del cociente e igualamos a \(0\):

\[
\begin{aligned}
\frac{dP}{dR_L} &= V_{\text{th}}^2 \frac{1\cdot(R_{\text{th}} + R_L)^2 - R_L \cdot 2(R_{\text{th}} + R_L)}{(R_{\text{th}} + R_L)^4} \\
&= V_{\text{th}}^2 \frac{(R_{\text{th}} + R_L)\bigl[(R_{\text{th}} + R_L) - 2R_L\bigr]}{(R_{\text{th}} + R_L)^4} = V_{\text{th}}^2 \frac{R_{\text{th}} - R_L}{(R_{\text{th}} + R_L)^3} = 0
\end{aligned}
\]

Como \(V_{\text{th}} \neq 0\), el numerador se anula únicamente cuando \(\boxed{\,R_L = R_{\text{th}}\,}\).

#### Comprueba que funciona

Para \(R_L < R_{\text{th}}\), \(dP/dR_L > 0\) (la potencia crece); para \(R_L > R_{\text{th}}\), \(dP/dR_L < 0\) (decrece): es un **máximo absoluto**. La máxima transferencia de potencia ocurre cuando la carga iguala la resistencia interna, resultado clave en Circuitos.

### Tema 3: Regla de L'Hôpital · Aplicación · 25 min

> 📖 Larson 8.7 (PDF 587–593). Estudia los **Ejemplos 8.7.1–8.7.7**: una forma indeterminada distinta en cada uno.

#### Explicación

Cuando \(\lim_{x\to a} f(x)/g(x)\) produce \(0/0\) o \(\infty/\infty\), ambas funciones se anulan o divergen juntas; la razón límite depende de qué función cambia más rápido cerca de \(a\), es decir, del cociente de sus derivadas (si el límite derecho existe):

\[
\boxed{\,\lim_{x \to a} \frac{f(x)}{g(x)} = \lim_{x \to a} \frac{f'(x)}{g'(x)}\,}
\]

La regla es inválida si el cociente inicial no es indeterminado: aplicarla a \(2/0\) o \(1/1\) da resultados falsos.

![Flujo de decisión para aplicar la regla de L’Hôpital: solo válida tras comprobar 0/0 o ∞/∞ y reescribir otras formas](/content/figures/math-editorial/calc-m2-regla-lhopital.svg)

#### Ejemplos

Calcula \(\lim_{x\to 0}\dfrac{1-\cos x}{x^2}\), que es \(0/0\).

```pasos
titulo: L'Hôpital aplicada dos veces
paso: Es \(0/0\); deriva arriba y abajo: \(\frac{\operatorname{sen} x}{2x}\).
paso: Sigue siendo \(0/0\); vuelve a aplicar: \(\frac{\cos x}{2}\).
paso: Ahora sustituye \(x=0\): \(\frac{\cos 0}{2}=\frac{1}{2}\).
```

#### Comprueba que funciona

El límite es \(1/2\). Antes de cada paso confirmamos que el cociente era indeterminado (\(0/0\)): si lo aplicáramos a una forma ya definida, el resultado sería falso.

### Tema 4: Aproximación lineal (linealización) y diferenciales · Aplicación · 25 min

> 📖 Larson 3.9 (PDF 253–257). Estudia los **Ejemplos 3.9.1–3.9.4** (aproximación por la recta tangente y estimación de errores).

#### Explicación

![Linealización local de raíz de x en x=4](/content/figures/math-editorial/calc-linealizacion.svg)

Observa que junto a `x = 4` la tangente y la curva casi se confunden, pero al alejarse el error crece.

Toda función derivable en \(x=a\) es localmente plana cuando haces zoom suficiente: cerca de un punto de operación \(x_0\), la curva \(f(x)\) se confunde con su recta tangente (**linealización**):

\[
\boxed{\,f(x) \approx L(x) = f(x_0) + f'(x_0)(x - x_0)\,}
\]

Esta misma idea fundamenta los diferenciales \(dy = f'(x_0)\,dx\) para estimar errores, y la linealización de sistemas no lineales en Control.

#### Ejemplos

Estima \(\sqrt{9{,}1}\) linealizando \(f(x)=\sqrt{x}\) en \(x_0=9\).

```pasos
titulo: Aproximación lineal de una raíz
paso: La derivada es \(f'(x)=\frac{1}{2\sqrt{x}}\), así que \(f'(9)=\frac{1}{6}\).
paso: La recta tangente es \(L(x)=3+\frac{1}{6}(x-9)\).
paso: Evalúa en \(x=9{,}1\): \(3+\frac{0{,}1}{6}\approx 3{,}0167\).
```

#### Comprueba que funciona

El valor real es \(\sqrt{9{,}1}=3{,}01662\ldots\): la linealización acierta cuatro cifras con solo una recta. Cuanto más cerca de \(x_0\), mejor la aproximación.

## Taller 2: Máxima transferencia de potencia y linealización

> **Qué vas a resolver:** el valor de una carga que extrae la **máxima potencia** de una fuente real (una optimización clásica de Circuitos) y la aproximación lineal de una raíz cuadrada, que es exactamente lo que se hace al linealizar un tanque o un péndulo en Control.
> **Tiempo:** 45–60 min · **Probado con:** Python 3 y SymPy. Las salidas son reales.

[Laboratorio interactivo: potencia en la carga y su máximo (Pestaña 3)](/visuals/temas/ingenieria/calculo-lab.html#optimizar)

### Paso 0. El problema

Una fuente real se modela como una fuente ideal \(V_{th} = 12\ \text{V}\) con una resistencia interna \(R_{th} = 8\ \Omega\). Le conectas una carga \(R_L\). La potencia en la carga es:

\[
P(R_L) = \frac{V_{th}^2\,R_L}{(R_{th} + R_L)^2}
\]

Si \(R_L\) es muy pequeña, casi no hay tensión en ella; si es muy grande, casi no hay corriente. En algún punto intermedio la potencia es máxima.

### Paso 1. Deriva con la regla del cociente (a mano)

\[
P'(R_L) = V_{th}^2\,\frac{(R_{th} + R_L)^2 - R_L\cdot 2(R_{th} + R_L)}{(R_{th} + R_L)^4} = V_{th}^2\,\frac{R_{th} - R_L}{(R_{th} + R_L)^3}
\]

(Sacaste factor común \((R_{th} + R_L)\) arriba y simplificaste).

### Paso 2. Iguala a cero y clasifica

\(P' = 0 \Rightarrow R_L = R_{th} = 8\ \Omega\). Para \(R_L < 8\) la derivada es positiva (la potencia sube) y para \(R_L > 8\) es negativa (baja): es un **máximo**.

\[
P_{\max} = \frac{144\cdot 8}{16^2} = \frac{1152}{256} = 4{,}5\ \text{W}
\]

**Teorema de máxima transferencia de potencia:** la carga debe ser igual a la resistencia interna. Lo acabas de demostrar con una derivada.

### Paso 3. Linealiza \(\sqrt{x}\) cerca de 4 (a mano)

La recta tangente en \(x = 4\) es \(L(x) = f(4) + f'(4)(x - 4)\), con \(f'(x) = \frac{1}{2\sqrt{x}}\):

\[
L(x) = 2 + \frac{1}{4}(x - 4) = \frac{x}{4} + 1, \qquad \sqrt{4{,}1} \approx 2{,}025
\]

### Paso 4. Comprueba con SymPy

**Archivo:** `taller2.py`

```python
import math
import sympy as sp

RL = sp.symbols("R_L", positive=True)
Vth, Rth = 12, 8
P = Vth**2 * RL / (Rth + RL) ** 2
dP = sp.simplify(sp.diff(P, RL))
print("1) dP/dR_L =", sp.factor(dP))
crit = sp.solve(sp.Eq(dP, 0), RL)
print("   punto crítico R_L =", crit, "  P máx =", P.subs(RL, crit[0]), "W")
for r in [2, 4, 8, 16, 32]:
    print(f"   R_L = {r:>2} ohm  ->  P = {float(P.subs(RL, r)):.3f} W")

x = sp.symbols("x")
f = sp.sqrt(x)
lin = f.subs(x, 4) + sp.diff(f, x).subs(x, 4) * (x - 4)
print("2) linealización de sqrt(x) en x=4:", sp.expand(lin))
for val in [4.1, 4.5, 6]:
    print(f"   x = {val}: aprox {float(lin.subs(x, val)):.4f}  real {math.sqrt(val):.4f}")
```

```bash
python3 taller2.py
```

**Salida real:**
```text
1) dP/dR_L = -144*(R_L - 8)/(R_L + 8)**3
   punto crítico R_L = [8]   P máx = 9/2 W
   R_L =  2 ohm  ->  P = 2.880 W
   R_L =  4 ohm  ->  P = 4.000 W
   R_L =  8 ohm  ->  P = 4.500 W
   R_L = 16 ohm  ->  P = 4.000 W
   R_L = 32 ohm  ->  P = 2.880 W
2) linealización de sqrt(x) en x=4: x/4 + 1
   x = 4.1: aprox 2.0250  real 2.0248
   x = 4.5: aprox 2.1250  real 2.1213
   x = 6: aprox 2.5000  real 2.4495
```

Fíjate en dos cosas. La tabla de potencias es **simétrica** alrededor de 8 Ω en escala multiplicativa (2 y 32 dan lo mismo, igual que 4 y 16). Y la linealización es excelente cerca de 4 (error de 0,0002 en 4,1) pero empeora al alejarse (0,05 en 6): un modelo linealizado solo vale **cerca del punto de operación**. Es la advertencia más importante del Control lineal.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Te sale \(R_L = 0\) | Derivaste solo el numerador | Usa la regla del cociente completa. |
| \(P_{\max} = 9\ \text{W}\) | Calculaste \(\frac{V^2}{2R}\) sin los cuadrados | Sustituye \(R_L = 8\) en la fórmula original. |
| La linealización da \(\frac{x}{2}\) | Evaluaste mal la derivada | \(f'(4) = \frac{1}{2\cdot 2} = \frac{1}{4}\). |

### Retos para afianzar

1. Con \(R_L = R_{th}\), ¿qué fracción de la potencia total que entrega la fuente ideal llega a la carga? (Eficiencia).
2. Linealiza \(e^x\) alrededor de 0 y compara con el valor real en \(x = 0{,}1\) y \(x = 1\).
3. Un tanque cilíndrico de radio 1 m se llena a \(0{,}2\ \text{m}^3/\text{s}\). ¿A qué ritmo sube el nivel? (Tasa relacionada: \(V = \pi r^2 h\)).

<details>
<summary>Ver las respuestas</summary>

1. La mitad. Por las dos resistencias pasa la misma corriente y son iguales, así que cada una gasta lo mismo: 50 %. Sirve para señales débiles (una antena), nunca para la red eléctrica, donde se perdería la mitad.
2. \(L(x) = 1+x\). En 0,1: 1,1 contra 1,1052 (0,5 % de error). En 1: 2 contra 2,718 (26 %). La tangente solo sirve cerca del punto.
3. \(\frac{dV}{dt} = \pi r^2\frac{dh}{dt}\), así que \(\frac{dh}{dt} = \frac{0{,}2}{\pi} = 0{,}0637\) m/s: 6,4 cm por segundo.

</details>

## Ejercicios propuestos (con solución paso a paso)

### Ejercicio 1 (Nivel 1 · Básico)

Halla los máximos y mínimos locales de \(f(x) = x^3 - 3x^2 - 9x + 2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f'(x) = 3x^2 - 6x - 9 = 3(x-3)(x+1) = 0 \implies x = -1,\; x = 3\). Con \(f''(x) = 6x - 6\): \(f''(-1) = -12 < 0\) (**máximo en \((-1, 7)\)**); \(f''(3) = 12 > 0\) (**mínimo en \((3, -25)\)**).

</details>

### Ejercicio 2 (Nivel 1 · Básico)

Calcula \(\lim_{x \to 0} \dfrac{e^{2x} - 1 - 2x}{x^2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Forma \(0/0\). L'Hôpital dos veces:
\[\lim_{x\to 0}\frac{2e^{2x}-2}{2x} = \lim_{x\to 0}\frac{4e^{2x}}{2} = \mathbf{2}\]

</details>

### Ejercicio 3 (Nivel 1 · Básico)

Linealiza \(f(x) = \sqrt{x}\) alrededor de \(x_0 = 9\) y úsala para estimar \(\sqrt{9.1}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f(9)=3\), \(f'(9) = \frac{1}{2(3)} = \frac{1}{6}\). \(L(x) = 3 + \frac{1}{6}(x-9)\). Luego \(\sqrt{9.1} \approx 3 + \frac{0.1}{6} \approx \mathbf{3.0167}\).

</details>

### Ejercicio 4 (Nivel 2 · Intermedio)

Un tanque cilíndrico de radio \(R = 2\,\text{m}\) se llena a razón de \(0.5\,\text{m}^3/\text{min}\). ¿Qué tan rápido sube el nivel \(h\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(V = \pi R^2 h = 4\pi h \implies \frac{dV}{dt} = 4\pi \frac{dh}{dt} \implies \frac{dh}{dt} = \frac{0.5}{4\pi} \approx \mathbf{0.0398\,\text{m/min}}\).

</details>

### Ejercicio 5 (Nivel 2 · Intermedio)

Con una lámina cuadrada de \(12\,\text{cm}\) de lado se recortan cuadrados de lado \(x\) en las esquinas para doblar una caja sin tapa. Halla \(x\) para volumen máximo.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(V(x) = x(12 - 2x)^2 = 4x(6-x)^2\). Derivando: \(V'(x) = 4[(6-x)^2 - 2x(6-x)] = 4(6-x)(6-3x) = 0 \implies \mathbf{x = 2\,\text{cm}}\) (\(x=6\) da volumen 0), \(V_{\max} = \mathbf{128\,\text{cm}^3}\).

</details>

### Ejercicio 6 (Nivel 2 · Intermedio)

Calcula \(\lim_{x \to 0^+} x\ln x\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Reescribimos como \(\frac{\ln x}{1/x}\) (\(-\infty/\infty\)) y aplicamos L'Hôpital:
\[\lim_{x\to 0^+} \frac{1/x}{-1/x^2} = \lim_{x\to 0^+} (-x) = \mathbf{0}\]

</details>

### Ejercicio 7 (Nivel 3 · Examen)

Linealiza \(\tau(\theta) = m g L \operatorname{sen}\theta\) alrededor de \(\theta_0 = 0\) y alrededor de \(\theta_0 = \pi/3\).

<details>
<summary>Ver solución paso a paso</summary>

- En \(\theta_0 = 0\): \(\tau(0) = 0, \tau'(0) = mgL\cos 0 = mgL \implies \mathbf{\tau \approx mgL\theta}\).
- En \(\theta_0 = \pi/3\): \(\tau(\pi/3) = \frac{\sqrt{3}}{2}mgL\), \(\tau'(\pi/3) = \frac{1}{2}mgL \implies \mathbf{\tau \approx mgL\left(\frac{\sqrt{3}}{2} + \frac{1}{2}(\theta - \frac{\pi}{3})\right)}\).

</details>

### Ejercicio 8 (Nivel 3 · Examen)

Si \(V_{\text{th}} = 24\,\text{V}\) y \(R_{\text{th}} = 6\,\Omega\), halla \(R_L\) óptimo y la potencia máxima disipada en la carga.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(R_L = R_{\text{th}} = \mathbf{6\,\Omega}\). \(P_{\max} = \frac{V_{\text{th}}^2}{4R_{\text{th}}} = \frac{576}{24} = \mathbf{24\,\text{W}}\).

</details>

### Práctica guiada (predice antes de desplegar)
Predice si conviene hacer \(R_L \to 0\) (corriente máxima, voltaje cero) o \(R_L \to \infty\) (voltaje máximo, corriente cero).

<details>
<summary>Comprobar predicción</summary>

Ningún extremo: el máximo ocurre exactamente en el punto medio \(\mathbf{R_L = R_{\text{th}}}\).

</details>

### Detecta el error

Un compañero aplicó L'Hôpital a \(\lim_{x\to 1}\frac{x+2}{x+1}\), derivó arriba y abajo y obtuvo \(\frac11 = 1\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

L'Hôpital exige \(0/0\) o \(\infty/\infty\). Aquí al sustituir da \(\frac{3}{2}\), que ya es la respuesta. **Sustituye siempre primero**: si sale un número, terminaste.

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(R_L = R_{\text{th}}\) | Máxima transferencia de potencia | Tema 2 |
| \(L(x) = f(x_0) + f'(x_0)(x - x_0)\) | Linealización local | Tema 4 |

## Bibliografía

- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 4.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 2.6 Razones relacionadas | 172 | 1–8 práctica · 9–50 problemas aplicados | 1–7 y 13–33 impares | 756 |
| 3.1 Extremos en un intervalo | 187 | 1–16 puntos críticos · 17–40 extremos absolutos | 1–39 impares | 758 |
| 3.7 Problemas de optimización | 241 | 3–16 números, rectángulos y distancias · resto: aplicaciones | 3–29 impares | 767 |
| 8.7 Regla de L'Hôpital | 594 | 5–10 con y sin L'Hôpital · 11–44 evaluar el límite | 5–43 impares | 803 |
| 3.9 Diferenciales | 258 | 1–6 recta tangente · 11–20 diferencial dy · 21–26 aproximar errores | 1–25 impares | 769 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: lhopital
pregunta: Calcula \(\displaystyle\lim_{x\to 0}\frac{e^x-1}{x}\).
respuesta: 1
unidad: 
tolerancia: 1%
pista: Es \(0/0\): aplica L'Hôpital derivando arriba y abajo.
paso: Es \(0/0\); deriva numerador y denominador: \(\frac{e^x}{1}\).
paso: Evalúa en \(x=0\): \(e^0=1\).
```

```practica
id: optim-area
pregunta: Un rectángulo tiene perímetro 20. ¿Cuál es su área máxima?
respuesta: 25
unidad: 
tolerancia: 1%
pista: Con perímetro fijo, el área máxima es un cuadrado: lado \(=20/4=5\).
paso: Con perímetro fijo, el área máxima la da el cuadrado: lado \(=20/4=5\).
paso: El área es \(5\times 5=25\).
```

```practica
id: lineal-raiz
pregunta: Usa linealización de \(\sqrt{x}\) en \(x=4\) para estimar \(\sqrt{4{,}1}\).
respuesta: 2.025
unidad: 
tolerancia: 0.5%
pista: \(\sqrt{x}\approx 2+\frac{1}{4}(x-4)\) cerca de 4.
paso: Linealiza en \(x_0=4\): \(\sqrt{x}\approx 2+\frac{1}{4}(x-4)\).
paso: Evalúa en \(x=4{,}1\): \(2+\frac14(0{,}1)=2{,}025\).
```

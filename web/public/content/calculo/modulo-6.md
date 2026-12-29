# Módulo 6: Funciones de varias variables y linealización

Los sistemas reales dependen de varias variables a la vez: el caudal depende del nivel y de la apertura de la válvula. Las derivadas parciales miden el efecto de cada una por separado, y la linealización multivariable es el paso previo obligado a todo modelo en variables de estado. Cierra con el **Taller 6**: linealizar un tanque y comprobar cuándo el modelo lineal deja de valer.

**Al terminar podrás:**
- Calcular derivadas parciales \(\frac{\partial f}{\partial x}\) y \(\frac{\partial f}{\partial y}\) manteniendo constantes las demás variables.
- Aplicar la regla de la cadena multivariable y el diferencial total.
- Linealizar funciones no lineales de dos o más variables \(f(x, u)\) alrededor de un punto de operación (directamente como en Ogata, cap. 2).

> 📖 **Lee en tu libro:** Larson, *Cálculo 2* (9.ª ed.), capítulo 13, secciones 13.3 a 13.5 y 13.7 (PDF 232–256 y 269–277).

**Vienes de:** [Módulo 5: Integrales impropias y series de Taylor](/curso/calculo/5).

**Sigues con:** [Módulo 7: Ecuaciones diferenciales de primer y segundo orden](/curso/calculo/7).

## Aprende construyendo

### Tema 1: Funciones de dos variables y derivadas parciales · Fundamentos · 30 min

#### Explicación

> 📖 Larson 13.3 (PDF 232–237). Estudia los **Ejemplos 13.3.1–13.3.5** (derivadas parciales, pendientes y razones de cambio).

**Fundamento teórico:** En funciones de varias variables \(z = f(x,y)\), una derivada parcial \(\partial f/\partial x\) congela todas las demás variables (tratando a \(y\) como constante) para medir la pendiente de la superficie en la dirección exclusiva del eje \(x\). El vector gradiente \(\nabla f = (\partial f/\partial x, \partial f/\partial y)\) apunta en la dirección de máximo crecimiento de la superficie.

**Problema de apertura**
El flujo por una válvula depende de dos variables: \(q(h, u) = K u\sqrt{h}\). ¿Cómo obtienes un modelo lineal para Ogata alrededor de \((h_0, u_0)\)?

![Superficie z = f(x, y) cortada por planos y = y0 y x = x0 para obtener las pendientes parciales ∂f/∂x y ∂f/∂y](/content/figures/math-editorial/calc-m6-derivadas-parciales.svg)

#### Ejemplos

**Idea intuitiva**
Si la altura de un terreno depende de la longitud \(x\) y la latitud \(y\), \(z = f(x, y)\), podemos preguntar: *¿qué pendiente hay si camino solo hacia el este (manteniendo \(y\) fija)?* Esa pendiente es la **derivada parcial** respecto a \(x\), denotada \(\frac{\partial f}{\partial x}\): simplemente derivas respecto a \(x\) tratando a \(y\) como una constante cualquiera.

#### Comprueba que funciona

```practica
id: ap-calculo-6-1
pregunta: Si \(f(x,y)=x^2y+3y\), ¿cuánto vale \(\partial f/\partial y\) en \((2,5)\)?
respuesta: 7
tolerancia: 1%
pista: Deriva respecto a \(y\) tratando \(x\) como un número.
solucion: \(\partial f/\partial y=x^2+3\), que en \(x=2\) vale 7.
paso: Deriva respecto a \(y\) tratando \(x\) como un número.
paso: \(\partial f/\partial y=x^2+3\), que en \(x=2\) vale 7.
```

### Tema 2: Regla de la cadena multivariable y diferencial total · Aplicación · 25 min

#### Explicación

> 📖 Larson 13.4 y 13.5 (PDF 242–254). Estudia los **Ejemplos 13.4.1** y **13.4.3–13.4.4** (diferencial total y análisis de errores) y **13.5.1–13.5.4** (regla de la cadena).

**Fundamento teórico:** Si \(z = f(x,y)\) depende de variables que a su vez cambian con el tiempo \(x(t), y(t)\), la variación total combina la contribución de cada canal: \(\frac{dz}{dt} = \frac{\partial f}{\partial x}\frac{dx}{dt} + \frac{\partial f}{\partial y}\frac{dy}{dt}\). En forma infinitesimal, el diferencial total \(dz = f_x\,dx + f_y\,dy\) linealiza cualquier función suave de varias variables.

Si \(z = f(x, y)\) cambia ligeramente en \(\Delta x\) y \(\Delta y\), el cambio total \(\Delta z\) se suma linealmente en primer orden:

![Árbol de dependencias de la regla de la cadena multivariable dz/dt = (∂z/∂x)(dx/dt) + (∂z/∂y)(dy/dt) y diferencial total](/content/figures/math-editorial/calc-m6-cadena-multivariable.svg)

#### Ejemplos

\[
\boxed{\,dz = \frac{\partial f}{\partial x}\,dx + \frac{\partial f}{\partial y}\,dy\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-6-2
pregunta: La potencia es \(P=V^2/R\) con \(V=10\) V y \(R=5\ \Omega\). Si \(V\) sube 0,1 V y \(R\) sube 0,1 Ω, ¿cuánto cambia \(P\) según el diferencial?
respuesta: 0
unidad: W
tolerancia: 1%
pista: Calcula \(dP=\dfrac{2V}{R}dV-\dfrac{V^2}{R^2}dR\).
solucion: \(dP=4(0{,}1)-4(0{,}1)=0\): los dos cambios se compensan.
paso: Calcula \(dP=\dfrac{2V}{R}dV-\dfrac{V^2}{R^2}dR\).
paso: \(dP=4(0{,}1)-4(0{,}1)=0\): los dos cambios se compensan.
```

### Tema 3: Linealización de funciones de varias variables (puente a Ogata) · Aplicación · 35 min

#### Explicación

> 📖 Larson 13.4 (PDF 243–245) y 13.7 (PDF 271–272). Estudia los **Ejemplos 13.4.3** (diferencial como aproximación) y **13.7.2–13.7.3** (plano tangente: la linealización en dos variables).

**De dónde sale la linealización en sistemas no lineales**
Alrededor de un punto de equilibrio \((x_0, u_0)\), usando el primer orden del desarrollo de Taylor en varias variables definimos las variables incrementales \(\Delta x = x - x_0\), \(\Delta u = u - u_0\):

\[
\boxed{\,f(x, u) \approx f(x_0, u_0) + \left.\frac{\partial f}{\partial x}\right|_{(x_0, u_0)} (x - x_0) + \left.\frac{\partial f}{\partial u}\right|_{(x_0, u_0)} (u - u_0)\,}
\]

![Linealización de funciones de varias variables mediante el plano tangente y la matriz jacobiana para sistemas dinámicos no lineales](/content/figures/math-editorial/calc-m6-plano-tangente-jacobiano.svg)

#### Ejemplos

**Ejemplo resuelto 3.1: Válvula de drenaje en un tanque (flujo \(q = c\sqrt{h}\))**
Un tanque tiene flujo de salida \(q(h, u) = K\,u\sqrt{h}\), donde \(h\) es el nivel y \(u\) es la apertura de la válvula. Linealiza \(q\) alrededor de \((h_0, u_0) = (4\,\text{m}, 0.5)\) con \(K = 2\).

**Solución paso a paso:**
1. En el equilibrio: \(q_0 = 2(0.5)\sqrt{4} = 2\).
2. Derivadas parciales evaluadas en \((4, 0.5)\):

\[
\begin{aligned}
\frac{\partial q}{\partial h} &= K u \cdot \frac{1}{2\sqrt{h}} \implies \left.\frac{\partial q}{\partial h}\right|_0 = 2(0.5)\frac{1}{2(2)} = 0.25 \\
\frac{\partial q}{\partial u} &= K\sqrt{h} \implies \left.\frac{\partial q}{\partial u}\right|_0 = 2\sqrt{4} = 4
\end{aligned}
\]

3. Modelo lineal incremental (\(\Delta q = q - q_0\)):

\[
\mathbf{\Delta q \approx 0.25\,\Delta h + 4\,\Delta u}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-6-3
pregunta: Linealiza \(q=2\sqrt{h}\) alrededor de \(h_0=9\). ¿Cuál es la pendiente \(\Delta q/\Delta h\)?
respuesta: 0,3333
tolerancia: 1%
pista: Deriva respecto a \(h\) y evalúa en el punto de operación.
solucion: \(dq/dh=1/\sqrt{h}\), que en 9 vale \(1/3\).
paso: Deriva respecto a \(h\) y evalúa en el punto de operación.
paso: \(dq/dh=1/\sqrt{h}\), que en 9 vale \(1/3\).
```

### Tema 4: Gradiente y derivada direccional · Integración · 40 min

#### Explicación

**Para qué sirve:** indica hacia dónde sube más rápido una cantidad. El campo eléctrico es menos el gradiente del potencial.

**Definición.** El gradiente junta las derivadas parciales en un vector:

\[
\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right)
\]

La razón de cambio en la dirección de un vector **unitario** \(\mathbf{u}\) es \(D_{\mathbf{u}}f = \nabla f \cdot \mathbf{u}\).

![Curvas de nivel de f(x, y) mostrando que el vector gradiente ∇f es perpendicular a las curvas y apunta al máximo crecimiento](/content/figures/math-editorial/calc-m6-gradiente-direccional.svg)

#### Ejemplos

**Ejemplo resuelto.** \(f = x^2 + 3y\) en \((2, 1)\).

1. \(\nabla f = (2x, 3) = (4, 3)\).
2. En la dirección \((1,0)\): 4.
3. La subida máxima es \(\|\nabla f\| = \sqrt{16+9} = 5\), en la dirección \((0{,}8; 0{,}6)\).

**Por qué.** \(\nabla f\cdot\mathbf{u} = \|\nabla f\|\cos\theta\), que es máximo cuando \(\theta = 0\). Con \(\theta = 90^\circ\) no cambia: el gradiente es perpendicular a las curvas de nivel.

> **Error común:** usar un vector de dirección sin normalizar.

#### Comprueba que funciona

Halla \(\nabla f\) para \(f = xy\) en \((3, 2)\).

<details>
<summary>Ver solución</summary>

\(\nabla f = (y, x) = (2, 3)\).

</details>

### Tema 5: Multiplicadores de Lagrange · Experto · 45 min

#### Explicación

**Para qué sirve:** optimizar cuando hay una condición que cumplir: el área máxima con un perímetro fijo o repartir potencia con un presupuesto.

**Método.** Para optimizar \(f(x,y)\) sujeto a \(g(x,y) = 0\), resuelve:

\[
\nabla f = \lambda\,\nabla g, \qquad g(x,y) = 0
\]

**Por qué.** En el óptimo, moverse sobre la restricción ya no mejora \(f\). Eso ocurre cuando los dos gradientes son paralelos.

![Geometría de multiplicadores de Lagrange: en el óptimo con restricción g(x,y)=c, las curvas de nivel son tangentes y ∇f = λ∇g](/content/figures/math-editorial/calc-m6-multiplicadores-lagrange.svg)

#### Ejemplos

**Ejemplo resuelto.** Máximo de \(f = xy\) con \(x + y = 10\).

1. \(\nabla f = (y, x)\) y \(\nabla g = (1, 1)\).
2. \(y = \lambda\), \(x = \lambda\), así que \(x = y\).
3. Con la restricción: \(x = y = 5\) y \(f = 25\).
4. Comprueba un vecino: \(4\cdot 6 = 24 < 25\). ✓

> **Error común:** olvidar la ecuación de la restricción y quedarse con infinitas soluciones.

#### Comprueba que funciona

Halla el mínimo de \(x^2 + y^2\) con \(x + y = 4\).

<details>
<summary>Ver solución</summary>

\(2x = \lambda = 2y\), así que \(x = y = 2\) y el mínimo es \(8\).

</details>

### Tema 6: Integrales dobles y triples · Experto · 45 min

#### Explicación

**Para qué sirve:** suman una densidad sobre un área o un volumen: la carga de una placa o la masa de un sólido.

**Idea.** Se integra una variable cada vez, dejando las otras como constantes.

![Integral doble ∬ f(x,y) dA como volumen bajo una superficie calculado por rebanadas iteradas (teorema de Fubini)](/content/figures/math-editorial/calc-m6-integrales-dobles-fubini.svg)

#### Ejemplos

**Ejemplo resuelto 1.** \(\int_0^2\!\int_0^3 xy\,dy\,dx\).

1. Dentro, respecto a \(y\): \(x\,\dfrac{y^2}{2}\Big|_0^3 = \dfrac{9x}{2}\).
2. Fuera: \(\dfrac{9x^2}{4}\Big|_0^2 = 9\).

**Ejemplo resuelto 2 (límites variables).** Área del triángulo bajo \(y = x\) entre 0 y 1:

\[
\int_0^1\!\int_0^{x} dy\,dx = \int_0^1 x\,dx = \tfrac12
\]

**Triples.** Igual, con una integral más: \(\int_0^1\!\int_0^2\!\int_0^3 dz\,dy\,dx = 6\), el volumen de esa caja.

> **Error común:** dejar en la integral de fuera un límite que depende de la variable de dentro.

#### Comprueba que funciona

Calcula \(\int_0^1\!\int_0^1 (x + y)\,dy\,dx\).

<details>
<summary>Ver solución</summary>

Dentro queda \(x + \tfrac12\). Fuera: \(\tfrac12 + \tfrac12 = 1\).

</details>

### Tema 7: Coordenadas polares, cilíndricas y esféricas · Experto · 40 min

#### Explicación

**Para qué sirve:** un cable tiene simetría cilíndrica y una carga puntual, esférica. En las coordenadas adecuadas la integral se vuelve sencilla.

| Sistema | Cambio | Elemento |
|---|---|---|
| Polares | \(x = r\cos\theta,\ y = r\sin\theta\) | \(dA = r\,dr\,d\theta\) |
| Cilíndricas | polares y \(z\) | \(dV = r\,dr\,d\theta\,dz\) |
| Esféricas | \(\rho,\ \theta,\ \phi\) (\(\phi\) desde el eje \(z\)) | \(dV = \rho^2 \sin\phi\,d\rho\,d\phi\,d\theta\) |

**Por qué aparece la \(r\).** Un trozo de anillo de ángulo \(d\theta\) mide \(r\,d\theta\) de largo: cuanto más lejos del centro, más grande.

![Elementos diferenciales de área y volumen con su factor jacobiano en coordenadas polares, cilíndricas y esféricas](/content/figures/math-editorial/calc-m6-coordenadas-polares-esfericas.svg)

#### Ejemplos

**Ejemplo resuelto.** Área de un círculo de radio \(R\):

\[
\int_0^{2\pi}\!\int_0^{R} r\,dr\,d\theta = 2\pi\cdot\frac{R^2}{2} = \pi R^2
\]

> **Error común:** olvidar la \(r\). Daría \(2\pi R\), que es una longitud y no un área.

#### Comprueba que funciona

Pasa el punto \((r, \theta) = (2, 90^\circ)\) a cartesianas.

<details>
<summary>Ver solución</summary>

\(x = 2\cos 90^\circ = 0\), \(y = 2\sin 90^\circ = 2\).

</details>

### Tema 8: Divergencia, rotacional y los teoremas de Green, Stokes y Gauss · Experto · 50 min

#### Explicación

**Para qué sirve:** son el idioma de las ecuaciones de Maxwell.

Sea el campo \(\mathbf{F} = (P, Q, R)\).

**Divergencia** (cuánto sale de un punto): \(\nabla\cdot\mathbf{F} = P_x + Q_y + R_z\).

**Rotacional** (cuánto gira): \(\nabla\times\mathbf{F} = (R_y - Q_z,\; P_z - R_x,\; Q_x - P_y)\).

| Teorema | Dice que |
|---|---|
| Green | la circulación por una curva plana es \(\iint (Q_x - P_y)\,dA\) |
| Stokes | la circulación por el borde es el flujo del rotacional |
| Divergencia (Gauss) | el flujo por una superficie cerrada es la integral de la divergencia dentro |

![Unificación de los tres grandes teoremas del cálculo vectorial: Green (2D), Stokes (superficie 3D) y Gauss de la divergencia (volumen)](/content/figures/math-editorial/calc-m6-green-stokes-gauss.svg)

#### Ejemplos

**Ejemplo resuelto.** \(\mathbf{F} = (-y, x, 0)\), que gira alrededor del eje \(z\).

1. Divergencia: \(0 + 0 + 0 = 0\). No sale nada de ningún punto.
2. Rotacional: \((0, 0, 1 - (-1)) = (0,0,2)\).
3. Green en el círculo de radio 1: \(\iint 2\,dA = 2\pi\).
4. Directo: con \(x = \cos t\), \(y = \sin t\), la integral es \(\int_0^{2\pi}(\sin^2 t + \cos^2 t)\,dt = 2\pi\). ✓

> **Error común:** confundir los resultados. La divergencia es un número; el rotacional, un vector.

#### Comprueba que funciona

Halla la divergencia de \(\mathbf{F} = (x, y, z)\) y el flujo por una esfera de radio 1.

<details>
<summary>Ver solución</summary>

La divergencia es \(3\). El flujo es \(3\) por el volumen: \(3\cdot\tfrac43\pi = 4\pi\).

</details>

## Taller 6: Linealizar un tanque y ver dónde falla el modelo lineal

> **Qué vas a resolver:** un tanque con salida por gravedad es **no lineal** (el caudal de salida depende de \(\sqrt{h}\)). Vas a linealizarlo alrededor de su punto de operación con derivadas parciales, a obtener su constante de tiempo y a comparar el modelo lineal con el real simulando ambos.
> **Tiempo:** 60–75 min · **Probado con:** Python 3, SymPy y SciPy. Las salidas son reales.

[Laboratorio interactivo: tanque no lineal y su modelo linealizado (Pestaña 6)](/visuals/temas/ingenieria/calculo-lab.html#linealizar)

### Paso 0. El modelo

Un tanque de área \(A = 2\ \text{m}^2\) recibe un caudal \(q\) y se vacía por un orificio con caudal \(k\sqrt{h}\), con \(k = 0{,}5\). El balance de volumen es:

\[
\frac{dh}{dt} = f(h, q) = \frac{q - k\sqrt{h}}{A}
\]

### Paso 1. Punto de operación (a mano)

En equilibrio, \(\frac{dh}{dt} = 0\): entra lo mismo que sale. Con \(h_0 = 4\ \text{m}\): \(q_0 = 0{,}5\sqrt{4} = 1\ \text{m}^3/\text{s}\).

### Paso 2. Derivadas parciales en el punto (a mano)

\[
\frac{\partial f}{\partial h} = -\frac{k}{2A\sqrt{h}}\bigg|_{h_0 = 4} = -\frac{0{,}5}{2\cdot 2\cdot 2} = -\frac{1}{16}, \qquad
\frac{\partial f}{\partial q} = \frac{1}{A} = \frac{1}{2}
\]

### Paso 3. El modelo lineal

Con las desviaciones \(\delta h = h - h_0\) y \(\delta q = q - q_0\):

\[
\frac{d\,\delta h}{dt} = -\frac{1}{16}\,\delta h + \frac{1}{2}\,\delta q
\]

Es una EDO lineal de primer orden con constante de tiempo \(\tau = 16\ \text{s}\). Ante un aumento de caudal de \(0{,}1\), el nivel subiría en régimen permanente \(\delta h = \frac{0{,}5\cdot 0{,}1}{1/16} = 0{,}8\ \text{m}\), es decir, hasta 4,8 m.

### Paso 4. Compara el modelo lineal con el real

**Archivo:** `taller6.py`

```python
import numpy as np
import sympy as sp
from scipy.integrate import solve_ivp

h, q = sp.symbols("h q", positive=True)
A, k = 2, sp.Rational(1, 2)
f = (q - k * sp.sqrt(h)) / A
h0 = 4
q0 = k * sp.sqrt(h0)
a = sp.diff(f, h).subs({h: h0, q: q0})
b = sp.diff(f, q).subs({h: h0, q: q0})
print("1) equilibrio: h0 =", h0, "m, q0 =", q0, "m³/s")
print("2) ∂f/∂h =", a, "  ∂f/∂q =", b, "  ->  τ =", -1 / a, "s")

dq = 0.1
no_lineal = lambda t, y: [(float(q0) + dq - 0.5 * np.sqrt(y[0])) / 2]
lineal = lambda t, y: [float(a) * y[0] + float(b) * dq]
for T in [10, 20, 50, 200]:
    hn = solve_ivp(no_lineal, [0, T], [h0], rtol=1e-9).y[0, -1]
    hl = h0 + solve_ivp(lineal, [0, T], [0.0], rtol=1e-9).y[0, -1]
    print(f"3) t = {T:>3} s: h no lineal = {hn:.4f} m   h lineal = {hl:.4f} m")
print("   equilibrio no lineal exacto:", round(((float(q0) + dq) / 0.5) ** 2, 4), "m")
```

```bash
python3 taller6.py
```

**Salida real:**
```text
1) equilibrio: h0 = 4 m, q0 = 1 m³/s
2) ∂f/∂h = -1/16   ∂f/∂q = 1/2   ->  τ = 16 s
3) t =  10 s: h no lineal = 4.3735 m   h lineal = 4.3718 m
3) t =  20 s: h no lineal = 4.5785 m   h lineal = 4.5708 m
3) t =  50 s: h no lineal = 4.7930 m   h lineal = 4.7649 m
3) t = 200 s: h no lineal = 4.8400 m   h lineal = 4.8000 m
   equilibrio no lineal exacto: 4.84 m
```

`solve_ivp` integra numéricamente la EDO (la verás por dentro en Métodos Numéricos). Lee la tabla:

- Al principio, ambos modelos casi coinciden (error de 2 mm a los 10 s).
- Con el tiempo, el nivel real se aleja del punto de operación y la diferencia crece: el real llega a 4,84 m y el lineal a 4,80 m.

El modelo linealizado es una herramienta, no la realidad: vale mientras las desviaciones sean pequeñas. Todo el Control clásico (Ogata) descansa en esta aproximación, y por eso un controlador se diseña **para un punto de operación**.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(\frac{\partial f}{\partial h} = -\frac{1}{8}\) | Olvidaste el 2 de la derivada de \(\sqrt{h}\) | \(\frac{d}{dh}\sqrt{h} = \frac{1}{2\sqrt{h}}\). |
| El modelo lineal da niveles de 0,8 m | Olvidaste sumar \(h_0\) | El lineal trabaja con desviaciones: \(h = h_0 + \delta h\). |
| `ImportError: scipy` | SciPy no está instalado | Repite la instalación del Taller 0. |

### Retos para afianzar

1. Repite la linealización en \(h_0 = 1\ \text{m}\). ¿Cambia la constante de tiempo? ¿Qué significa para un controlador diseñado a 4 m?
2. Prueba con \(\delta q = 0{,}5\) (un cambio grande). ¿Cuánto se equivoca ahora el modelo lineal en el equilibrio?
3. Linealiza el péndulo \(\ddot\theta = -\frac{g}{\ell}\operatorname{sen}\theta\) alrededor de \(\theta = 0\) y alrededor de \(\theta = \pi\) (invertido). ¿Qué signo cambia y qué significa?

<details>
<summary>Ver las respuestas</summary>

1. Sí: \(\tau = \frac{2A\sqrt{h_0}}{k} = \frac{2\cdot2\cdot1}{0{,}5} = 8\) s, la mitad. El tanque responde el doble de rápido, y un controlador ajustado a 4 m queda mal ajustado a 1 m.
2. El modelo lineal predice \(4+\frac{0{,}5\cdot0{,}5}{1/16} = 8\) m. El real es \(\left(\frac{1{,}5}{0{,}5}\right)^2 = 9\) m. Se equivoca en 1 metro, contra 4 cm con el cambio pequeño.
3. Cerca de 0, \(\operatorname{sen}\theta\approx\theta\): \(\ddot\theta = -\frac g\ell\theta\), y oscila. Cerca de \(\pi\), con \(\theta = \pi+\delta\), \(\operatorname{sen}\theta\approx-\delta\): \(\ddot\delta = +\frac g\ell\delta\). El signo positivo significa que se aleja: es **inestable**.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**

Para \(f(x, y) = 3x^2 y - 2y^3 + 5x\), calcula \(\frac{\partial f}{\partial x}\) y \(\frac{\partial f}{\partial y}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\frac{\partial f}{\partial x} = \mathbf{6xy + 5}, \qquad \frac{\partial f}{\partial y} = \mathbf{3x^2 - 6y^2}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Halla las dos derivadas parciales de \(g(x, t) = e^{-2t}\operatorname{sen}(3x)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\frac{\partial g}{\partial x} = \mathbf{3e^{-2t}\cos(3x)}, \qquad \frac{\partial g}{\partial t} = \mathbf{-2e^{-2t}\operatorname{sen}(3x)}\]

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

Calcula \(dz\) para \(z = x^2 y + 3y\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[dz = \mathbf{(2xy)\,dx + (x^2 + 3)\,dy}\]

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

La potencia es \(P(V, R) = \frac{V^2}{R}\). Si \(V = 10\,\text{V}\) (error \(\pm 0.1\,\text{V}\)) y \(R = 5\,\Omega\) (error \(\pm 0.1\,\Omega\)), estima el error máximo \(\Delta P\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\frac{\partial P}{\partial V} = \frac{2V}{R} = 4\); \(\frac{\partial P}{\partial R} = -\frac{V^2}{R^2} = -4\). En el peor caso los errores se suman en valor absoluto:
\[\Delta P_{\max} \approx \lvert 4\rvert(0.1) + \lvert -4\rvert(0.1) = \mathbf{0.8\,\text{W}}\]

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

Si \(z = x^2 + y^2\) con \(x = \cos t\) e \(y = \operatorname{sen} t\), halla \(\frac{dz}{dt}\) por regla de la cadena.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\frac{dz}{dt} = 2x(-\operatorname{sen} t) + 2y(\cos t) = -2\cos t\operatorname{sen} t + 2\operatorname{sen} t\cos t = \mathbf{0}\]

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

Linealiza \(f(x, u) = x^2 u\) alrededor de \((x_0, u_0) = (2, 3)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f_0 = 12\), \(f_x(2,3) = 2xu = 12\), \(f_u(2,3) = x^2 = 4\).
**Respuesta:** \(\mathbf{f(x, u) \approx 12 + 12(x - 2) + 4(u - 3)}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

Verifica que \(\frac{\partial^2 f}{\partial x \partial y} = \frac{\partial^2 f}{\partial y \partial x}\) para \(f(x, y) = x e^{xy}\).

<details>
<summary>Ver solución paso a paso</summary>

\(f_x = e^{xy} + xy e^{xy}\), derivando en \(y\): \(f_{xy} = 2x e^{xy} + x^2 y e^{xy}\).
\(f_y = x^2 e^{xy}\), derivando en \(x\): \(f_{yx} = 2x e^{xy} + x^2 y e^{xy}\) (idénticas).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

En levitación magnética, la fuerza es \(F(i, x) = K\dfrac{i^2}{x^2}\). Obtén \(\Delta F\) alrededor de \((i_0, x_0)\).

<details>
<summary>Ver solución paso a paso</summary>

\[\left.\frac{\partial F}{\partial i}\right|_0 = \frac{2Ki_0}{x_0^2}, \qquad \left.\frac{\partial F}{\partial x}\right|_0 = -\frac{2Ki_0^2}{x_0^3} \implies \mathbf{\Delta F \approx \frac{2Ki_0}{x_0^2}\Delta i - \frac{2Ki_0^2}{x_0^3}\Delta x}\]

</details>

**Práctica guiada (predice antes de desplegar)**
Predice qué pasa con \(\frac{\partial q}{\partial h}\) si tratas \(u\) como constante.

<details>
<summary>Comprobar predicción</summary>

\(\frac{K u}{2\sqrt{h}}\).

</details>

**Detecta el error**

Un alumno derivó \(f(x, y) = x^2 y\) respecto a \(x\) y escribió \(2x + x^2\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Trató a \(y\) como variable. En la derivada parcial respecto a \(x\), \(y\) es un número fijo, como si fuera un 7: \(\frac{\partial f}{\partial x} = 2xy\). El otro resultado, \(x^2\), es la parcial respecto a \(y\).

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\Delta f \approx f_x(x_0,u_0)\Delta x + f_u(x_0,u_0)\Delta u\) | Linealización multivariable | Tema 3 |

## Bibliografía

- Stewart, J. *Cálculo de varias variables*, Cengage, Cap. 14.
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.7.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 13.3 Derivadas parciales | 238 | 9–40 primeras parciales · 71–80 segundas parciales | 9–39 y 71–79 impares | 504 |
| 13.4 Diferenciales | 247 | 1–10 diferencial total · 17–20 aproximar con la diferencial | 1–9 y 17–19 impares | 506 |
| 13.5 Regla de la cadena | 255 | 1–10 dw/dt · 15–26 parciales con la cadena | 1–9 y 15–25 impares | 506 |
| 13.7 Planos tangentes | 275 | 17–40 ecuación del plano tangente | 17–39 impares | 507 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: parcial-x
pregunta: Para \(f(x,y)=x^2 y\), ¿cuánto vale \(\partial f/\partial x\) en \((2,3)\)?
respuesta: 12
unidad: 
tolerancia: 1%
pista: Deriva respecto a \(x\) tratando \(y\) como constante: \(2xy\).
solucion: \(2(2)(3)=12\).
paso: \(2(2)(3)=12\).
paso: Resultado comprobado: 12.
```

```practica
id: parcial-y
pregunta: Para \(f(x,y)=x^2 y\), ¿cuánto vale \(\partial f/\partial y\) en \((2,3)\)?
respuesta: 4
unidad: 
tolerancia: 1%
pista: Deriva respecto a \(y\) tratando \(x\) como constante: \(x^2\).
solucion: \(2^2=4\).
paso: \(2^2=4\).
paso: Resultado comprobado: 4.
```

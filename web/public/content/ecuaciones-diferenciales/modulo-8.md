# Módulo 8: Resolver EDO con Laplace y la función de transferencia

**Objetivo:** usar la transformada de Laplace para resolver problemas de valor inicial de principio a fin, dominar las fracciones parciales para antitransformar, y entender la función de transferencia \(H(s)\), el puente entre las ecuaciones diferenciales, los circuitos y el control.

**Vienes de:** [Módulo 7: La transformada de Laplace](/curso/ecuaciones-diferenciales/7).

**Sigues con:** [Módulo 9: Sistemas de ecuaciones diferenciales](/curso/ecuaciones-diferenciales/9).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), secciones 7.2 «Transformadas de derivadas» y 7.3 «Teoremas de traslación». (Todos los resultados de abajo están verificados con cálculo simbólico.)

**Necesitas:** la [transformada de Laplace, su tabla y la transformada de derivadas](/curso/ecuaciones-diferenciales/7). Esto conecta directo con los [circuitos de segundo orden](/curso/circuitos-i/7) y con Control.

**Al terminar podrás:**
- Resolver un problema de valor inicial con el método de Laplace en cuatro pasos.
- Descomponer en fracciones parciales para poder antitransformar.
- Definir la función de transferencia \(H(s)\) y obtenerla de una ecuación diferencial.
- Explicar por qué \(H(s)\) es la misma idea en EDO, circuitos y control.

## Aprende construyendo

### Tema 1: El método de Laplace en cuatro pasos · Integración · 40 min

#### Explicación

![Método de Laplace en cuatro pasos](/content/figures/math-editorial/edo-laplace-puente.svg)

Observa el recorrido completo: Laplace transforma derivadas en multiplicaciones por `s` y devuelve la solución en tiempo al invertir.

Resolver un problema de valor inicial con Laplace sigue siempre el mismo camino (Zill, sección 7.2):

1. **Transformar** toda la ecuación, usando \(\mathcal{L}\{y'\}=sY-y(0)\) y \(\mathcal{L}\{y''\}=s^2Y-sy(0)-y'(0)\). Las condiciones iniciales entran aquí.
2. **Despejar** \(Y(s)\) algebraicamente (ya no hay derivadas).
3. **Descomponer** \(Y(s)\) en trozos que estén en la tabla (fracciones parciales, tema 2).
4. **Antitransformar** cada trozo para obtener \(y(t)\).

La gran ventaja sobre los capítulos anteriores: no se halla la solución general con constantes \(C_1, C_2\) para después despejarlas; la solución particular que cumple las condiciones iniciales **sale directa**.

#### Ejemplos

```pasos
titulo: Resolver y' + 2y = 0, y(0) = 3
paso: **Transformar.** \((sY - 3) + 2Y = 0\).
paso: **Despejar.** \((s+2)Y = 3 \Rightarrow Y = \dfrac{3}{s+2}\).
paso: **Antitransformar.** \(\dfrac{1}{s+2} \to e^{-2t}\), así que \(y = 3e^{-2t}\).
paso: **Comprobar.** \(y(0)=3\) ✓ y \(y'+2y = -6e^{-2t}+6e^{-2t}=0\) ✓.
```

```pasos
titulo: Resolver y'' + 4y = 0, y(0) = 1, y'(0) = 0
paso: **Transformar.** \(\big[s^2Y - s(1) - 0\big] + 4Y = 0\).
paso: **Despejar.** \((s^2+4)Y = s \Rightarrow Y = \dfrac{s}{s^2+4}\).
paso: **Antitransformar.** De la tabla, \(\dfrac{s}{s^2+4} \to \cos 2t\), así que \(y = \cos 2t\).
paso: **Comprobar.** \(y(0)=1\) ✓, \(y'(0)=0\) ✓ (un oscilador: masa-resorte o LC sin pérdidas).
```

#### Comprueba que funciona

Para \(y' + 2y = 0\) con \(y(0)=3\), el método da \(y=3e^{-2t}\): una exponencial que decae desde \(3\), igual que la respuesta natural de un RC del [capítulo 5 de Circuitos I](/curso/circuitos-i/5).

### Tema 2: Fracciones parciales para antitransformar · Integración · 35 min

#### Explicación

Cuando \(Y(s)\) es un cociente de polinomios que no está en la tabla, se parte en sumas de términos simples cuyo denominador sea un factor lineal. Cada término simple **sí** está en la tabla:

\[
\boxed{\frac{N(s)}{(s-p_1)(s-p_2)} = \frac{A}{s-p_1} + \frac{B}{s-p_2}}
\]

Cada \(\dfrac{A}{s-p}\) se antitransforma como \(A\,e^{pt}\). Los valores \(p_1, p_2\) (las raíces del denominador, llamadas **polos**) deciden la forma de la respuesta: reales negativos → decae; imaginarios → oscila.

![Descomposición en fracciones parciales en el dominio s para antitransformar polos reales, repetidos y complejos conjugados](/content/figures/math-editorial/ed-m8-parciales-laplace.svg)

#### Ejemplos

```pasos
titulo: Resolver y' + 3y = 6, y(0) = 0
paso: **Transformar.** \(sY + 3Y = \dfrac{6}{s}\) (porque \(\mathcal{L}\{6\}=6/s\)).
paso: **Despejar.** \((s+3)Y = \dfrac{6}{s} \Rightarrow Y = \dfrac{6}{s(s+3)}\).
paso: **Fracciones parciales.** \(\dfrac{6}{s(s+3)} = \dfrac{2}{s} - \dfrac{2}{s+3}\).
paso: **Antitransformar.** \(\dfrac{2}{s}\to 2\) y \(\dfrac{2}{s+3}\to 2e^{-3t}\), así que \(y = 2 - 2e^{-3t}\).
paso: **Interpretar.** Sube de \(0\) hacia el valor final \(2\): es la respuesta al escalón de un sistema de primer orden. ✓
```

```practica
id: lap-valor-final
pregunta: En \(y = 2 - 2e^{-3t}\), ¿hacia qué valor tiende \(y\) cuando \(t\to\infty\)?
respuesta: 2
unidad:
tolerancia: 1%
pista: El término \(e^{-3t}\) se va a cero; queda la constante.
paso: Cuando \(t\to\infty\), el término \(e^{-3t}\) tiende a \(0\).
paso: Queda solo la constante: \(y\to 2\), el valor final o estado estable.
```

#### Comprueba que funciona

La descomposición \(\dfrac{6}{s(s+3)} = \dfrac{2}{s} - \dfrac{2}{s+3}\) se verifica sumando: \(\dfrac{2(s+3) - 2s}{s(s+3)} = \dfrac{6}{s(s+3)}\) ✓.

### Tema 3: La función de transferencia H(s) · Integración · 40 min

#### Explicación

Considera un sistema descrito por una ecuación diferencial con una **entrada** \(x(t)\) y una **salida** \(y(t)\), por ejemplo \(y'' + 3y' + 2y = x(t)\). Si transformas **con condiciones iniciales cero**, la relación entre salida y entrada en el dominio \(s\) es un cociente fijo que solo depende del sistema:

\[
\boxed{H(s) = \frac{Y(s)}{X(s)}}
\]

Esa \(H(s)\) es la **función de transferencia**. Para la ecuación de arriba:

\[
(s^2 + 3s + 2)Y(s) = X(s) \quad\Rightarrow\quad H(s) = \frac{1}{s^2 + 3s + 2} = \frac{1}{(s+1)(s+2)}.
\]

**Por qué importa:** \(H(s)\) resume todo el comportamiento del sistema en una sola expresión. Sus **polos** (raíces del denominador: aquí \(s=-1\) y \(s=-2\)) dicen si el sistema es estable y cómo responde, sin resolver la ecuación cada vez. Es exactamente la misma idea que verás en:
- **Circuitos:** la impedancia y los filtros se escriben como \(H(s)\).
- **Control (Ogata):** toda la asignatura gira en torno a \(H(s)\), sus polos y su estabilidad.

El denominador de \(H(s)\) igualado a cero, \(s^2+3s+2=0\), es la **misma ecuación característica** que viste en las ecuaciones homogéneas de segundo orden ([capítulo 5](/curso/ecuaciones-diferenciales/5)) y en los circuitos RLC ([Circuitos I, capítulo 7](/curso/circuitos-i/7)). Todo es la misma matemática.

![Función de transferencia H(s) = Y(s)/U(s) con condiciones iniciales nulas y su relación con la respuesta al impulso h(t)](/content/figures/math-editorial/ed-m8-funcion-transferencia-hs.svg)

#### Ejemplos

```pasos
titulo: Hallar H(s) de y'' + 3y' + 2y = x(t)
paso: **Transformar con CI cero.** \(s^2Y + 3sY + 2Y = X\).
paso: **Factorizar \(Y\).** \((s^2 + 3s + 2)Y = X\).
paso: **Dividir.** \(H(s) = \dfrac{Y}{X} = \dfrac{1}{s^2+3s+2}\).
paso: **Factorizar el denominador.** \(= \dfrac{1}{(s+1)(s+2)}\): polos en \(s=-1\) y \(s=-2\) (ambos negativos → sistema estable). ✓
```

```practica
id: tf-polos
pregunta: La función de transferencia \(H(s) = \dfrac{1}{(s+1)(s+2)}\) tiene un polo en \(s=-1\). ¿Dónde está el otro polo? (escribe el valor de \(s\))
respuesta: -2
unidad:
tolerancia: 0
pista: Los polos son las raíces del denominador: donde cada factor se hace cero.
paso: Los polos son las raíces del denominador: donde cada factor vale cero.
paso: El factor \((s+2)=0\) da \(s=-2\); con el otro polo \(s=-1\), ambos son negativos y el sistema es estable.
```

#### Comprueba que funciona

Si la respuesta al impulso de un sistema es \(\mathcal{L}^{-1}\{H(s)\}\), para \(H(s)=\dfrac{1}{(s+1)(s+2)}\) las fracciones parciales dan \(\dfrac{1}{s+1}-\dfrac{1}{s+2}\), y antitransformando, \(h(t)=e^{-t}-e^{-2t}\): una combinación de decaimientos fijada por los polos \(-1\) y \(-2\).

### Tema 4: El teorema de convolución · Experto · 40 min

#### Explicación

**Para qué sirve:** da la respuesta de un sistema a **cualquier** entrada a partir de su respuesta al impulso.

**Definición.**

\[
(f * g)(t) = \int_0^t f(\tau)\,g(t-\tau)\,d\tau
\]

**Teorema.** \(\mathcal{L}\{f * g\} = F(s)\,G(s)\). Multiplicar en \(s\) es convolucionar en el tiempo.

![Teorema de convolución: el producto H(s)·U(s) en Laplace equivale a la integral de convolución (h * u)(t) en el tiempo](/content/figures/math-editorial/ed-m8-teorema-convolucion.svg)

#### Ejemplos

**Ejemplo resuelto.** Antitransforma \(\dfrac{1}{s(s+1)}\).

1. Son \(F = 1/s\) (\(f = 1\)) y \(G = 1/(s+1)\) (\(g = e^{-t}\)).
2. \(\int_0^t 1\cdot e^{-(t-\tau)}\,d\tau = 1 - e^{-t}\).
3. Comprueba con fracciones parciales: \(\dfrac1s - \dfrac1{s+1}\) da lo mismo. ✓

**Idea.** Cada trozo de la entrada en el instante \(\tau\) produce una respuesta que ha envejecido \(t - \tau\). La salida es la suma de todas.

> **Error común:** creer que la transformada de un producto es el producto de las transformadas.

#### Comprueba que funciona

Calcula \(t * 1\).

<details>
<summary>Ver solución</summary>

\(\int_0^t \tau\,d\tau = t^2/2\). Su transformada es \(1/s^3 = (1/s^2)(1/s)\).

</details>

## Taller 8: Un horno que se apaga a mitad de camino

> **Qué vas a resolver:** \(y'+0{,}5y = f(t)\), \(y(0)=0\), donde \(f\) vale 10 durante 4 minutos y después 0. Con los métodos anteriores tendrías que resolver dos problemas y pegarlos; con Laplace es uno.

### Paso 1. Transformar

\(f(t) = 10-10u(t-4)\), entonces \(F = \frac{10}{s}(1-e^{-4s})\).

\[
(s+0{,}5)Y = \frac{10}{s}(1-e^{-4s}) \;\Rightarrow\; Y = \frac{10}{s(s+0{,}5)}(1-e^{-4s})
\]

### Paso 2. Fracciones parciales

\(\frac{10}{s(s+0{,}5)} = \frac{20}{s}-\frac{20}{s+0{,}5}\), que en el tiempo es \(g(t) = 20(1-e^{-0{,}5t})\).

### Paso 3. Interpretar \(e^{-4s}\)

Es «lo mismo, 4 minutos después, y restando»:

\[
y(t) = g(t) - g(t-4)\,u(t-4)
\]

- **Hasta 4 min:** \(20(1-e^{-0{,}5t})\). En \(t=4\) vale \(20(1-e^{-2}) = 17{,}29\).
- **Después:** los 20 se cancelan y queda \(17{,}29\,e^{-0{,}5(t-4)}\): se enfría.

### Paso 4. Compruébalo

`taller8.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

g = lambda t: np.where(t > 0, 20 * (1 - np.exp(-0.5 * t)), 0)
t = np.linspace(0, 14, 1401)
y = g(t) - g(t - 4)
num = solve_ivp(lambda s, v: (10 if s < 4 else 0) - 0.5 * v, (0, 14), [0], t_eval=t, max_step=0.01).y[0]
print(f"mayor diferencia con la simulación: {abs(y - num).max():.1e}")
for m in (4, 6, 14):
    print(f"minuto {m:2d}: y = {y[m * 100]:.2f}")
plt.plot(t, y)
plt.axvline(4, color="gray", ls=":", label="se apaga")
plt.xlabel("tiempo (min)")
plt.ylabel("temperatura")
plt.legend()
plt.savefig("m8-horno.png")
```

```bash
python3 taller8.py
```

```salida
mayor diferencia con la simulación: 4.5e-03
minuto  4: y = 17.29
minuto  6: y = 6.36
minuto 14: y = 0.12
```

![Sube mientras está encendido y decae desde el minuto 4](./figures/m8-horno.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\frac{10}{s+0{,}5}\) sola | Olvidaste el \(\frac1s\) de la entrada constante | Una entrada que dura es \(\frac{10}{s}\). |
| Un salto en \(t=4\) | Escribiste \(g(t)\,u(t-4)\) | El atraso va también **dentro**: \(g(t-4)\). |
| Coeficientes 10 y −10 | Tapaste mal | En \(s=0\): \(\frac{10}{0{,}5} = 20\). |

## Problemas de tu libro

Practica con Zill (9.ª ed.), secciones 7.2 y 7.3: resolver problemas de valor inicial de primer y segundo orden con Laplace, y descomponer en fracciones parciales. Para la función de transferencia, el puente natural es Ogata, *Ingeniería de control moderna*, capítulo 2. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

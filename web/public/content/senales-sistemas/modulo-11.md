# Módulo 11: Muestreo, señales discretas y Transformada Z

**Vienes de:** [Señales y Sistemas, módulo 10](/curso/senales-sistemas/10).

**Sigues con:** [Módulo 12: Puente a Ogata: modelado de sistemas físicos y diagramas de bloques](/curso/senales-sistemas/12).
**Necesitas:** Transformada de Laplace ([Módulo 5](/curso/senales-sistemas/5)) y serie geométrica ([Cálculo, capítulo 5](/curso/calculo/5)).
**Al terminar podrás:**
- Aplicar el Teorema de muestreo de Nyquist-Shannon (\(f_s > 2 f_{\max}\)) para evitar aliasing.
- Calcular la Transformada Z de secuencias discretas y evaluar la estabilidad en el círculo unitario \(\lvert z\rvert < 1\) (vía \(z = e^{sT}\)).

### Antes de empezar: el problema en palabras y los símbolos

En una película, las ruedas de un carro a veces parecen girar al revés. La cámara toma 24 fotos por segundo y la rueda se mueve demasiado rápido para esas fotos: es **aliasing**. A un microcontrolador le pasa lo mismo con un sensor. Este módulo dice cuántas fotos hacen falta y cómo se trabaja con una señal que ya es una lista de números.

| Símbolo | Qué es |
|---|---|
| \(f_s\) | Muestras por segundo |
| \(T = 1/f_s\) | Tiempo entre muestras |
| \(f_s/2\) | Frecuencia de Nyquist: la más alta que se puede distinguir |
| \(X(z)\) | La lista de muestras escrita como polinomio en \(z^{-1}\) |

### Tema 1: Nyquist-Shannon, Transformada Z y plano s → plano z · Integración · 40 min

#### Explicación

**Problema de apertura**
Un microcontrolador lee un sensor cada \(T\) segundos. ¿Qué frecuencia mínima de muestreo evita que una señal rápida se disfrace de lenta (aliasing)?

Para reconstruir exactamente una señal limitada en banda a \(f_{\max}\), la frecuencia de muestreo debe superar el doble del máximo (**Nyquist-Shannon**): \(\boxed{\,f_s > 2 f_{\max}\,}\).

La **Transformada Z** es la versión discreta de Laplace evaluando \(z = e^{sT}\):

\[
\boxed{\,X(z) = \sum_{n=0}^{\infty} x[n]\,z^{-n}, \qquad \mathcal{Z}\{a^n u[n]\} = \frac{1}{1 - a z^{-1}} = \frac{z}{z - a} \quad (\lvert z\rvert > \lvert a\rvert)\,}
\]

Como \(z = e^{(\sigma + j\omega)T} = e^{\sigma T} e^{j\omega T}\), el semiplano izquierdo estable \(\sigma < 0\) del plano \(s\) se mapea exactamente al **interior del círculo unitario \(\lvert z\rvert < 1\)**.

![Mapeo del plano s al plano z y círculo unitario](/content/figures/senales/plano-s-a-plano-z.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Nyquist-Shannon, Transformada Z y plano s → plano z)**

**Ejemplo.** Una señal con componente máxima de \(50\) Hz debe muestrearse a \(f_s>2(50)=100\) Hz (Nyquist). Y un polo continuo se mapea al plano \(z\) con \(z=e^{sT_s}\):
- Con \(s=-2\) y \(T_s=0{,}1\): \(z=e^{-0{,}2}\approx 0{,}8187\) (dentro del círculo → estable).
- El semiplano izquierdo estable del plano \(s\) se mapea al interior del círculo unitario del plano \(z\).

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-11-1
pregunta: El polo \(s=-2\) se muestrea con \(T=0{,}1\) s. ¿Dónde queda en el plano \(z\)?
respuesta: 0,8187
tolerancia: 1%
pista: Usa \(z=e^{sT}\).
solucion: \(e^{-0{,}2}\approx0{,}8187\), dentro del círculo unitario.
paso: Usa \(z=e^{sT}\).
paso: \(e^{-0{,}2}\approx0{,}8187\), dentro del círculo unitario.
```

### Tema 2: Ecuaciones en diferencias · Integración · 40 min

#### Explicación

![Realización en bloques de una ecuación en diferencias con retardos unitarios z⁻¹ y coeficientes ak, bk](/content/figures/eng-editorial/ss-m11-ecuacion-diferencias.svg)

Una **ecuación en diferencias** es el equivalente discreto de una ecuación diferencial y describe exactamente cómo se programa un filtro o controlador digital en código: calcula la salida actual \(y[n]\) como combinación lineal de muestras presentes y pasadas de la entrada \(x[n-k]\) y salidas anteriores \(y[n-m]\).

**Para qué sirve:** es como se programa un sistema digital: la salida actual a partir de entradas y salidas anteriores.

#### Ejemplos

**Ejemplo resuelto.** \(y[n] = 0{,}5\,y[n-1] + x[n]\), en reposo, con un escalón.

| n | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| y | 1 | 1,5 | 1,75 | 1,875 |

El valor final sale de \(y = 0{,}5y + 1\): vale 2.

**Con la transformada Z.** Un retraso es multiplicar por \(z^{-1}\):

\[
H(z) = \frac{1}{1 - 0{,}5z^{-1}}
\]

El polo está en \(z = 0{,}5\). Como \(|z| < 1\), es estable.

> **Error común:** olvidar las condiciones iniciales y obtener otra respuesta.

#### Comprueba que funciona

¿Es estable \(y[n] = 1{,}2\,y[n-1] + x[n]\)?

<details>
<summary>Ver solución</summary>

No. El polo 1,2 está fuera del círculo unitario y la salida crece sin límite.

</details>

### Tema 3: Filtros digitales FIR e IIR · Integración · 45 min

#### Explicación

![Comparación directa entre filtro digital FIR (sin realimentación, siempre estable, fase lineal) e IIR (con realimentación, orden menor)](/content/figures/eng-editorial/ss-m11-fir-vs-iir.svg)

**Para qué sirve:** limpiar la lectura de un sensor con unas pocas líneas de código.

| Tipo | Usa | Estabilidad | Costo |
|---|---|---|---|
| FIR | solo entradas | siempre estable | más coeficientes |
| IIR | entradas y salidas anteriores | hay que comprobarla | muy barato |

**FIR, media móvil de 3 muestras:** \(y[n] = (x[n] + x[n-1] + x[n-2])/3\).

**IIR de primer orden:** \(y[n] = a\,y[n-1] + (1-a)\,x[n]\).

#### Ejemplos

**Ejemplo resuelto.** Entrada \(3, 3, 9, 3, 3\) con media móvil, desde la tercera muestra: \(5, 5, 5\). El pico de 9 se reparte en tres muestras.

**Fase.** Un FIR con coeficientes simétricos retrasa todas las frecuencias igual y no deforma la señal.

> **Error común:** acercar \(a\) a 1 para filtrar más sin ver que la respuesta se vuelve muy lenta.

#### Comprueba que funciona

Con \(a = 0{,}9\), salida en 0 y entrada 10, ¿cuánto vale la primera salida?

<details>
<summary>Ver solución</summary>

\(0{,}9\cdot 0 + 0{,}1\cdot 10 = 1\).

</details>

### Tema 4: La DFT y la FFT · Experto · 45 min

#### Explicación

La **Transformada Discreta de Fourier (DFT)** toma un bloque finito de \(N\) muestras en el tiempo y calcula su contenido en \(N\) frecuencias discretas. Evaluarla directo cuesta \(O(N^2)\) operaciones; el algoritmo **FFT** (*Fast Fourier Transform*) obtiene exactamente el mismo resultado en \(O(N\log_2 N)\), haciendo posible el análisis espectral en tiempo real.

**Para qué sirve:** ver qué frecuencias hay en una señal medida.

**DFT** de \(N\) muestras:

\[
X[k] = \sum_{n=0}^{N-1} x[n]\,e^{-j2\pi kn/N}
\]

El índice \(k\) corresponde a \(k f_s/N\) Hz.

![Comparación de complejidad computacional entre la DFT directa O(N²) y el algoritmo rápido FFT de Cooley-Tukey O(N log2 N)](/content/figures/eng-editorial/ss-m11-dft-vs-fft.svg)

#### Ejemplos

**Ejemplo resuelto.** \(x = \{1, 0, -1, 0\}\) es un coseno de un cuarto de \(f_s\).

1. \(X[0] = 1 + 0 - 1 + 0 = 0\): no tiene componente continua.
2. \(X[1] = 1 + 0 + (-1)(-1) + 0 = 2\).
3. \(X[2] = 1 + (-1) = 0\).
4. \(X[3] = 2\), el espejo de \(X[1]\).

**FFT.** Es el mismo resultado calculado dividiendo el problema a la mitad una y otra vez: pasa de unas \(N^2\) operaciones a \(N\log_2 N\). Para \(N = 1024\), de 1 048 576 a 10 240.

> **Error común:** mirar frecuencias por encima de \(f_s/2\) como si fueran nuevas.

#### Comprueba que funciona

Con \(f_s = 8\) kHz y \(N = 1024\), ¿cada cuántos Hz hay un punto?

<details>
<summary>Ver solución</summary>

\(8000/1024 = 7{,}8125\) Hz.

</details>

### Tema 5: Práctica de muestreo Nyquist, Transformada Z y filtros digitales · Experto · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Frecuencia mínima de muestreo](/content/figures/senales/senales-sistemas-m11-fig2-187.svg)

Una señal contiene frecuencias hasta \(f_{\max} = 4\,\text{kHz}\). ¿Cuál es su frecuencia mínima de Nyquist?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Teorema de muestreo de Nyquist-Shannon: para evitar aliasing y poder reconstruir una señal limitada en banda a \(f_{\max}\), la frecuencia de muestreo debe satisfacer \(f_s > 2 f_{\max}\).
- **Desarrollo paso a paso:** \(f_s > 2(4\,\text{kHz}) = \mathbf{8\,\text{kHz}}\).
- **Comprobación:** \(8\,\text{kHz} / 2 = 4\,\text{kHz} = f_{\max}\); con cualquier \(f_s \le 8\,\text{kHz}\) las réplicas espectrales se solapan o tocan en \(4\,\text{kHz}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Transformada Z de exponencial discreta](/content/figures/senales/senales-sistemas-m11-fig3-187.svg)

Calcula \(X(z)\) de \(x[n] = 3(0.5)^n u[n]\) y su polo.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Par básico de Transformada Z causal: \(\mathcal{Z}\{a^n u[n]\} = \frac{1}{1 - a z^{-1}} = \frac{z}{z - a}\) con ROC \(|z| > |a|\).
- **Desarrollo paso a paso:** \(X(z) = \mathbf{\frac{3z}{z - 0.5}}\), polo en \(\mathbf{z = 0.5}\) (dentro del círculo unitario \(\implies\) estable).
- **Comprobación:** \(|z_p| = 0.5 < 1\), por lo que el círculo unitario \(|z|=1\) pertenece a la ROC \(|z| > 0.5\) y la secuencia \(x[n]\) es absolutamente sumable.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Ecuación en diferencias a H(z)](/content/figures/senales/senales-sistemas-m11-fig4-187.svg)

Un filtro digital cumple \(y[n] = 0.8 y[n - 1] + 0.2 x[n]\). Halla \(H(z) = Y(z)/X(z)\) y determina si es estable.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Propiedad de desplazamiento en el tiempo de la Transformada Z (reposo inicial): \(\mathcal{Z}\{y[n - 1]\} = z^{-1} Y(z)\); un sistema causal discreto es BIBO estable si todos sus polos cumplen \(|z_k| < 1\).
- **Desarrollo paso a paso:** \(Y(z)(1 - 0.8z^{-1}) = 0.2 X(z) \implies \mathbf{H(z) = \frac{0.2 z}{z - 0.8}}\). Polo en \(0.8 < 1 \implies\) **estable**.
- **Comprobación:** El único polo está en \(z = 0.8\) (\(|z| < 1\)) y la ganancia DC en \(z = 1\) es \(H(1) = 0.2 / 0.2 = 1\) (filtro pasa-bajas exponencial de ganancia unitaria).

</details>

**Ejercicio 4 (Nivel 3 · Examen)**

![Mapeo s → z](/content/figures/senales/senales-sistemas-m11-fig5-187.svg)

Un polo continuo está en \(s = -2\) y se muestrea cada \(T = 0.1\,\text{s}\). ¿Dónde cae el polo discreto \(z = e^{sT}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(z = e^{-2(0.1)} = e^{-0.2} \approx \mathbf{0.8187}\) (dentro del círculo unitario).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice dónde cae en el plano \(z\) un polo continuo estable \(s = -2\) tras muestrear con \(T = 0.1\,\text{s}\).

<details>
<summary>Comprobar predicción</summary>

\(z = e^{-0.2} \approx 0.8187\) (dentro del círculo unitario).

</details>

**Detecta el error**

Un alumno muestreó una senoide de \(6\,\text{kHz}\) a \(8\,\text{kHz}\) y creyó que bastaba por ser mayor. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Hace falta **más del doble**: más de 12 kHz. A 8 kHz las muestras son idénticas a las de una senoide de \(\lvert6-8\rvert = 2\) kHz, y ningún programa puede distinguirlas después. El filtro va **antes** de muestrear.

</details>

## Taller 11: Un filtro digital hecho a mano

> **Qué vas a resolver:** predecir a qué frecuencia falsa aparece una vibración mal muestreada, y diseñar el filtro \(y[n] = 0{,}8\,y[n-1] + 0{,}2\,x[n]\) sabiendo exactamente qué hace.

### Paso 1. La frecuencia falsa

Una vibración de 6 kHz se mide a 8 kHz. Nyquist es 4 kHz, y 6 se pasa. La frecuencia aparente es la distancia al múltiplo de \(f_s\) más cercano: \(\lvert 6-8\rvert = 2\) kHz.

### Paso 2. Qué hace el filtro

Con \(z^{-1}\) como «muestra anterior»: \(Y = 0{,}8z^{-1}Y + 0{,}2X\). Despeja:

\[
H(z) = \frac{Y}{X} = \frac{0{,}2}{1-0{,}8z^{-1}} = \frac{0{,}2z}{z-0{,}8}
\]

- **Señal constante** (\(z = 1\)): \(\frac{0{,}2}{1-0{,}8} = 1\). La deja igual.
- **Lo más rápido posible** (\(z=-1\), una muestra arriba y otra abajo): \(\frac{0{,}2}{1+0{,}8} = 0{,}111\). La reduce a la novena parte.

Deja pasar lo lento y frena lo rápido: es un pasa-bajas. El polo está en 0,8, dentro del círculo de radio 1, así que es estable.

### Paso 3. Tres muestras a mano

Entra un escalón: 1, 1, 1… y parte de 0.

- \(y[0] = 0{,}8\cdot0 + 0{,}2 = 0{,}2\)
- \(y[1] = 0{,}8\cdot0{,}2 + 0{,}2 = 0{,}36\)
- \(y[2] = 0{,}8\cdot0{,}36 + 0{,}2 = 0{,}488\)

La fórmula cerrada es \(1 - 0{,}8^{\,n+1}\): con \(n=2\) da \(1-0{,}512 = 0{,}488\).

### Paso 4. Compruébalo

`taller11.py`

```python
import numpy as np
import matplotlib.pyplot as plt

fs = 8000
n = np.arange(8000)
x = np.sin(2 * np.pi * 6000 * n / fs)
espectro = abs(np.fft.rfft(x))
print("6000 Hz medidos a 8000 muestras/s parecen", espectro.argmax(), "Hz")

def filtrar(x):
    y, anterior = [], 0.0
    for valor in x:
        anterior = 0.8 * anterior + 0.2 * valor
        y.append(anterior)
    return np.array(y)

print("escalón :", np.round(filtrar(np.ones(3)), 3))
rapida = filtrar(np.array([1, -1] * 50))
print("alternada: amplitud final =", round(abs(rapida[-1]), 3))

azar = np.random.default_rng(2)
m = np.arange(120)
limpia = np.where(m > 30, 1.0, 0.0)
ruidosa = limpia + 0.25 * azar.standard_normal(120)
plt.plot(m, ruidosa, ".", alpha=0.6, label="medida")
plt.plot(m, filtrar(ruidosa), label="filtrada")
plt.plot(m, limpia, "k--", lw=1, label="real")
plt.xlabel("muestra")
plt.legend()
plt.savefig("m11-filtro.png")
```

```bash
python3 taller11.py
```

```salida
6000 Hz medidos a 8000 muestras/s parecen 2000 Hz
escalón : [0.2   0.36  0.488]
alternada: amplitud final = 0.111
```

![El filtro limpia el ruido, a cambio de llegar un poco tarde al escalón](./figures/m11-filtro.png)

Mira el precio: la curva filtrada llega tarde al salto. Un número más cercano a 1 que 0,8 limpia más y se atrasa más. No hay filtro gratis.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Frecuencia falsa de 14 kHz | Sumaste en vez de restar | Es la distancia al múltiplo más cercano: \(8-6\). |
| Ganancia en continua 0,2 | Evaluaste \(z=0\) | La señal constante es \(z=1\). |
| Polo en 1,25 | Dividiste 1 entre 0,8 | \(z - 0{,}8 = 0\) da \(z = 0{,}8\). |

## Resumen de fórmulas
\(f_s > 2f_{\max}\); \(z = e^{sT}\); estabilidad discreta \(\iff \lvert z_k\rvert < 1\).

## Bibliografía
- Ogata, K. *Sistemas de control en tiempo discreto*, Pearson, Caps. 1–2.

## Autoevaluación del capítulo

```practica
id: ss-nyquist
pregunta: Una señal con frecuencia máxima de 4 kHz. ¿Frecuencia mínima de muestreo (Nyquist) en kHz?
respuesta: 8
unidad: kHz
tolerancia: 1%
pista: \(f_s>2f_{max}\).
solucion: \(2\times4=8\ \text{kHz}\).
paso: \(2\times4=8\ \text{kHz}\).
paso: Resultado comprobado: 8.
```

```practica
id: ss-z
pregunta: En la transformada Z, un retardo de una muestra \(x[n-1]\) corresponde a multiplicar por \(z^{-k}\). ¿Cuánto vale \(k\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: Un retardo de una muestra.
solucion: \(z^{-1}\Rightarrow k=1\).
paso: \(z^{-1}\Rightarrow k=1\).
paso: Resultado comprobado: 1.
```

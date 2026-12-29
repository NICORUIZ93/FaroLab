# Módulo 10: Transformada de Fourier

**Vienes de:** [Señales y Sistemas, módulo 9](/curso/senales-sistemas/9).

**Sigues con:** [Módulo 11: Muestreo, señales discretas y Transformada Z](/curso/senales-sistemas/11).
**Necesitas:** Series de Fourier ([Módulo 9](/curso/senales-sistemas/9)) y Laplace ([Módulo 5](/curso/senales-sistemas/5)).
**Al terminar podrás:**
- Definir la Transformada de Fourier continua y calcular espectros de señales aperiódicas.
- Conectar la Transformada de Fourier con Laplace evaluando en \(s = j\omega\).

### Antes de empezar: el problema en palabras y los símbolos

La serie de Fourier es para señales que se repiten. Pero un chasquido ocurre una sola vez. La **transformada** de Fourier responde la misma pregunta para esas señales: ¿qué frecuencias contiene? El resultado, el espectro, es lo que ves en un ecualizador de música.

| Símbolo | Qué es |
|---|---|
| \(X(j\omega)\) | Cuánto hay de cada frecuencia y con qué atraso |
| \(\lvert X\rvert\) | Solo el «cuánto»: lo que se grafica como espectro |
| \(H(j\omega)\) | Qué le hace el sistema a cada frecuencia |
| Ancho de banda | Qué rango de frecuencias ocupa la señal |

### Tema 1: Del tiempo al espectro y relación s = jω · Integración · 35 min

#### Explicación

**Fundamento teórico:** La Transformada de Fourier \(X(j\omega) = \int_{-\infty}^\infty x(t)e^{-j\omega t}\,dt\) extiende la serie de Fourier a señales no periódicas haciendo tender el periodo \(T_0\to\infty\), de modo que el espectro discreto se vuelve continuo. Coincide exactamente con la Transformada de Laplace bilateral evaluada sobre el eje imaginario \(s = j\omega\), siempre que dicho eje pertenezca a la ROC de \(X(s)\).

**Problema de apertura**
¿Cómo analizas el espectro de frecuencias de un pulso único que nunca se repite?

Cuando el periodo \(T \to \infty\), las líneas discretas del espectro se juntan en un espectro continuo \(X(j\omega)\):

\[
\boxed{\,X(j\omega) = \int_{-\infty}^{\infty} x(t)\,e^{-j\omega t}\,dt, \qquad x(t) = \frac{1}{2\pi}\int_{-\infty}^{\infty} X(j\omega)\,e^{j\omega t}\,d\omega\,}
\]

Si \(x(t)\) es causal y estable, evaluando su Transformada de Laplace \(X(s)\) sobre el eje imaginario \(s = j\omega\) obtenemos directamente su Transformada de Fourier \(X(j\omega)\). Además, la **convolución en el tiempo se vuelve multiplicación en frecuencia**: \(Y(j\omega) = H(j\omega)X(j\omega)\).

![Convolución y respuesta en frecuencia](/content/figures/senales/s03-convolucion.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Del tiempo al espectro y relación s = jω)**

**Ejemplo.** Transformada de Fourier de un pulso rectangular de amplitud 1 y ancho 1 (de \(-\tfrac12\) a \(\tfrac12\)):
- \(X(\omega)=\int_{-1/2}^{1/2} e^{-j\omega t}\,dt=\dfrac{e^{j\omega/2}-e^{-j\omega/2}}{j\omega}=\dfrac{2\sin(\omega/2)}{\omega}\).
- Es \(\operatorname{sinc}(\omega/2)\). La relación con Laplace: \(X(\omega)=X(s)\big|_{s=j\omega}\), evaluar en el eje imaginario.

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-10-1
pregunta: La transformada de un pulso de amplitud 1 y ancho 2 es \(2\,\dfrac{\operatorname{sen}\omega}{\omega}\). ¿Cuánto vale en \(\omega=0\)?
respuesta: 2
tolerancia: 1%
pista: Usa el límite de \(\operatorname{sen}\omega/\omega\).
solucion: El límite es 1, así que vale 2: el área del pulso.
paso: Usa el límite de \(\operatorname{sen}\omega/\omega\).
paso: El límite es 1, así que vale 2: el área del pulso.
```

### Tema 2: Filtros analógicos y el filtro Butterworth · Integración · 45 min

#### Explicación

![Respuesta en frecuencia de filtros Butterworth de orden 1, 2 y 4](/content/figures/eng-editorial/sen-butterworth-bode.svg)

Observa que los tres órdenes pasan por `-3 dB` en `w_c`, pero a mayor orden cae mucho más rápido después del corte.

**Para qué sirve:** dejar pasar unas frecuencias y rechazar otras.

**Tipos.** Pasa-bajas, pasa-altas, pasa-banda y rechaza-banda. El filtro **ideal** corta en seco, pero es imposible: su respuesta al impulso empezaría antes del impulso.

**Butterworth pasa-bajas de orden \(n\):**

\[
|H(j\omega)| = \frac{1}{\sqrt{1 + (\omega/\omega_c)^{2n}}}
\]

Es lo más plano posible en la banda de paso y cae \(20n\) dB por década.

#### Ejemplos

**Ejemplo resuelto.** \(\omega = 10\,\omega_c\).

1. \(n = 1\): \(-20{,}04\) dB.
2. \(n = 2\): \(-40\) dB.
3. \(n = 4\): \(-80\) dB.

En \(\omega_c\) todos están en \(-3\) dB.

**Otros.** Chebyshev cae más rápido a cambio de rizado; Bessel cuida la forma de los pulsos.

> **Error común:** creer que subir el orden mueve la frecuencia de corte. Solo cambia la pendiente.

#### Comprueba que funciona

¿Qué orden necesitas para al menos 60 dB a \(10\,\omega_c\)?

<details>
<summary>Ver solución</summary>

\(n = 3\).

</details>

### Tema 3: Modulación de amplitud · Integración · 35 min

#### Explicación

![Modulación de amplitud AM: multiplicar m(t) por cos(ωc t) traslada el espectro a ±ωc con dos bandas laterales](/content/figures/eng-editorial/ss-m10-modulacion-am.svg)

**Para qué sirve:** subir un mensaje a una frecuencia alta para transmitirlo por radio y compartir el aire entre muchos.

**La propiedad.** Multiplicar por un coseno desplaza el espectro:

\[
x(t)\cos\omega_c t \;\leftrightarrow\; \tfrac12 X(\omega - \omega_c) + \tfrac12 X(\omega + \omega_c)
\]

#### Ejemplos

**Ejemplo resuelto.** Un tono de 1 kHz multiplicado por una portadora de 100 kHz produce dos componentes: 99 kHz y 101 kHz, porque

\[
\cos a\cos b = \tfrac12\cos(a-b) + \tfrac12\cos(a+b)
\]

**Demodulación.** Se multiplica otra vez por la portadora y un pasa-bajas recupera el mensaje.

> **Error común:** olvidar que la banda ocupada es el doble de la del mensaje.

#### Comprueba que funciona

Con audio de hasta 5 kHz, ¿cuánto ocupa la señal de AM?

<details>
<summary>Ver solución</summary>

10 kHz.

</details>

### Tema 4: Ventanas: mirar solo un trozo de la señal · Integración · 35 min

#### Explicación

**Para qué sirve:** un computador solo guarda un tramo de la señal. Cortarlo de golpe deforma el espectro.

**Fuga espectral.** Cortar equivale a multiplicar por un rectángulo, y eso reparte la energía de una frecuencia en sus vecinas.

**Ventana de Hann**, para \(n = 0 \ldots N-1\):

\[
w[n] = 0{,}5 - 0{,}5\cos\frac{2\pi n}{N-1}
\]

| Ventana | Pico principal | Lóbulos laterales |
|---|---|---|
| Rectangular | angosto | altos (−13 dB) |
| Hann | más ancho | bajos (−31 dB) |
| Hamming | más ancho | primero muy bajo (−41 dB) |

![Comparación entre ventana rectangular (lóbulo principal estrecho, fuga lateral alta) y ventana de Hann (lóbulo más ancho, fuga muy baja)](/content/figures/eng-editorial/ss-m10-ventanas-fuga-espectral.svg)

#### Ejemplos

**Ejemplo resuelto.** Con \(N = 5\), la ventana de Hann es \(0;\ 0{,}5;\ 1;\ 0{,}5;\ 0\).

> **Error común:** usar ventana rectangular para buscar una señal débil junto a una fuerte.

#### Comprueba que funciona

¿Por qué la ventana llega a cero en los extremos?

<details>
<summary>Ver solución</summary>

Para que no haya saltos bruscos al principio ni al final del tramo.

</details>

## Taller 10: Por qué lo corto en el tiempo es ancho en frecuencia

> **Qué vas a resolver:** el espectro de un pulso de altura 1 y ancho \(a\), y una regla que limita a todas las comunicaciones: a pulsos más cortos, más ancho de banda.

### Paso 1. La integral, sin saltos

El pulso vale 1 entre \(-\frac a2\) y \(\frac a2\):

\[
X = \int_{-a/2}^{a/2}e^{-j\omega t}dt = \left[\frac{e^{-j\omega t}}{-j\omega}\right]_{-a/2}^{a/2} = \frac{e^{j\omega a/2}-e^{-j\omega a/2}}{j\omega}
\]

Euler dice que \(e^{j\theta}-e^{-j\theta} = 2j\operatorname{sen}\theta\). La \(j\) se cancela:

\[
X(j\omega) = \frac{2\operatorname{sen}(\omega a/2)}{\omega}
\]

### Paso 2. Leer la fórmula

- **En el centro** (\(\omega\to0\)): \(\operatorname{sen}(\omega a/2)\approx\omega a/2\), así que \(X = a\). Es el área del pulso. Siempre es así: \(X(0)\) es el área de la señal.
- **Primer cero:** \(\omega a/2 = \pi\), o sea \(\omega = \frac{2\pi}{a}\), que en hertz es \(f = \frac1a\).

Con \(a = 1\) ms el primer cero está en 1000 Hz. Con \(a = 0{,}1\) ms, en 10 000 Hz: diez veces más corto, diez veces más ancho.

### Paso 3. Compruébalo con la FFT

La FFT es el método rápido con que las computadoras calculan espectros a partir de muestras.

`taller10.py`

```python
import numpy as np
import matplotlib.pyplot as plt

fs = 200_000                                   # muestras por segundo
t = np.arange(-0.05, 0.05, 1 / fs)
for a in (1e-3, 2e-4):
    x = np.where(abs(t) < a / 2, 1.0, 0.0)
    X = abs(np.fft.rfft(x)) / fs               # dividir entre fs aproxima la integral
    f = np.fft.rfftfreq(len(t), 1 / fs)
    cero = f[np.where(X < 0.02 * X[0])[0][0]]
    teo = a * abs(np.sinc(f * a))
    print(f"pulso de {a * 1000:.1f} ms: X(0) = {X[0] * 1000:.2f} ms (área), primer cero en {cero:.0f} Hz (1/a = {1 / a:.0f}), diferencia máxima = {abs(X - teo).max() / a * 100:.1f} %")
    plt.plot(f, X / X[0], label=f"pulso de {a * 1000:.1f} ms")
plt.xlim(0, 10_000)
plt.xlabel("frecuencia (Hz)")
plt.ylabel("espectro (normalizado)")
plt.legend()
plt.savefig("m10-espectro.png")
```

```bash
python3 taller10.py
```

```salida
pulso de 1.0 ms: X(0) = 1.00 ms (área), primer cero en 990 Hz (1/a = 1000), diferencia máxima = 0.2 %
pulso de 0.2 ms: X(0) = 0.20 ms (área), primer cero en 4910 Hz (1/a = 5000), diferencia máxima = 0.9 %
```

![El pulso corto reparte su energía en un rango de frecuencias cinco veces mayor](./figures/m10-espectro.png)

Por eso una conexión rápida necesita más ancho de banda: mandar más datos por segundo es mandar pulsos más cortos.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(X(0) = 1\) para cualquier \(a\) | Confundiste altura con área | \(X(0)\) es el área: altura por ancho. |
| Queda una \(j\) en el resultado | No la cancelaste | \(\frac{2j\operatorname{sen}}{j\omega}\): la \(j\) se va. |
| Primer cero en \(\frac{\pi}{a}\) | Igualaste \(\omega a = \pi\) | El argumento es \(\omega a/2\): el cero está en \(\frac{2\pi}{a}\). |

### Tema 5: Práctica de Transformada de Fourier y filtros · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Fourier de exponencial causal](/content/figures/senales/senales-sistemas-m10-fig2-813.svg)

Calcula la Transformada de Fourier de \(x(t) = e^{-3t}u(t)\) y su magnitud en \(\omega = 3\,\text{rad/s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(X(j\omega) = \mathbf{\frac{1}{3 + j\omega}}\). En \(\omega=3\): \(\lvert X(j3)\rvert = \frac{1}{\sqrt{18}} = \mathbf{0.2357}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Fourier del pulso rectangular](/content/figures/senales/senales-sistemas-m10-fig3-813.svg)

Calcula \(X(j\omega)\) para el pulso \(x(t) = 1\) en \([-1, 1]\) y \(0\) fuera.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[X(j\omega) = \int_{-1}^1 e^{-j\omega t}\,dt = \frac{e^{j\omega} - e^{-j\omega}}{j\omega} = \mathbf{\frac{2\operatorname{sen}\omega}{\omega}}\]

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Teorema de Parseval (energía espectral)](/content/figures/senales/senales-sistemas-m10-fig4-813.svg)

Calcula la energía de \(x(t) = e^{-2t}u(t)\) en el tiempo y confirma que coincide con \(\frac{1}{2\pi}\int_{-\infty}^\infty \frac{d\omega}{4 + \omega^2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** En tiempo: \(E = \int_0^\infty e^{-4t}dt = \mathbf{1/4}\). En frecuencia: \(\frac{1}{2\pi}\left[\frac{1}{2}\arctan(\omega/2)\right]_{-\infty}^\infty = \frac{\pi/2}{2\pi} = \mathbf{1/4}\).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

**Ejercicio 4 (Nivel 3 · Examen)**

![Filtrado ideal en frecuencia](/content/figures/senales/senales-sistemas-m10-fig5-813.svg)

Una señal \(x(t) = 4 + 6\cos(10t) + 2\cos(500t)\) pasa por un filtro pasa-bajas ideal de corte \(\omega_c = 100\,\text{rad/s}\) y ganancia 1. Escribe la salida \(y(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Solo pasan frecuencias \(\le 100\,\text{rad/s}\): \(\mathbf{y(t) = 4 + 6\cos(10t)}\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué ancho de espectro requiere un pulso temporal cada vez más estrecho.

<details>
<summary>Comprobar predicción</summary>

Cada vez más ancho (dualidad tiempo-frecuencia).

</details>

**Detecta el error**

Un compañero evaluó \(X(s) = \frac{1}{s-2}\) en \(s = j\omega\) y dijo que esa es la transformada de Fourier de \(e^{2t}u(t)\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La señal crece sin límite y la integral de Fourier no converge: no existe. Laplace sí funciona, porque multiplica por \(e^{-\sigma t}\), pero solo con \(\sigma>2\). El cambio \(s = j\omega\) (\(\sigma = 0\)) vale únicamente si el eje imaginario está dentro de la región de convergencia.

</details>

## Resumen de fórmulas
\(X(j\omega) = \int_{-\infty}^\infty x(t)e^{-j\omega t}dt\); \(Y(j\omega) = H(j\omega)X(j\omega)\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 4.

## Autoevaluación del capítulo

```practica
id: ss-ft-delta
pregunta: La transformada de Fourier de \(\delta(t)\) es una constante igual a...
respuesta: 1
unidad: 
tolerancia: 0
pista: El impulso contiene todas las frecuencias por igual.
solucion: \(\mathcal{F}\{\delta(t)\}=1\).
paso: \(\mathcal{F}\{\delta(t)\}=1\).
paso: Resultado comprobado: 1.
```
```practica
id: ss10-bw
pregunta: En un filtro pasa-bajas Butterworth de orden n = 2, ¿a qué pendiente cae la magnitud por encima de la frecuencia de corte ω_c?
respuesta: -40
unidad: dB/dec
tolerancia: 1%
pista: Cada orden añade −20 dB/década de atenuación.
paso: La caída asintótica de un Butterworth de orden n es −20n dB/década.
paso: Para n = 2: −20 × 2 = −40 dB/década.
```

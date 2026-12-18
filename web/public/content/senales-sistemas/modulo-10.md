# Módulo 10: Transformada de Fourier

**Vienes de:** [Señales y Sistemas, módulo 9](/curso/senales-sistemas/9).

**Sigues con:** [Módulo 11: Muestreo, señales discretas y Transformada Z](/curso/senales-sistemas/11).
**Necesitas:** Series de Fourier ([Módulo 9](/curso/senales-sistemas/9)) y Laplace ([Módulo 5](/curso/senales-sistemas/5)).
**Al terminar podrás:**
- Definir la Transformada de Fourier continua y calcular espectros de señales aperiódicas.
- Conectar la Transformada de Fourier con Laplace evaluando en \(s = j\omega\).

### Tema 1: Del tiempo al espectro y relación s = jω · Integración · 35 min

**Fundamento teórico:** La Transformada de Fourier \(X(j\omega) = \int_{-\infty}^\infty x(t)e^{-j\omega t}\,dt\) extiende la serie de Fourier a señales no periódicas haciendo tender el periodo \(T_0\to\infty\), de modo que el espectro discreto se vuelve continuo. Coincide exactamente con la Transformada de Laplace bilateral evaluada sobre el eje imaginario \(s = j\omega\), siempre que dicho eje pertenezca a la ROC de \(X(s)\).

#### Problema de apertura
¿Cómo analizas el espectro de frecuencias de un pulso único que nunca se repite?

Cuando el periodo \(T \to \infty\), las líneas discretas del espectro se juntan en un espectro continuo \(X(j\omega)\):

\[
\boxed{\,X(j\omega) = \int_{-\infty}^{\infty} x(t)\,e^{-j\omega t}\,dt, \qquad x(t) = \frac{1}{2\pi}\int_{-\infty}^{\infty} X(j\omega)\,e^{j\omega t}\,d\omega\,}
\]

Si \(x(t)\) es causal y estable, evaluando su Transformada de Laplace \(X(s)\) sobre el eje imaginario \(s = j\omega\) obtenemos directamente su Transformada de Fourier \(X(j\omega)\). Además, la **convolución en el tiempo se vuelve multiplicación en frecuencia**: \(Y(j\omega) = H(j\omega)X(j\omega)\).

![Convolución y respuesta en frecuencia](/content/figures/senales/s03-convolucion.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Del tiempo al espectro y relación s = jω)

**Ejemplo.** Transformada de Fourier de un pulso rectangular de amplitud 1 y ancho 1 (de \(-\tfrac12\) a \(\tfrac12\)):
- \(X(\omega)=\int_{-1/2}^{1/2} e^{-j\omega t}\,dt=\dfrac{e^{j\omega/2}-e^{-j\omega/2}}{j\omega}=\dfrac{2\sin(\omega/2)}{\omega}\).
- Es \(\operatorname{sinc}(\omega/2)\). La relación con Laplace: \(X(\omega)=X(s)\big|_{s=j\omega}\), evaluar en el eje imaginario.


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Fourier de exponencial causal](/content/figures/senales/senales-sistemas-m10-fig2-813.svg)

Calcula la Transformada de Fourier de \(x(t) = e^{-3t}u(t)\) y su magnitud en \(\omega = 3\,\text{rad/s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(X(j\omega) = \mathbf{\frac{1}{3 + j\omega}}\). En \(\omega=3\): \(\lvert X(j3)\rvert = \frac{1}{\sqrt{18}} = \mathbf{0.2357}\).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Fourier del pulso rectangular](/content/figures/senales/senales-sistemas-m10-fig3-813.svg)

Calcula \(X(j\omega)\) para el pulso \(x(t) = 1\) en \([-1, 1]\) y \(0\) fuera.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[X(j\omega) = \int_{-1}^1 e^{-j\omega t}\,dt = \frac{e^{j\omega} - e^{-j\omega}}{j\omega} = \mathbf{\frac{2\operatorname{sen}\omega}{\omega}}\]

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Teorema de Parseval (energía espectral)](/content/figures/senales/senales-sistemas-m10-fig4-813.svg)

Calcula la energía de \(x(t) = e^{-2t}u(t)\) en el tiempo y confirma que coincide con \(\frac{1}{2\pi}\int_{-\infty}^\infty \frac{d\omega}{4 + \omega^2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** En tiempo: \(E = \int_0^\infty e^{-4t}dt = \mathbf{1/4}\). En frecuencia: \(\frac{1}{2\pi}\left[\frac{1}{2}\arctan(\omega/2)\right]_{-\infty}^\infty = \frac{\pi/2}{2\pi} = \mathbf{1/4}\).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

#### Ejercicio 4 (Nivel 3 · Examen)

![Filtrado ideal en frecuencia](/content/figures/senales/senales-sistemas-m10-fig5-813.svg)

Una señal \(x(t) = 4 + 6\cos(10t) + 2\cos(500t)\) pasa por un filtro pasa-bajas ideal de corte \(\omega_c = 100\,\text{rad/s}\) y ganancia 1. Escribe la salida \(y(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Una señal \(x(t) = 4 + 6\cos(10t) + 2\cos(500t)\) pasa por un filtro pasa-bajas ideal de corte \(\omega_c = 100\,\text{rad/s}\) y ganancia 1. Escribe la salida \(y(t)\).
- **Desarrollo paso a paso:** Solo pasan frecuencias \(\le 100\,\text{rad/s}\): \(\mathbf{y(t) = 4 + 6\cos(10t)}\).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice qué ancho de espectro requiere un pulso temporal cada vez más estrecho.

<details>
<summary>Comprobar predicción</summary>

Cada vez más ancho (dualidad tiempo-frecuencia).

</details>

#### Detecta el error
Un compañero evaluó \(X(s)\) en \(s = j\omega\) para un sistema inestable con polo en \(s = +2\). Explica por qué no existe su Transformada de Fourier.

## Resumen de fórmulas
\(X(j\omega) = \int_{-\infty}^\infty x(t)e^{-j\omega t}dt\); \(Y(j\omega) = H(j\omega)X(j\omega)\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 4.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-ft-delta
pregunta: La transformada de Fourier de \(\delta(t)\) es una constante igual a...
respuesta: 1
unidad: 
tolerancia: 0
pista: El impulso contiene todas las frecuencias por igual.
solucion: \(\mathcal{F}\{\delta(t)\}=1\).
```

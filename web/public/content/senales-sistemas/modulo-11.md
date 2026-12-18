# Módulo 11: Muestreo, señales discretas y Transformada Z

**Vienes de:** [Señales y Sistemas, módulo 10](/curso/senales-sistemas/10).

**Sigues con:** [Módulo 12: Puente a Ogata: modelado de sistemas físicos y diagramas de bloques](/curso/senales-sistemas/12).
**Necesitas:** Transformada de Laplace ([Módulo 5](/curso/senales-sistemas/5)) y serie geométrica ([Cálculo, capítulo 5](/curso/calculo/5)).
**Al terminar podrás:**
- Aplicar el Teorema de muestreo de Nyquist-Shannon (\(f_s > 2 f_{\max}\)) para evitar aliasing.
- Calcular la Transformada Z de secuencias discretas y evaluar la estabilidad en el círculo unitario \(\lvert z\rvert < 1\) (vía \(z = e^{sT}\)).

### Tema 1: Nyquist-Shannon, Transformada Z y plano s → plano z · Integración · 40 min

#### Problema de apertura
Un microcontrolador lee un sensor cada \(T\) segundos. ¿Qué frecuencia mínima de muestreo evita que una señal rápida se disfrace de lenta (aliasing)?

Para reconstruir exactamente una señal limitada en banda a \(f_{\max}\), la frecuencia de muestreo debe superar el doble del máximo (**Nyquist-Shannon**): \(\boxed{\,f_s > 2 f_{\max}\,}\).

La **Transformada Z** es la versión discreta de Laplace evaluando \(z = e^{sT}\):

\[
\boxed{\,X(z) = \sum_{n=0}^{\infty} x[n]\,z^{-n}, \qquad \mathcal{Z}\{a^n u[n]\} = \frac{1}{1 - a z^{-1}} = \frac{z}{z - a} \quad (\lvert z\rvert > \lvert a\rvert)\,}
\]

Como \(z = e^{(\sigma + j\omega)T} = e^{\sigma T} e^{j\omega T}\), el semiplano izquierdo estable \(\sigma < 0\) del plano \(s\) se mapea exactamente al **interior del círculo unitario \(\lvert z\rvert < 1\)**.

![Mapeo del plano s al plano z y círculo unitario](/content/figures/senales/plano-s-a-plano-z.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Nyquist-Shannon, Transformada Z y plano s → plano z)

**Ejemplo.** Una señal con componente máxima de \(50\) Hz debe muestrearse a \(f_s>2(50)=100\) Hz (Nyquist). Y un polo continuo se mapea al plano \(z\) con \(z=e^{sT_s}\):
- Con \(s=-2\) y \(T_s=0{,}1\): \(z=e^{-0{,}2}\approx 0{,}8187\) (dentro del círculo → estable).
- El semiplano izquierdo estable del plano \(s\) se mapea al interior del círculo unitario del plano \(z\).


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Frecuencia mínima de muestreo](/content/figures/senales/senales-sistemas-m11-fig2-187.svg)

Una señal contiene frecuencias hasta \(f_{\max} = 4\,\text{kHz}\). ¿Cuál es su frecuencia mínima de Nyquist?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Teorema de muestreo de Nyquist-Shannon: para evitar aliasing y poder reconstruir una señal limitada en banda a \(f_{\max}\), la frecuencia de muestreo debe satisfacer \(f_s > 2 f_{\max}\).
- **Desarrollo paso a paso:** \(f_s > 2(4\,\text{kHz}) = \mathbf{8\,\text{kHz}}\).
- **Comprobación:** \(8\,\text{kHz} / 2 = 4\,\text{kHz} = f_{\max}\); con cualquier \(f_s \le 8\,\text{kHz}\) las réplicas espectrales se solapan o tocan en \(4\,\text{kHz}\).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Transformada Z de exponencial discreta](/content/figures/senales/senales-sistemas-m11-fig3-187.svg)

Calcula \(X(z)\) de \(x[n] = 3(0.5)^n u[n]\) y su polo.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Par básico de Transformada Z causal: \(\mathcal{Z}\{a^n u[n]\} = \frac{1}{1 - a z^{-1}} = \frac{z}{z - a}\) con ROC \(|z| > |a|\).
- **Desarrollo paso a paso:** \(X(z) = \mathbf{\frac{3z}{z - 0.5}}\), polo en \(\mathbf{z = 0.5}\) (dentro del círculo unitario \(\implies\) estable).
- **Comprobación:** \(|z_p| = 0.5 < 1\), por lo que el círculo unitario \(|z|=1\) pertenece a la ROC \(|z| > 0.5\) y la secuencia \(x[n]\) es absolutamente sumable.

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Ecuación en diferencias a H(z)](/content/figures/senales/senales-sistemas-m11-fig4-187.svg)

Un filtro digital cumple \(y[n] = 0.8 y[n - 1] + 0.2 x[n]\). Halla \(H(z) = Y(z)/X(z)\) y determina si es estable.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Propiedad de desplazamiento en el tiempo de la Transformada Z (reposo inicial): \(\mathcal{Z}\{y[n - 1]\} = z^{-1} Y(z)\); un sistema causal discreto es BIBO estable si todos sus polos cumplen \(|z_k| < 1\).
- **Desarrollo paso a paso:** \(Y(z)(1 - 0.8z^{-1}) = 0.2 X(z) \implies \mathbf{H(z) = \frac{0.2 z}{z - 0.8}}\). Polo en \(0.8 < 1 \implies\) **estable**.
- **Comprobación:** El único polo está en \(z = 0.8\) (\(|z| < 1\)) y la ganancia DC en \(z = 1\) es \(H(1) = 0.2 / 0.2 = 1\) (filtro pasa-bajas exponencial de ganancia unitaria).

</details>

#### Ejercicio 4 (Nivel 3 · Examen)

![Mapeo s → z](/content/figures/senales/senales-sistemas-m11-fig5-187.svg)

Un polo continuo está en \(s = -2\) y se muestrea cada \(T = 0.1\,\text{s}\). ¿Dónde cae el polo discreto \(z = e^{sT}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Un polo continuo está en \(s = -2\) y se muestrea cada \(T = 0.1\,\text{s}\). ¿Dónde cae el polo discreto \(z = e^{sT}\)?
- **Desarrollo paso a paso:** \(z = e^{-2(0.1)} = e^{-0.2} \approx \mathbf{0.8187}\) (dentro del círculo unitario).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice dónde cae en el plano \(z\) un polo continuo estable \(s = -2\) tras muestrear con \(T = 0.1\,\text{s}\).

<details>
<summary>Comprobar predicción</summary>

\(z = e^{-0.2} \approx 0.8187\) (dentro del círculo unitario).

</details>

#### Detecta el error
Un alumno muestreó una senoide de \(6\,\text{kHz}\) a \(8\,\text{kHz}\) creyendo que bastaba. Calcula el aliasing en \(2\,\text{kHz}\) (necesita \(> 12\,\text{kHz}\)).

## Resumen de fórmulas
\(f_s > 2f_{\max}\); \(z = e^{sT}\); estabilidad discreta \(\iff \lvert z_k\rvert < 1\).

## Bibliografía
- Ogata, K. *Sistemas de control en tiempo discreto*, Pearson, Caps. 1–2.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-nyquist
pregunta: Una señal con frecuencia máxima de 4 kHz. ¿Frecuencia mínima de muestreo (Nyquist) en kHz?
respuesta: 8
unidad: kHz
tolerancia: 1%
pista: \(f_s>2f_{max}\).
solucion: \(2\times4=8\ \text{kHz}\).
```

```practica
id: ss-z
pregunta: En la transformada Z, un retardo de una muestra \(x[n-1]\) corresponde a multiplicar por \(z^{-k}\). ¿Cuánto vale \(k\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: Un retardo de una muestra.
solucion: \(z^{-1}\Rightarrow k=1\).
```

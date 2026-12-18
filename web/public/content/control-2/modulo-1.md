# Módulo 1: Muestreo, retención ZOH y función de transferencia discreta G(z)

**Objetivo:** entender el muestreo y el teorema de Nyquist, el retenedor de orden cero (ZOH), el mapeo exacto \(z = e^{sT_s}\) entre el plano \(s\) y el plano \(z\), y obtener la función de transferencia discreta \(G(z)\) de una planta continua.

**Vienes de:** [Módulo 0: Orientación y puerta de entrada](/curso/control-2/0).

**Sigues con:** [Módulo 2: Estabilidad en el plano z y criterio de Jury](/curso/control-2/2).

**Necesitas:** Transformada de Laplace y respuesta de sistemas continuos ([Señales y Sistemas](/curso/senales-sistemas/0)), y la exponencial compleja ([Matemáticas Base](/curso/matematicas-base/6)).

**Al terminar podrás:**
- Explicar por qué se muestrea y cómo elegir \(T_s\) con el criterio de Nyquist.
- Escribir la función del retenedor de orden cero y su efecto en la fase.
- Mapear polos del plano \(s\) al plano \(z\) con \(z = e^{sT_s}\).
- Obtener \(G(z)\) de una planta con ZOH por el método de la Transformada Z.

## Aprende construyendo

### Tema 1: Muestreo y el teorema de Nyquist · Fundamentos · 40 min

![Esquema de Control Digital y Moderno](/content/figures/fundamentos/gap-control2.svg)

#### Marco teórico

Un controlador digital no ve la señal continua \(y(t)\): la mide cada \(T_s\) segundos (el **periodo de muestreo**) y obtiene una secuencia \(y[k] = y(kT_s)\). La **frecuencia de muestreo** es \(\omega_s = 2\pi/T_s\).

**Teorema de muestreo (Nyquist-Shannon):** para no perder información, hay que muestrear a más del doble de la frecuencia más alta presente en la señal:

\[
\omega_s > 2\,\omega_{\max}.
\]

Si se muestrea demasiado lento, aparece **aliasing**: frecuencias altas se disfrazan de bajas y el control se vuelve inestable. En la práctica de control se suele muestrear entre 10 y 30 veces el ancho de banda deseado del lazo cerrado.

#### Práctica guiada

Con \(T_s = 0{,}1\,\text{s}\), ¿cuál es la frecuencia de muestreo y la frecuencia de Nyquist (la máxima representable)?

<details>
<summary>Comprobar</summary>

\(\omega_s = 2\pi/0{,}1 \approx 62{,}83\,\text{rad/s}\); la de Nyquist es la mitad, \(\omega_s/2 = \pi/0{,}1 \approx 31{,}42\,\text{rad/s}\).

</details>

### Tema 2: El retenedor de orden cero (ZOH) · Fundamentos · 40 min

#### Marco teórico

El conversor digital-analógico (DAC) no entrega impulsos: mantiene **constante** cada muestra durante todo el periodo \(T_s\). Ese comportamiento es el **retenedor de orden cero** (ZOH), cuya función de transferencia es

\[
\boxed{G_{\text{ZOH}}(s) = \frac{1 - e^{-T_s s}}{s}}
\]

El ZOH introduce un **retardo promedio de \(T_s/2\)**, que resta margen de fase al lazo: muestrear más lento (mayor \(T_s\)) desestabiliza. Por eso el ZOH no es un detalle: forma parte de la planta que el controlador ve.

#### Detecta el error

Un estudiante aplica la Transformada Z directamente a \(G_p(s)\) e ignora el ZOH. El método correcto es: dividir \(G_p(s)\) entre \(s\), antitransformar, aplicar la Transformada Z y multiplicar por \((1 - z^{-1})\).

### Tema 3: El mapeo \(z = e^{sT_s}\) y la estabilidad · Fundamentos · 45 min

#### Marco teórico

Cada polo continuo \(s\) se traslada al plano \(z\) mediante

\[
\boxed{z = e^{sT_s}}
\]

Consecuencias de este mapeo:
- El **semiplano izquierdo** de \(s\) (\(\operatorname{Re}(s) < 0\), estable) se mapea al **interior del círculo unitario** \(|z| < 1\).
- El **eje imaginario** (\(\operatorname{Re}(s) = 0\)) se mapea a la **circunferencia unitaria** \(|z| = 1\) (estabilidad marginal).
- El **semiplano derecho** se mapea **fuera** del círculo (\(|z| > 1\), inestable).

Por eso, en discreto, la condición de estabilidad es **todos los polos dentro del círculo unitario**.

#### Práctica guiada

¿A qué punto del plano \(z\) se mapea un polo continuo en \(s = -2\) con \(T_s = 0{,}1\,\text{s}\)?

<details>
<summary>Comprobar</summary>

\(z = e^{-2(0{,}1)} = e^{-0{,}2} \approx 0{,}8187\). Es real y \(|z| < 1\): estable y sin oscilación.

</details>

### Tema 4: Obtener \(G(z)\) paso a paso · Aplicación · 50 min

#### Procedimiento

\[
G(z) = (1 - z^{-1})\,\mathcal{Z}\!\left\{\mathcal{L}^{-1}\!\left\{\frac{G_p(s)}{s}\right\}\right\}
\]

```pasos
titulo: Planta integradora \(G_p(s) = 1/s\) con ZOH
paso: **Dividir entre \(s\).** \(\dfrac{G_p(s)}{s} = \dfrac{1}{s^{2}}\).
paso: **Antitransformar.** \(\mathcal{L}^{-1}\{1/s^{2}\} = t\).
paso: **Transformada Z de \(t\).** \(\mathcal{Z}\{t\} = \dfrac{T_s\,z}{(z-1)^{2}}\).
paso: **Multiplicar por \((1 - z^{-1}) = \dfrac{z-1}{z}\).** \(G(z) = \dfrac{z-1}{z}\cdot\dfrac{T_s z}{(z-1)^{2}} = \dfrac{T_s}{z-1}\).
paso: **Resultado.** \(G(z) = \dfrac{T_s}{z-1}\): un integrador discreto, con su polo justo en \(z = 1\) (borde de estabilidad, como el integrador continuo en \(s=0\)).
```

```pasos
titulo: Planta de primer orden \(G_p(s) = 1/(s+1)\) con ZOH, \(T_s = 0{,}1\)
paso: **Dividir entre \(s\).** \(\dfrac{1}{s(s+1)}\), y en fracciones parciales \(= \dfrac{1}{s} - \dfrac{1}{s+1}\).
paso: **Antitransformar.** \(\mathcal{L}^{-1} = 1 - e^{-t}\).
paso: **Transformada Z.** \(\dfrac{z}{z-1} - \dfrac{z}{z - e^{-T_s}}\).
paso: **Multiplicar por \((1 - z^{-1})\) y simplificar.** \(G(z) = \dfrac{1 - e^{-T_s}}{z - e^{-T_s}}\).
paso: **Sustituir \(T_s = 0{,}1\).** \(e^{-0{,}1} \approx 0{,}9048\), así \(G(z) = \dfrac{0{,}0952}{z - 0{,}9048}\). El polo \(z = 0{,}9048\) está dentro del círculo: estable. ✓
```

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Mapea los polos continuos \(s = -5\) y \(s = 0\) al plano \(z\) con \(T_s = 0{,}1\,\text{s}\) y di si cada uno es estable.

<details>
<summary>Ver solución</summary>

- \(s = -5\): \(z = e^{-0{,}5} \approx 0{,}6065\), dentro del círculo → estable.
- \(s = 0\): \(z = e^{0} = 1\), sobre el círculo → marginalmente estable (integrador).

</details>

#### Ejercicio 2 (Nivel 3 · Aplicación)
Obtén \(G(z)\) con ZOH para \(G_p(s) = 1/(s+2)\) con \(T_s = 0{,}1\,\text{s}\).

<details>
<summary>Ver solución</summary>

- **Regla:** \(G(z) = \dfrac{1 - e^{-aT_s}}{z - e^{-aT_s}}\) con \(a = 2\).
- **Cálculo:** \(e^{-2(0{,}1)} = e^{-0{,}2} \approx 0{,}8187\); \(1 - 0{,}8187 = 0{,}1813\).
- **Resultado:** \(G(z) = \dfrac{0{,}1813}{z - 0{,}8187}\). Polo dentro del círculo → estable. \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-nyquist
pregunta: Una señal con frecuencia máxima de 10 Hz. ¿Frecuencia mínima de muestreo (Nyquist) en Hz?
respuesta: 20
unidad: Hz
tolerancia: 1%
pista: \(f_s>2f_{max}\).
solucion: \(2\times10=20\ \text{Hz}\).
```

```practica
id: c2-ts
pregunta: Si el periodo de muestreo es \(T_s=0{,}1\ \text{s}\), ¿cuál es la frecuencia de muestreo \(f_s\) en Hz?
respuesta: 10
unidad: Hz
tolerancia: 1%
pista: \(f_s=1/T_s\).
solucion: \(1/0{,}1=10\ \text{Hz}\).
```

# Módulo 5: Transformada de Laplace: definición y pares básicos

**Vienes de:** [Señales y Sistemas, módulo 4](/curso/senales-sistemas/4).

**Sigues con:** [Módulo 6: Propiedades de la transformada de Laplace](/curso/senales-sistemas/6).
**Necesitas:** Integrales impropias ([Cálculo, capítulo 5](/curso/calculo/5)) e integral cíclica ([Cálculo, capítulo 4](/curso/calculo/4)).
**Al terminar podrás:**
- Definir la transformada unilateral de Laplace \(\mathcal{L}\{f(t)\}\) y su región de convergencia (ROC).
- **Deducir desde la integral** todos los pares básicos: \(\delta(t)\), \(u(t)\), \(e^{-at}\), \(t\), \(\operatorname{sen}(\omega t)\) y \(\cos(\omega t)\).

### Tema 1: Definición F(s) = ∫₀^∞ f(t)e^{-st} dt y pares deducidos · Aplicación · 45 min

#### Problema de apertura
¿Por qué la Transformada de Laplace convierte ecuaciones diferenciales en simple álgebra polinómica?

La **Transformada unilateral de Laplace** convierte funciones del tiempo \(f(t)\) (\(t \ge 0\)) en funciones de la variable compleja \(s = \sigma + j\omega\):

\[
\boxed{\,F(s) = \mathcal{L}\{f(t)\} = \int_{0^-}^{\infty} f(t)\,e^{-st}\,dt\,}
\]

Usando las integrales impropias que demostramos en [Cálculo, capítulo 5](/curso/calculo/5) (con \(s = \sigma + j\omega\) y exponencial real decreciente):
1. **Impulso \(\delta(t)\):** por muestreo en \(t=0\), \(\int_{0^-}^\infty \delta(t)e^{-st}\,dt = e^0 = \mathbf{1}\).
2. **Escalón \(u(t)\):** \(\int_0^\infty 1\cdot e^{-st}\,dt = \mathbf{\dfrac{1}{s}}\) (\(\operatorname{Re}(s) > 0\)).
3. **Exponencial \(e^{-at}u(t)\):** \(\int_0^\infty e^{-(s+a)t}\,dt = \mathbf{\dfrac{1}{s+a}}\) (\(\operatorname{Re}(s) > -a\)).
4. **Rampa \(t\,u(t)\):** demostrada por partes en [Cálculo, capítulo 5](/curso/calculo/5): \(\mathbf{\dfrac{1}{s^2}}\) (\(\operatorname{Re}(s) > 0\)).
5. **\(\cos(\omega t)\) y \(\operatorname{sen}(\omega t)\):** por Euler, \(\cos(\omega t) = \frac{e^{j\omega t}+e^{-j\omega t}}{2}\):

\[
\begin{aligned}
\mathcal{L}\{\cos(\omega t)\} &= \frac{1}{2}\left(\frac{1}{s - j\omega} + \frac{1}{s + j\omega}\right) = \boxed{\,\frac{s}{s^2 + \omega^2}\,} \\
\mathcal{L}\{\operatorname{sen}(\omega t)\} &= \frac{1}{2j}\left(\frac{1}{s - j\omega} - \frac{1}{s + j\omega}\right) = \boxed{\,\frac{\omega}{s^2 + \omega^2}\,}
\end{aligned}
\]

![Polos en el plano s](/content/figures/senales/s07-plano-s.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Definición F(s) = ∫₀^∞ f(t)e^{-st} dt y pares deducidos)

**Ejemplo.** Deduce \(\mathcal{L}\{e^{-at}u(t)\}\) desde la definición:
- \(F(s)=\int_0^\infty e^{-at}e^{-st}\,dt = \int_0^\infty e^{-(s+a)t}\,dt = \left[\dfrac{-e^{-(s+a)t}}{s+a}\right]_0^\infty\).
- Para \(\operatorname{Re}(s)>-a\): \(F(s)=\mathbf{\dfrac{1}{s+a}}\).
- Igual se obtiene \(\mathcal{L}\{t\}=1/s^2\) y \(\mathcal{L}\{\cos\omega t\}=s/(s^2+\omega^2)\).


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

> **Guía de lectura en Laplace bilateral/unilateral:** (1) Factoriza el denominador para ubicar todos los polos; (2) Si existen polos repetidos \((s-p)^k\), incluye **todas** las potencias desde \(1\) hasta \(k\); (3) Verifica la Región de Convergencia (ROC): un sistema causal y estable exige que todos los polos estén estrictamente en \(\operatorname{Re}\{s\} < 0\).

#### Ejercicio 1 (Nivel 1 · Básico)

![Linealidad de Laplace](/content/figures/senales/senales-sistemas-m5-fig2-704.svg)

Calcula \(\mathcal{L}\{3 + 5e^{-4t} - 2\cos(3t)\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\mathbf{\frac{3}{s} + \frac{5}{s + 4} - \frac{2s}{s^2 + 9}}\]

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Transformada de seno y rampa](/content/figures/senales/senales-sistemas-m5-fig3-704.svg)

Calcula \(\mathcal{L}\{4t + 6\operatorname{sen}(5t)\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\mathbf{\frac{4}{s^2} + \frac{30}{s^2 + 25}}\]

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Deducción directa desde la integral](/content/figures/senales/senales-sistemas-m5-fig4-704.svg)

Calcula directamente con la integral impropia \(\mathcal{L}\{e^{2t}\}\) y especifica su ROC.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\int_0^\infty e^{-(s-2)t}dt = \mathbf{\frac{1}{s - 2}}\) válida para \(\mathbf{\operatorname{Re}(s) > 2}\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Transformada de pulso rectangular](/content/figures/senales/senales-sistemas-m5-fig5-704.svg)

Calcula \(\mathcal{L}\{u(t) - u(t - 2)\}\) integrando de \(0\) a \(2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\int_0^2 e^{-st}\,dt = \left[-\frac{1}{s}e^{-st}\right]_0^2 = \mathbf{\frac{1 - e^{-2s}}{s}}\]

</details>

#### Ejercicio 5 (Nivel 3 · Examen)

![Seno hiperbólico por definición](/content/figures/senales/senales-sistemas-m5-fig6-704.svg)

Deduce \(\mathcal{L}\{\operatorname{senh}(at)\}\) usando \(\operatorname{senh}(at) = \frac{e^{at} - e^{-at}}{2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Deduce \(\mathcal{L}\{\operatorname{senh}(at)\}\) usando \(\operatorname{senh}(at) = \frac{e^{at} - e^{-at}}{2}\).
- **Desarrollo paso a paso:** \[\frac{1}{2}\left(\frac{1}{s - a} - \frac{1}{s + a}\right) = \mathbf{\frac{a}{s^2 - a^2}} \quad (\operatorname{Re}(s) > \lvert a\rvert)\]

</details>

#### Práctica guiada (predice antes de desplegar)
Predice la región de convergencia de \(\mathcal{L}\{e^{2t}u(t)\}\).

<details>
<summary>Comprobar predicción</summary>

\(\operatorname{Re}(s) > 2\).

</details>

#### Detecta el error
Un alumno escribió \(\mathcal{L}\{\cos\omega t\} = \frac{\omega}{s^2+\omega^2}\) confundiendo seno y coseno. Corrige el numerador.

## Resumen de fórmulas
\(1 \leftrightarrow \frac{1}{s}\), \(e^{-at} \leftrightarrow \frac{1}{s+a}\), \(t \leftrightarrow \frac{1}{s^2}\), \(\cos\omega t \leftrightarrow \frac{s}{s^2+\omega^2}\), \(\operatorname{sen}\omega t \leftrightarrow \frac{\omega}{s^2+\omega^2}\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.2.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-laplace-exp
pregunta: \(\mathcal{L}\{e^{-2t}\}=\dfrac{1}{s+2}\). ¿En qué valor de \(s\) está el polo?
respuesta: -2
unidad: 
tolerancia: 0
pista: El polo anula el denominador \(s+2=0\).
solucion: \(s=-2\).
```

```practica
id: ss-laplace-u
pregunta: \(\mathcal{L}\{u(t)\}=1/s\). ¿Dónde está el polo?
respuesta: 0
unidad: 
tolerancia: 0
pista: \(s=0\) anula el denominador.
solucion: Polo en \(s=0\).
```

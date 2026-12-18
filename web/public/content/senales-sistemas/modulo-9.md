# Módulo 9: Series de Fourier

**Vienes de:** [Señales y Sistemas, módulo 8](/curso/senales-sistemas/8).

**Sigues con:** [Módulo 10: Transformada de Fourier](/curso/senales-sistemas/10).
**Necesitas:** Integrales trigonométricas ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Deducir los coeficientes \(a_0, a_n, b_n\) de la Serie de Fourier mediante ortogonalidad.
- Interpretar espectros discretos de amplitud y el fenómeno de Gibbs.

### Tema 1: Ortogonalidad y deducción de los coeficientes de Fourier · Integración · 40 min

**Fundamento teórico:** Las funciones armónicas \(e^{jk\omega_0 t}\) son **mutuamente ortogonales** sobre un periodo completo \(T_0\): el producto interno entre dos armónicos distintos vale exactamente cero. Gracias a esta ortogonalidad, al multiplicar \(x(t)\) por \(e^{-jn\omega_0 t}\) e integrar en un periodo desaparecen todos los términos salvo el \(n\)-ésimo coeficiente \(c_n\).

#### Problema de apertura
¿Cómo descompones una onda cuadrada periódica en suma de senoides puras para saber cómo responde un filtro ante ella?

Toda señal periódica \(x(t)\) de periodo \(T\) (\(\omega_0 = 2\pi/T\)) se expresa como suma de armónicos:

\[
x(t) = a_0 + \sum_{n=1}^{\infty} \bigl(a_n\cos(n\omega_0 t) + b_n\operatorname{sen}(n\omega_0 t)\bigr)
\]

¿Cómo se despeja un coeficiente particular \(a_m\)? Multiplicando ambos lados por \(\cos(m\omega_0 t)\) e integrando sobre un periodo completo \(T\): todas las integrales cruzadas de frecuencias distintas dan **cero** (ortogonalidad), y solo sobrevive \(\int_0^T \cos^2(m\omega_0 t)\,dt = \frac{T}{2}\). Así nacen las fórmulas:

\[
\boxed{\,a_0 = \frac{1}{T}\int_0^T x(t)\,dt, \qquad a_n = \frac{2}{T}\int_0^T x(t)\cos(n\omega_0 t)\,dt, \qquad b_n = \frac{2}{T}\int_0^T x(t)\operatorname{sen}(n\omega_0 t)\,dt\,}
\]

![Aproximación de onda cuadrada por Serie de Fourier](/content/figures/senales/s09-fourier-cuadrada.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Ortogonalidad y deducción de los coeficientes de Fourier)

**Ejemplo.** Serie de Fourier de una onda cuadrada impar de amplitud 1 y periodo \(2\pi\):
- Por ser impar, solo hay senos; usando la ortogonalidad, \(b_n=\dfrac{2}{\pi}\int_0^\pi \sin(nt)\,dt=\dfrac{2(1-(-1)^n)}{\pi n}\).
- Para \(n\) impar da \(b_n=\dfrac{4}{\pi n}\); para \(n\) par, \(0\).
- Así \(x(t)=\dfrac{4}{\pi}\left(\sin t+\tfrac{1}{3}\sin 3t+\tfrac{1}{5}\sin 5t+\dots\right)\).


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Componente DC (a₀)](/content/figures/senales/senales-sistemas-m9-fig2-742.svg)

Calcula \(a_0\) para un tren de pulsos de periodo \(T = 4\,\text{ms}\) que vale \(12\,\text{V}\) durante \(1\,\text{ms}\) y \(0\,\text{V}\) el resto.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(a_0 = \frac{1}{4}\int_0^1 12\,dt = \mathbf{3\,\text{V}}\) (el promedio temporal).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Simetría par e impar](/content/figures/senales/senales-sistemas-m9-fig3-742.svg)

La onda cuadrada impar de la figura vale \(+1\) en \((0, \pi)\) y \(-1\) en \((-\pi, 0)\). ¿Qué coeficientes valen cero sin integrar?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Al ser **impar**, \(a_0 = 0\) y todos los \(\mathbf{a_n = 0}\) (solo hay senos \(b_n\)).

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Coeficientes b_n de la onda cuadrada](/content/figures/senales/senales-sistemas-m9-fig4-742.svg)

Calcula \(b_n = \frac{2}{\pi}\int_0^\pi (1)\operatorname{sen}(nt)\,dt\) para la onda cuadrada impar.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[b_n = \frac{2}{n\pi}(1 - \cos n\pi) = \begin{cases} \mathbf{\frac{4}{n\pi}} & n\text{ impar} \\ \mathbf{0} & n\text{ par} \end{cases}\]

</details>

#### Ejercicio 4 (Nivel 3 · Examen)

![Respuesta de un filtro RC a señal periódica](/content/figures/senales/senales-sistemas-m9-fig5-742.svg)

La onda cuadrada anterior (\(\omega_0 = 100\,\text{rad/s}\)) entra a un filtro pasa-bajas RC con \(H(j\omega) = \frac{1}{1 + j\omega/100}\). Halla la amplitud de salida del primer armónico (\(n=1\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Superposición en sistemas LTI: en estado estacionario sinusoidal, cada armónico de frecuencia \(n\omega_0\) de la Serie de Fourier es escalado en amplitud por la magnitud de la respuesta en frecuencia \(|H(jn\omega_0)|\).
- **Mapa de la pregunta — TE DAN:** La onda cuadrada anterior (\(\omega_0 = 100\,\text{rad/s}\)) entra a un filtro pasa-bajas RC con \(H(j\omega) = \frac{1}{1 + j\omega/100}\). Halla la amplitud de salida del primer armónico (\(n=1\)).
- **Desarrollo paso a paso:** Entrada en \(n=1\): \(b_1 = 4/\pi \approx 1.273\). Ganancia en \(\omega_0 = 100\): \(\lvert H(j100)\rvert = 1/\sqrt{2}\). Salida: \(\mathbf{\frac{4}{\pi\sqrt{2}} \approx 0.900}\).
- **Comprobación:** \(\omega_0 = 100\,\text{rad/s}\) coincide con la frecuencia de corte (\(-3\,\text{dB}\)) del filtro, donde la ganancia es exactamente \(1/\sqrt{2} \approx 0.7071\), por lo que \(1.273 \times 0.7071 \approx 0.900\).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice si una onda cuadrada impar tiene términos coseno \(a_n\).

<details>
<summary>Comprobar predicción</summary>

No: todos los \(a_n = 0\) por simetría impar.

</details>

#### Detecta el error
Un alumno escribió \(a_0 = 0\) para un tren de pulsos que vale \(+5\,\text{V}\) medio periodo y \(0\,\text{V}\) el otro medio. Corrige (el promedio es \(2.5\,\text{V}\)).

## Resumen de fórmulas
\(a_0 = \frac{1}{T}\int_0^T x(t)dt\), \(a_n = \frac{2}{T}\int_0^T x(t)\cos(n\omega_0 t)dt\), \(b_n = \frac{2}{T}\int_0^T x(t)\operatorname{sen}(n\omega_0 t)dt\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 3.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-cuadrada
pregunta: La amplitud del armónico fundamental de una onda cuadrada de amplitud 1 es \(4/\pi\). ¿Cuánto en decimal?
respuesta: 1.273
unidad: 
tolerancia: 1%
pista: \(4/\pi\).
solucion: \(\approx1{,}273\).
```

```practica
id: ss-dc
pregunta: Una onda cuadrada simétrica (igual tiempo arriba que abajo, de \(-1\) a \(+1\)) tiene componente DC (promedio) igual a...
respuesta: 0
unidad: 
tolerancia: 0
pista: El promedio sobre un periodo.
solucion: Sube y baja lo mismo: DC \(=0\).
```

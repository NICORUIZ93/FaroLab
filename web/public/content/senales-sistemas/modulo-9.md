# Módulo 9: Series de Fourier

**Vienes de:** [Señales y Sistemas, módulo 8](/curso/senales-sistemas/8).

**Sigues con:** [Módulo 10: Transformada de Fourier](/curso/senales-sistemas/10).
**Necesitas:** Integrales trigonométricas ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Deducir los coeficientes \(a_0, a_n, b_n\) de la Serie de Fourier mediante ortogonalidad.
- Interpretar espectros discretos de amplitud y el fenómeno de Gibbs.

### Antes de empezar: el problema en palabras y los símbolos

Una nota de guitarra y la misma nota en un piano tienen la misma altura, pero suenan distinto. La diferencia son los **armónicos**: ondas más rápidas mezcladas en distinta proporción. Fourier descubrió que cualquier señal que se repite se puede armar sumando senos y cosenos, y dio la receta para saber cuánto poner de cada uno.

| Símbolo | Qué es |
|---|---|
| \(T\) | Periodo: cada cuánto se repite |
| \(\omega_0 = \frac{2\pi}{T}\) | Frecuencia fundamental |
| \(n\) | Número de armónico: 1, 2, 3… veces la fundamental |
| \(a_0\) | Promedio de la señal |
| \(a_n, b_n\) | Cuánto hay de coseno y de seno en el armónico \(n\) |

### Tema 1: Ortogonalidad y deducción de los coeficientes de Fourier · Integración · 40 min

#### Explicación

**Fundamento teórico:** Las funciones armónicas \(e^{jk\omega_0 t}\) son **mutuamente ortogonales** sobre un periodo completo \(T_0\): el producto interno entre dos armónicos distintos vale exactamente cero. Gracias a esta ortogonalidad, al multiplicar \(x(t)\) por \(e^{-jn\omega_0 t}\) e integrar en un periodo desaparecen todos los términos salvo el \(n\)-ésimo coeficiente \(c_n\).

**Problema de apertura**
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

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Ortogonalidad y deducción de los coeficientes de Fourier)**

**Ejemplo.** Serie de Fourier de una onda cuadrada impar de amplitud 1 y periodo \(2\pi\):
- Por ser impar, solo hay senos; usando la ortogonalidad, \(b_n=\dfrac{2}{\pi}\int_0^\pi \sin(nt)\,dt=\dfrac{2(1-(-1)^n)}{\pi n}\).
- Para \(n\) impar da \(b_n=\dfrac{4}{\pi n}\); para \(n\) par, \(0\).
- Así \(x(t)=\dfrac{4}{\pi}\left(\sin t+\tfrac{1}{3}\sin 3t+\tfrac{1}{5}\sin 5t+\dots\right)\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ortogonalidad y deducción de los coeficientes de Fourier»:** revisa signos, unidades y cada paso algebraico.

## Taller 9: Armar una onda cuadrada y pasarla por un filtro

> **Qué vas a resolver:** los coeficientes de una señal que vale 5 V medio periodo y 0 V el otro medio (la salida de un microcontrolador). Luego calculas cuánto rizado queda después de un filtro RC.

### Paso 1. El promedio

Está en 5 V la mitad del tiempo: \(a_0 = 2{,}5\) V.

### Paso 2. Los senos

Con \(T = 2\pi\) para que las cuentas sean cortas (\(\omega_0=1\)), la señal vale 5 entre 0 y \(\pi\):

\[
b_n = \frac{2}{2\pi}\int_0^\pi 5\operatorname{sen}(nt)\,dt = \frac5\pi\left[-\frac{\cos nt}{n}\right]_0^\pi = \frac{5}{n\pi}\,(1-\cos n\pi)
\]

\(\cos n\pi\) vale \(-1\) si \(n\) es impar y \(+1\) si es par. Entonces \(b_n = \frac{10}{n\pi}\) en los impares y 0 en los pares: \(b_1 = 3{,}183\), \(b_3 = 1{,}061\), \(b_5 = 0{,}637\).

Los cosenos dan 0: si le quitas el promedio, la señal es impar.

### Paso 3. El filtro atenúa cada armónico por separado

Un PWM de 1 kHz pasa por un RC con corte en 10 Hz. A la frecuencia \(n\cdot1000\) Hz la ganancia es \(\frac{1}{\sqrt{1+(n\cdot1000/10)^2}} \approx \frac{1}{100n}\).

- Continua: pasa completa, 2,5 V.
- Primer armónico: \(3{,}183/100 = 0{,}032\) V.
- Tercero: \(1{,}061/300 = 0{,}0035\) V, casi nada.

Queda 2,5 V con un temblor de unas centésimas: así un pin que solo sabe dar 0 o 5 V fabrica una tensión intermedia.

### Paso 4. Compruébalo

`taller9.py`

```python
import numpy as np
import matplotlib.pyplot as plt

t = np.linspace(0, 2, 4000, endpoint=False)          # dos periodos, en milisegundos
cuadrada = np.where((t % 1) < 0.5, 5.0, 0.0)
def suma(N, filtro=False):
    y = np.full_like(t, 2.5)
    for n in range(1, N + 1, 2):
        g = 1 / (1 + 1j * n * 1000 / 10) if filtro else 1
        y += 10 / (n * np.pi) * abs(g) * np.sin(2 * np.pi * n * t + np.angle(g))
    return y

un_periodo = t < 1
for n in (1, 2, 3, 5):
    b = 2 * np.mean(cuadrada[un_periodo] * np.sin(2 * np.pi * n * t[un_periodo]))
    print(f"b{n} = {b:.3f}")
f = suma(199, filtro=True)
print(f"después del filtro: media = {f.mean():.3f} V, temblor de pico a pico = {f.max() - f.min():.4f} V")

plt.plot(t, cuadrada, color="gray", lw=1, label="cuadrada")
plt.plot(t, suma(1), label="1 armónico")
plt.plot(t, suma(9), label="hasta el 9")
plt.xlabel("tiempo (ms)")
plt.ylabel("tensión (V)")
plt.legend(loc="upper right")
plt.savefig("m9-fourier.png")
```

```bash
python3 taller9.py
```

```salida
b1 = 3.183
b2 = 0.000
b3 = 1.061
b5 = 0.637
después del filtro: media = 2.500 V, temblor de pico a pico = 0.0784 V
```

![Con un armónico se ve una onda suave; con los impares hasta el 9 ya parece cuadrada](./figures/m9-fourier.png)

Los picos junto a cada salto no desaparecen por más armónicos que sumes; solo se vuelven más angostos. Se llama efecto Gibbs.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(a_0 = 5\) | Dividiste entre \(T/2\) | El promedio de \(a_0\) usa \(\frac1T\), no \(\frac2T\). |
| \(b_2 \ne 0\) | \(\cos 2\pi\) mal evaluado | \(\cos 2\pi = 1\), entonces \(1-1=0\). |
| \(b_1 = 6{,}366\) | Integraste −5 en la otra mitad | Esta señal baja a 0, no a −5. |

### Tema 2: Ejercicios propuestos · Integración · 60 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Básico)**

![Componente DC (a₀)](/content/figures/senales/senales-sistemas-m9-fig2-742.svg)

Calcula \(a_0\) para un tren de pulsos de periodo \(T = 4\,\text{ms}\) que vale \(12\,\text{V}\) durante \(1\,\text{ms}\) y \(0\,\text{V}\) el resto.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(a_0 = \frac{1}{4}\int_0^1 12\,dt = \mathbf{3\,\text{V}}\) (el promedio temporal).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Simetría par e impar](/content/figures/senales/senales-sistemas-m9-fig3-742.svg)

La onda cuadrada impar de la figura vale \(+1\) en \((0, \pi)\) y \(-1\) en \((-\pi, 0)\). ¿Qué coeficientes valen cero sin integrar?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Al ser **impar**, \(a_0 = 0\) y todos los \(\mathbf{a_n = 0}\) (solo hay senos \(b_n\)).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Coeficientes b_n de la onda cuadrada](/content/figures/senales/senales-sistemas-m9-fig4-742.svg)

Calcula \(b_n = \frac{2}{\pi}\int_0^\pi (1)\operatorname{sen}(nt)\,dt\) para la onda cuadrada impar.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[b_n = \frac{2}{n\pi}(1 - \cos n\pi) = \begin{cases} \mathbf{\frac{4}{n\pi}} & n\text{ impar} \\ \mathbf{0} & n\text{ par} \end{cases}\]

</details>

**Ejercicio 4 (Nivel 3 · Examen)**

![Respuesta de un filtro RC a señal periódica](/content/figures/senales/senales-sistemas-m9-fig5-742.svg)

La onda cuadrada anterior (\(\omega_0 = 100\,\text{rad/s}\)) entra a un filtro pasa-bajas RC con \(H(j\omega) = \frac{1}{1 + j\omega/100}\). Halla la amplitud de salida del primer armónico (\(n=1\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Superposición en sistemas LTI: en estado estacionario sinusoidal, cada armónico de frecuencia \(n\omega_0\) de la Serie de Fourier es escalado en amplitud por la magnitud de la respuesta en frecuencia \(|H(jn\omega_0)|\).
- **Desarrollo paso a paso:** Entrada en \(n=1\): \(b_1 = 4/\pi \approx 1.273\). Ganancia en \(\omega_0 = 100\): \(\lvert H(j100)\rvert = 1/\sqrt{2}\). Salida: \(\mathbf{\frac{4}{\pi\sqrt{2}} \approx 0.900}\).
- **Comprobación:** \(\omega_0 = 100\,\text{rad/s}\) coincide con la frecuencia de corte (\(-3\,\text{dB}\)) del filtro, donde la ganancia es exactamente \(1/\sqrt{2} \approx 0.7071\), por lo que \(1.273 \times 0.7071 \approx 0.900\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice si una onda cuadrada impar tiene términos coseno \(a_n\).

<details>
<summary>Comprobar predicción</summary>

No: todos los \(a_n = 0\) por simetría impar.

</details>

**Detecta el error**

Un alumno escribió que el término constante de Fourier es cero para un tren de pulsos que vale 5 V medio periodo y 0 V el otro medio. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

El término constante es el promedio: \(\frac{5\cdot\frac T2+0}{T} = 2{,}5\) V. Solo es cero si la onda pasa tanto por encima como por debajo del eje, por ejemplo entre \(-2{,}5\) y \(+2{,}5\) V.

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas
\(a_0 = \frac{1}{T}\int_0^T x(t)dt\), \(a_n = \frac{2}{T}\int_0^T x(t)\cos(n\omega_0 t)dt\), \(b_n = \frac{2}{T}\int_0^T x(t)\operatorname{sen}(n\omega_0 t)dt\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 3.

## Autoevaluación del capítulo

```practica
id: ss-cuadrada
pregunta: La amplitud del armónico fundamental de una onda cuadrada de amplitud 1 es \(4/\pi\). ¿Cuánto en decimal?
respuesta: 1.273
unidad: 
tolerancia: 1%
pista: \(4/\pi\).
solucion: \(\approx1{,}273\).
paso: \(\approx1{,}273\).
paso: Resultado comprobado: 1.273.
```

```practica
id: ss-dc
pregunta: Una onda cuadrada simétrica (igual tiempo arriba que abajo, de \(-1\) a \(+1\)) tiene componente DC (promedio) igual a...
respuesta: 0
unidad: 
tolerancia: 0
pista: El promedio sobre un periodo.
solucion: Sube y baja lo mismo: DC \(=0\).
paso: Sube y baja lo mismo: DC \(=0\).
paso: Resultado comprobado: 0.
```

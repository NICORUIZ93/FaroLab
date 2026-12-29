# Módulo 7: Transformada inversa de Laplace

**Vienes de:** [Señales y Sistemas, módulo 6](/curso/senales-sistemas/6).

**Sigues con:** [Módulo 8: Laplace aplicada: ecuaciones diferenciales y circuitos en el dominio s](/curso/senales-sistemas/8).
**Necesitas:** Fracciones parciales ([Cálculo, capítulo 4](/curso/calculo/4)).
**Al terminar podrás:**
- Invertir funciones racionales \(F(s)\) con polos reales distintos, repetidos y complejos conjugados.
- Usar el método de cubrimiento y completar el cuadrado con precisión.

#### Cómo invertir polos complejos sin memorizar tablas gigantes
Cuando queda un factor cuadrático irreducible \(s^2 + bs + c\) en el denominador:
1. **Completa el cuadrado:** \((s + \alpha)^2 + \omega_d^2\), donde \(\alpha = b/2\) y \(\omega_d = \sqrt{c - \alpha^2}\).
2. **Reescribe el numerador en función de \((s + \alpha)\):** si tienes \(Ms + N\), escribe \(M(s + \alpha) + (N - M\alpha)\).
3. **Separa en dos fracciones:**
   - \(M\dfrac{s + \alpha}{(s + \alpha)^2 + \omega_d^2} \longleftrightarrow M e^{-\alpha t}\cos(\omega_d t)\,u(t)\)
   - \(\dfrac{N - M\alpha}{\omega_d}\cdot\dfrac{\omega_d}{(s + \alpha)^2 + \omega_d^2} \longleftrightarrow \dfrac{N - M\alpha}{\omega_d} e^{-\alpha t}\operatorname{sen}(\omega_d t)\,u(t)\)

### Antes de empezar: el problema en palabras y los símbolos

Ya sabes ir al mundo de \(s\). Ahora falta **volver**. La tabla solo tiene piezas sencillas, así que el trabajo es desarmar una fracción grande en piezas de la tabla. Mira los polos y sabrás la forma de la respuesta antes de hacer una sola cuenta.

| Si el polo es… | La respuesta tiene… |
|---|---|
| Real, \(s=-a\) | \(e^{-at}\) |
| Real y repetido | \(e^{-at}\) y también \(t\,e^{-at}\) |
| Complejo, \(s = -\alpha\pm j\omega_d\) | \(e^{-\alpha t}\) por seno y coseno: oscila y se apaga |
| Cero, \(s=0\) | Una constante |

### Tema 1: Fracciones parciales para Laplace inversa · Aplicación · 45 min

#### Explicación

**Fundamento teórico:** Al invertir \(X(s)\) mediante fracciones parciales en Señales y Sistemas, un mismo término algebraico \(\frac{A}{s-p}\) puede corresponder a una exponencial derecha causal \(Ae^{pt}u(t)\) o a una izquierda anticausal \(-Ae^{pt}u(-t)\). La **Región de Convergencia (ROC)** es quien decide el signo y el soporte temporal: derecha del polo indica causalidad; incluir el eje \(j\omega\) indica estabilidad.

**Problema de apertura**
Ya despejaste \(Y(s)\) en Laplace; ahora necesitas volver al tiempo \(y(t)\) cuando hay polos repetidos o complejos.

Para volver de \(F(s)\) al tiempo \(f(t) = \mathcal{L}^{-1}\{F(s)\}\), descomponemos \(F(s)\) en fracciones simples cuyas inversas ya conocemos:
1. **Polos reales distintos:** \(\frac{A}{s+a} \leftrightarrow A e^{-at} u(t)\), hallando \(A\) por **cubrimiento** ([Cálculo, capítulo 4](/curso/calculo/4)).
2. **Polos repetidos:** \(\frac{B}{(s+a)^2} \leftrightarrow B t e^{-at} u(t)\) (por desplazamiento en \(s\) de \(1/s^2\)).
3. **Polos complejos conjugados:** completamos el cuadrado en el denominador como \((s+\alpha)^2 + \omega_d^2\) y separamos el numerador en múltiplo de \((s+\alpha)\) (coseno amortiguado) más constante (seno amortiguado).

![Polos en el plano s](/content/figures/senales/s07-plano-s.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Fracciones parciales para Laplace inversa)**

**Ejemplo.** Invierte \(F(s)=\dfrac{1}{s(s+2)}\):
- Fracciones parciales: \(\dfrac{1}{s(s+2)}=\dfrac{A}{s}+\dfrac{B}{s+2}\) con \(A=\tfrac12\), \(B=-\tfrac12\).
- \(f(t)=\mathcal{L}^{-1}\!\left\{\tfrac{1/2}{s}-\tfrac{1/2}{s+2}\right\}=\mathbf{\tfrac{1}{2}\,(1-e^{-2t})\,u(t)}\).

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-7-1
pregunta: En \(F(s)=\dfrac{8}{s(s+4)}=\dfrac{A}{s}+\dfrac{B}{s+4}\), ¿cuánto vale \(B\)?
respuesta: -2
tolerancia: 1%
pista: Tapa \(s+4\) y evalúa en \(s=-4\).
solucion: \(B=8/(-4)=-2\).
paso: Tapa \(s+4\) y evalúa en \(s=-4\).
paso: \(B=8/(-4)=-2\).
```

### Tema 2: Práctica de fracciones parciales y transformada inversa de Laplace · Aplicación · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Polos reales distintos](/content/figures/senales/senales-sistemas-m7-fig2-704.svg)

Halla \(f(t) = \mathcal{L}^{-1}\!\left\{\dfrac{6s + 14}{(s + 1)(s + 3)}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Cubrimiento: \(A = \frac{8}{2} = 4\), \(B = \frac{-4}{-2} = 2\). **Respuesta:** \(\mathbf{(4e^{-t} + 2e^{-3t})u(t)}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Polos complejos completando cuadrado](/content/figures/senales/senales-sistemas-m7-fig3-704.svg)

Halla \(f(t) = \mathcal{L}^{-1}\!\left\{\dfrac{2s + 8}{s^2 + 4s + 13}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** Denominador \((s+2)^2 + 3^2\). Numerador \(2(s+2) + 4 = 2(s+2) + \frac{4}{3}(3)\).
**Respuesta:** \(\mathbf{e^{-2t}\left(2\cos 3t + \frac{4}{3}\operatorname{sen} 3t\right)u(t)}\).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Polo repetido](/content/figures/senales/senales-sistemas-m7-fig4-704.svg)

Halla \(f(t) = \mathcal{L}^{-1}\!\left\{\dfrac{s + 5}{(s + 2)^2}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Escribimos \(\frac{(s+2) + 3}{(s+2)^2} = \frac{1}{s+2} + \frac{3}{(s+2)^2}\). **Respuesta:** \(\mathbf{(1 + 3t)e^{-2t}u(t)}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Fracción impropia](/content/figures/senales/senales-sistemas-m7-fig5-704.svg)

Halla \(\mathcal{L}^{-1}\!\left\{\dfrac{s + 3}{s + 1}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Dividiendo: \(1 + \frac{2}{s+1} \implies \mathbf{\delta(t) + 2e^{-t}u(t)}\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Tres polos (uno en el origen)](/content/figures/senales/senales-sistemas-m7-fig6-704.svg)

Halla \(\mathcal{L}^{-1}\!\left\{\dfrac{10}{s(s^2 + 2s + 5)}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Descomposición en fracciones parciales (polo real en el origen y factor cuadrático irreducible completando el cuadrado \((s+1)^2 + 2^2\)) y linealidad de \(\mathcal{L}^{-1}\).
- **Desarrollo paso a paso:** \(\frac{10}{s(s^2+2s+5)} = \frac{A}{s} + \frac{Bs + C}{(s+1)^2 + 2^2}\). \(A = 2\). Igualando: \(2(s^2+2s+5) + s(Bs+C) = 10 \implies B=-2, C=-4\).
Luego \(\frac{2}{s} - \frac{2(s+1) + 2}{(s+1)^2+2^2} \implies \mathbf{\bigl[2 - e^{-t}(2\cos 2t + \operatorname{sen} 2t)\bigr]u(t)}\).
- **Comprobación:** Por el teorema del valor inicial, \(f(0^+) = \lim_{s\to\infty} sF(s) = 0\), y en la solución \(2 - 1(2 + 0) = 0\); además \(\lim_{t\to\infty} f(t) = 2 = \lim_{s\to 0} sF(s)\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué forma temporal produce un polo complejo en \(s = -2 \pm j3\).

<details>
<summary>Comprobar predicción</summary>

\(e^{-2t}(A\cos 3t + B\operatorname{sen} 3t)\).

</details>

**Detecta el error**

Un alumno invirtió \(\frac{1}{(s+2)^2}\) como \(e^{-2t}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

\(e^{-2t}\) viene de \(\frac{1}{s+2}\). El polo repetido trae una \(t\): \(t\,e^{-2t}\). Comprueba en \(t = 0\): \(\lim_{s\to\infty}\frac{s}{(s+2)^2} = 0\), y \(t\,e^{-2t}\) vale 0, mientras que \(e^{-2t}\) vale 1.

</details>

## Taller 7: Los dos casos que más se fallan

> **Qué vas a resolver:** una inversa con polo repetido y otra con polos complejos, sin saltar pasos, y comprobarlas con la computadora.

### Paso 1. Polo repetido

\[
F(s) = \frac{s+5}{s\,(s+2)^2} = \frac{A}{s} + \frac{B}{s+2} + \frac{C}{(s+2)^2}
\]

- \(A\): tapa \(s\), evalúa en 0: \(\frac{5}{4} = 1{,}25\).
- \(C\): tapa \((s+2)^2\), evalúa en −2: \(\frac{3}{-2} = -1{,}5\).
- \(B\) no sale tapando. Truco: multiplica todo por \(s\) y haz \(s\to\infty\). A la izquierda queda 0; a la derecha, \(A + B\). Entonces \(B = -1{,}25\).

\[
f(t) = 1{,}25 - 1{,}25e^{-2t} - 1{,}5\,t\,e^{-2t}
\]

Comprueba en \(t=0\): \(1{,}25-1{,}25-0 = 0\). Debe ser 0, porque el denominador tiene dos grados más que el numerador.

### Paso 2. Polos complejos

\[
G(s) = \frac{2s+10}{s^2+4s+13}
\]

1. **Completa el cuadrado:** \(s^2+4s+13 = (s+2)^2 + 9\). Entonces \(\alpha=2\) y \(\omega_d=3\).
2. **Escribe el numerador con \((s+2)\):** \(2s+10 = 2(s+2) + 6\).
3. **Separa:** \(\frac{2(s+2)}{(s+2)^2+9} + \frac{6}{(s+2)^2+9}\).
4. **El seno necesita un 3 arriba:** \(\frac{6}{\cdot} = 2\cdot\frac{3}{\cdot}\).

\[
g(t) = e^{-2t}\,(2\cos 3t + 2\operatorname{sen}3t)
\]

### Paso 3. Compruébalo

`taller7.py`

```python
import numpy as np
from scipy.signal import residue, lti, impulse
import matplotlib.pyplot as plt

r, p, _ = residue([1, 5], np.polymul([1, 0], [1, 4, 4]))
for ri, pi in zip(r.real, p.real):
    print(f"polo {pi:+.0f}: coeficiente {ri:+.2f}")

t = np.linspace(0, 3, 300)
_, g = impulse(lti([2, 10], [1, 4, 13]), T=t)
a_mano = np.exp(-2 * t) * (2 * np.cos(3 * t) + 2 * np.sin(3 * t))
print("mayor diferencia en g(t):", f"{abs(g - a_mano).max():.1e}")

plt.plot(t, a_mano, label="$g(t)$")
plt.plot(t, np.sqrt(8) * np.exp(-2 * t), "--", label="envolvente $e^{-2t}$")
plt.plot(t, -np.sqrt(8) * np.exp(-2 * t), "--", color="#ea580c")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m7-inversa.png")
```

```bash
python3 taller7.py
```

```salida
polo +0: coeficiente +1.25
polo -2: coeficiente -1.25
polo -2: coeficiente -1.50
mayor diferencia en g(t): 1.8e-15
```

![La respuesta oscila dentro de una envolvente que se apaga](./figures/m7-inversa.png)

`residue` da los coeficientes en orden: para el polo repetido, primero \(B\) y luego \(C\). La parte real del polo (−2) es la envolvente; la imaginaria (3) es la velocidad de la oscilación.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(B = 0\) u omitido | Pusiste solo \(\frac{C}{(s+2)^2}\) | Un polo doble necesita los dos términos. |
| \(6\operatorname{sen}3t\) | No ajustaste el numerador del seno | La tabla pide \(\omega_d\) arriba: \(6 = 2\cdot3\). |
| \(10\) en lugar de \(6\) | No restaste al armar \(2(s+2)\) | \(2s+10 = 2(s+2)+6\), porque \(2\cdot2 = 4\). |

## Resumen de fórmulas
\(\frac{1}{(s+a)^n} \leftrightarrow \frac{t^{n-1}}{(n-1)!}e^{-at}u(t)\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.3.

## Autoevaluación del capítulo

```practica
id: ss-inversa
pregunta: \(\mathcal{L}^{-1}\{1/(s+2)\}=e^{at}\). ¿Cuánto vale \(a\)?
respuesta: -2
unidad: 
tolerancia: 0
pista: \(1/(s-a)\to e^{at}\); aquí \(s+2=s-(-2)\).
solucion: \(a=-2\): da \(e^{-2t}\).
paso: \(a=-2\): da \(e^{-2t}\).
paso: Resultado comprobado: -2.
```
```practica
id: ss7-escalon
pregunta: ¿Cuál es la transformada inversa de Laplace de 5/s para t ≥ 0?
opciones:
- 5t
- [x] 5 u(t) (escalón de amplitud 5)
- 5 e^(-t)
- 5 δ(t)
pista: Recuerda que ℒ{u(t)} = 1/s.
paso: Por linealidad, ℒ⁻¹{5/s} = 5 · ℒ⁻¹{1/s}.
paso: Como ℒ⁻¹{1/s} = u(t), el resultado es 5 u(t).
```

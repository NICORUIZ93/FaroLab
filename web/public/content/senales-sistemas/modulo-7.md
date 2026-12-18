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

### Tema 1: Fracciones parciales para Laplace inversa · Aplicación · 45 min

**Fundamento teórico:** Al invertir \(X(s)\) mediante fracciones parciales en Señales y Sistemas, un mismo término algebraico \(\frac{A}{s-p}\) puede corresponder a una exponencial derecha causal \(Ae^{pt}u(t)\) o a una izquierda anticausal \(-Ae^{pt}u(-t)\). La **Región de Convergencia (ROC)** es quien decide el signo y el soporte temporal: derecha del polo indica causalidad; incluir el eje \(j\omega\) indica estabilidad.

#### Problema de apertura
Ya despejaste \(Y(s)\) en Laplace; ahora necesitas volver al tiempo \(y(t)\) cuando hay polos repetidos o complejos.

Para volver de \(F(s)\) al tiempo \(f(t) = \mathcal{L}^{-1}\{F(s)\}\), descomponemos \(F(s)\) en fracciones simples cuyas inversas ya conocemos:
1. **Polos reales distintos:** \(\frac{A}{s+a} \leftrightarrow A e^{-at} u(t)\), hallando \(A\) por **cubrimiento** ([Cálculo, capítulo 4](/curso/calculo/4)).
2. **Polos repetidos:** \(\frac{B}{(s+a)^2} \leftrightarrow B t e^{-at} u(t)\) (por desplazamiento en \(s\) de \(1/s^2\)).
3. **Polos complejos conjugados:** completamos el cuadrado en el denominador como \((s+\alpha)^2 + \omega_d^2\) y separamos el numerador en múltiplo de \((s+\alpha)\) (coseno amortiguado) más constante (seno amortiguado).

![Polos en el plano s](/content/figures/senales/s07-plano-s.svg)

#### Procedimiento y ejemplo resuelto paso a paso (Fracciones parciales para Laplace inversa)

**Ejemplo.** Invierte \(F(s)=\dfrac{1}{s(s+2)}\):
- Fracciones parciales: \(\dfrac{1}{s(s+2)}=\dfrac{A}{s}+\dfrac{B}{s+2}\) con \(A=\tfrac12\), \(B=-\tfrac12\).
- \(f(t)=\mathcal{L}^{-1}\!\left\{\tfrac{1/2}{s}-\tfrac{1/2}{s+2}\right\}=\mathbf{\tfrac{1}{2}\,(1-e^{-2t})\,u(t)}\).


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Polos reales distintos](/content/figures/senales/senales-sistemas-m7-fig2-704.svg)

Halla \(f(t) = \mathcal{L}^{-1}\!\left\{\dfrac{6s + 14}{(s + 1)(s + 3)}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Cubrimiento: \(A = \frac{8}{2} = 4\), \(B = \frac{-4}{-2} = 2\). **Respuesta:** \(\mathbf{(4e^{-t} + 2e^{-3t})u(t)}\).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Polos complejos completando cuadrado](/content/figures/senales/senales-sistemas-m7-fig3-704.svg)

Halla \(f(t) = \mathcal{L}^{-1}\!\left\{\dfrac{2s + 8}{s^2 + 4s + 13}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** Denominador \((s+2)^2 + 3^2\). Numerador \(2(s+2) + 4 = 2(s+2) + \frac{4}{3}(3)\).
**Respuesta:** \(\mathbf{e^{-2t}\left(2\cos 3t + \frac{4}{3}\operatorname{sen} 3t\right)u(t)}\).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Polo repetido](/content/figures/senales/senales-sistemas-m7-fig4-704.svg)

Halla \(f(t) = \mathcal{L}^{-1}\!\left\{\dfrac{s + 5}{(s + 2)^2}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Escribimos \(\frac{(s+2) + 3}{(s+2)^2} = \frac{1}{s+2} + \frac{3}{(s+2)^2}\). **Respuesta:** \(\mathbf{(1 + 3t)e^{-2t}u(t)}\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Fracción impropia](/content/figures/senales/senales-sistemas-m7-fig5-704.svg)

Halla \(\mathcal{L}^{-1}\!\left\{\dfrac{s + 3}{s + 1}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Dividiendo: \(1 + \frac{2}{s+1} \implies \mathbf{\delta(t) + 2e^{-t}u(t)}\).

</details>

#### Ejercicio 5 (Nivel 3 · Examen)

![Tres polos (uno en el origen)](/content/figures/senales/senales-sistemas-m7-fig6-704.svg)

Halla \(\mathcal{L}^{-1}\!\left\{\dfrac{10}{s(s^2 + 2s + 5)}\right\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Descomposición en fracciones parciales (polo real en el origen y factor cuadrático irreducible completando el cuadrado \((s+1)^2 + 2^2\)) y linealidad de \(\mathcal{L}^{-1}\).
- **Mapa de la pregunta — TE DAN:** Halla \(\mathcal{L}^{-1}\!\left\{\dfrac{10}{s(s^2 + 2s + 5)}\right\}\).
- **Desarrollo paso a paso:** \(\frac{10}{s(s^2+2s+5)} = \frac{A}{s} + \frac{Bs + C}{(s+1)^2 + 2^2}\). \(A = 2\). Igualando: \(2(s^2+2s+5) + s(Bs+C) = 10 \implies B=-2, C=-4\).
Luego \(\frac{2}{s} - \frac{2(s+1) + 2}{(s+1)^2+2^2} \implies \mathbf{\bigl[2 - e^{-t}(2\cos 2t + \operatorname{sen} 2t)\bigr]u(t)}\).
- **Comprobación:** Por el teorema del valor inicial, \(f(0^+) = \lim_{s\to\infty} sF(s) = 0\), y en la solución \(2 - 1(2 + 0) = 0\); además \(\lim_{t\to\infty} f(t) = 2 = \lim_{s\to 0} sF(s)\).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice qué forma temporal produce un polo complejo en \(s = -2 \pm j3\).

<details>
<summary>Comprobar predicción</summary>

\(e^{-2t}(A\cos 3t + B\operatorname{sen} 3t)\).

</details>

#### Detecta el error
Un alumno invirtió \(\frac{1}{(s+2)^2}\) como \(e^{-2t}\). Corrige con el factor \(t e^{-2t}\).

## Resumen de fórmulas
\(\frac{1}{(s+a)^n} \leftrightarrow \frac{t^{n-1}}{(n-1)!}e^{-at}u(t)\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.3.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-inversa
pregunta: \(\mathcal{L}^{-1}\{1/(s+2)\}=e^{at}\). ¿Cuánto vale \(a\)?
respuesta: -2
unidad: 
tolerancia: 0
pista: \(1/(s-a)\to e^{at}\); aquí \(s+2=s-(-2)\).
solucion: \(a=-2\): da \(e^{-2t}\).
```

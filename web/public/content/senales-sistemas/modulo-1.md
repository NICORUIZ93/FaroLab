# Módulo 1: Operaciones con señales y señales singulares

**Vienes de:** [Señales y Sistemas, módulo 0](/curso/senales-sistemas/0).

**Sigues con:** [Módulo 2: Sistemas y sus propiedades](/curso/senales-sistemas/2).
**Necesitas:** Transformaciones de gráficas ([Matemáticas Base, capítulo 6](/curso/matematicas-base/6)) e integrales ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Desplazar, escalar e invertir señales en el tiempo sin errores de orden.
- Definir escalón unitario \(u(t)\), rampa \(r(t)\) e impulso de Dirac \(\delta(t)\) con su propiedad de muestreo.

### Antes de empezar: el problema en palabras y los símbolos

Atrasar un audio, ponerlo a doble velocidad, reproducirlo al revés: son las tres operaciones de este módulo. La dificultad no está en cada una, sino en **combinarlas** sin equivocarse de lado. Además aparece una herramienta nueva, el impulso, que es la versión matemática de un golpe instantáneo.

| Escribes | Qué hace |
|---|---|
| \(x(t-3)\) | Atrasa: todo ocurre 3 s después (se mueve a la derecha) |
| \(x(t+3)\) | Adelanta 3 s (a la izquierda) |
| \(x(2t)\) | Doble velocidad: dura la mitad |
| \(x(-t)\) | Al revés |
| \(\delta(t)\) | Impulso: dura cero, pero su área es 1 |

### Tema 1: Desplazamiento, escalamiento e inversión en el tiempo · Fundamentos · 25 min

#### Explicación

**Fundamento teórico:** Para transformar \(x(t)\) en \(x(at - b)\) sin cometer errores de orden, **desplaza primero y escala después** (o factoriza \(x(a(t - b/a))\)). El parámetro \(b\) traslada en el tiempo (retardo si es \(t - t_0\), adelanto si es \(t + t_0\)), mientras que \(|a|>1\) comprime temporalmente la señal y \(a<0\) la refleja respecto a \(t=0\).

**Problema de apertura**
¿Cómo representas un pulso de ancho cero y área 1 (un golpe instantáneo) para probar la respuesta de cualquier sistema?

En \(y(t) = x(a t - b)\): si \(b > 0\), \(x(t - b)\) **retrasa** (mueve a la derecha) \(b\) segundos; si \(a = -1\), \(x(-t)\) **invierte** respecto a \(t=0\); si \(\lvert a\rvert > 1\) **comprime** la señal.

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Desplazamiento, escalamiento e inversión en el tiempo)**

**Ejemplo.** Sea \(x(t)=u(t)-u(t-2)\) (un pulso activo en \([0,2]\)). ¿Dónde es distinto de cero \(x(2t-1)\)?
- El argumento debe caer en el soporte original: \(0 \le 2t-1 \le 2\).
- Despejando: \(1 \le 2t \le 3 \implies \tfrac{1}{2} \le t \le \tfrac{3}{2}\).
- El factor \(a=2\) **comprime** el pulso a la mitad de ancho (de 2 s a 1 s) y el \(-1\) lo **desplaza**.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Desplazamiento, escalamiento e inversión en el tiempo»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Escalón, rampa e impulso de Dirac · Fundamentos · 35 min

#### Explicación

**Fundamento teórico:** El escalón unitario \(u(t)\) enciende una señal en \(t=0\); su derivada formal es el impulso de Dirac \(\delta(t)\), una distribución ideal de área unitaria concentrada en un instante de duración nula. Su propiedad más útil es el **muestreo**: \(\int_{-\infty}^{\infty} f(t)\delta(t-t_0)\,dt = f(t_0)\), que extrae el valor puntual de cualquier señal continua.

- **Escalón unitario:** \(u(t) = 1\) para \(t > 0\) y \(0\) para \(t < 0\).
- **Impulso de Dirac \(\delta(t)\):** límite de un pulso rectangular de ancho \(\varepsilon \to 0\) y altura \(1/\varepsilon\) (área unitaria \(\int_{-\infty}^\infty \delta(t)\,dt = 1\)). Como solo es distinto de cero en \(t = t_0\), al multiplicar por una función continua \(f(t)\) extrae su valor exacto en \(t_0\) (**propiedad de muestreo**):

\[
\boxed{\,\int_{-\infty}^\infty f(t)\,\delta(t - t_0)\,dt = f(t_0), \qquad \frac{du(t)}{dt} = \delta(t)\,}
\]

![Señales elementales: impulso, escalón, rampa y exponencial](/content/figures/senales/senales-elementales.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Escalón, rampa e impulso de Dirac)**

**Ejemplo.** Evalúa \(\int_{-\infty}^{\infty}(t^2+1)\,\delta(t-3)\,dt\) con la propiedad de muestreo:
- \(\int f(t)\delta(t-t_0)\,dt = f(t_0)\), aquí \(t_0=3\).
- \(f(3)=3^2+1=\mathbf{10}\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Escalón, rampa e impulso de Dirac»:** revisa signos, unidades y cada paso algebraico.

## Taller 1: Mover una señal sin perderse

> **Qué vas a resolver:** dibujar \(y(t) = x(6-2t)\) cuando \(x\) es una rampa que sube de 0 a 2 entre \(t=0\) y \(t=2\). Tiene atraso, velocidad e inversión a la vez.

### Paso 1. El método que no falla: seguir puntos

No intentes imaginar los tres movimientos. Toma los puntos importantes de \(x\) y pregunta **en qué instante** \(t\) el argumento \(6-2t\) vale eso:

| Punto de \(x\) | Condición | Despeje | Valor de \(y\) |
|---|---|---|---|
| Comienzo: \(x(0) = 0\) | \(6-2t = 0\) | \(t = 3\) | 0 |
| Final: \(x(2) = 2\) | \(6-2t = 2\) | \(t = 2\) | 2 |

Entonces \(y\) vive entre 2 y 3: empieza en 2 y baja hasta 0. Dura la mitad (por el 2) y va al revés (por el signo menos).

### Paso 2. Escribir la señal con escalones

La rampa recortada es \(x(t) = t\,[u(t) - u(t-2)]\). El corchete vale 1 solo entre 0 y 2, así que funciona como un interruptor.

### Paso 3. El impulso como lector

\(\int x(t)\,\delta(t-1{,}5)\,dt\) lee el valor de \(x\) en 1,5. Como \(x(t)=t\) ahí, da 1,5. Para verlo sin magia, cambia el impulso por un pulso angosto de ancho \(\varepsilon\) y altura \(1/\varepsilon\) (área 1) y hazlo cada vez más angosto.

### Paso 4. Compruébalo

`taller1.py`

```python
import numpy as np
import matplotlib.pyplot as plt

x = lambda t: np.where((t >= 0) & (t <= 2), t, 0.0)
t = np.linspace(-1, 5, 6001)

y = x(6 - 2 * t)
activo = t[y > 0]
print(f"y(t) es distinta de cero entre {activo[0]:.2f} y {activo[-1]:.2f}; empieza en {y[y > 0][0]:.2f}")

for ancho in (1, 0.1, 0.001):
    s = np.linspace(1.5, 1.5 + ancho, 10001)
    print(f"pulso de ancho {ancho}: lee {np.mean(x(s)):.4f}")

plt.plot(t, x(t), label="$x(t)$")
plt.plot(t, y, label="$x(6-2t)$")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m1-mover.png")
```

```bash
python3 taller1.py
```

```salida
y(t) es distinta de cero entre 2.00 y 3.00; empieza en 2.00
pulso de ancho 1: lee 0.8751
pulso de ancho 0.1: lee 1.5500
pulso de ancho 0.001: lee 1.5005
```

![La rampa original sube entre 0 y 2; la transformada baja entre 2 y 3](./figures/m1-mover.png)

Al estrechar el pulso, la lectura se acerca a 1,5. Eso es lo que quiere decir «el impulso extrae el valor en un punto».

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Activa entre −3 y −2 | Resolviste \(6+2t\) | Conserva el signo: \(6 - 2t = 0\) da \(t = 3\). |
| Activa entre 2 y 6 | Dividiste solo uno de los extremos | Iguala el argumento **completo** en cada punto y despeja. |
| Dura 4 en vez de 1 | Pensaste que \(2t\) estira | Un factor mayor que 1 comprime: el tiempo pasa más rápido. |

### Tema 3: Ejercicios propuestos · Aplicación · 60 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Básico)**

![Propiedad de muestreo del impulso](/content/figures/senales/senales-sistemas-m1-fig2-44.svg)

Evalúa \(\int_{-\infty}^{\infty} (t^2 + 3t + 5)\,\delta(t - 2)\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Propiedad de muestreo del impulso de Dirac: \(\int_{-\infty}^{\infty} f(t)\delta(t - t_0)\,dt = f(t_0)\) para \(f\) continua en \(t_0\).
- **Desarrollo paso a paso:** Evaluando en \(t = 2\): \(2^2 + 3(2) + 5 = \mathbf{15}\).
- **Comprobación:** El impulso está centrado en \(t_0 = 2 \in (-\infty, \infty)\) y el polinomio es continuo en \(t=2\), luego el valor extraído es exacto.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Pulso rectangular con escalones](/content/figures/senales/senales-sistemas-m1-fig3-44.svg)

Escribe un pulso de altura \(5\) activo entre \(t = 1\) y \(t = 4\) usando escalones unitarios.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Construcción de pulsos rectangulares mediante diferencia de escalones unitarios: \(u(t - a) - u(t - b)\) vale \(1\) en \((a, b)\) y \(0\) fuera.
- **Desarrollo paso a paso:** \(x(t) = \mathbf{5\bigl[u(t - 1) - u(t - 4)\bigr]}\).
- **Comprobación:** En \(t=0\), \(5(0-0)=0\); en \(t=2\), \(5(1-0)=5\); en \(t=5\), \(5(1-1)=0\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Orden de desplazamiento e inversión](/content/figures/senales/senales-sistemas-m1-fig4-44.svg)

Si \(x(t) = u(t) - u(t - 2)\) (activo en \([0, 2]\)), ¿en qué intervalo es distinto de cero \(x(3 - t)\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Transformación temporal \(x(at - b)\): el argumento de \(x(\cdot)\) debe permanecer dentro del soporte original \([0, 2]\).
- **Desarrollo paso a paso:** Exigimos \(0 \le 3 - t \le 2 \implies -3 \le -t \le -1 \implies \mathbf{1 \le t \le 3}\).
- **Comprobación:** En los extremos \(t=1 \implies 3-t=2\) y \(t=3 \implies 3-t=0\); para \(t=2 \implies x(1)=1\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Derivada de señal por tramos](/content/figures/senales/senales-sistemas-m1-fig5-44.svg)

Calcula \(\frac{dx}{dt}\) para \(x(t) = 3u(t) - 3u(t - 2)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Derivada generalizada del escalón unitario: \(\frac{d}{dt}u(t - t_0) = \delta(t - t_0)\) por linealidad de la derivación.
- **Desarrollo paso a paso:** \(\frac{dx}{dt} = \mathbf{3\delta(t) - 3\delta(t - 2)}\).
- **Comprobación:** Integrando \(\frac{dx}{dt}\) desde \(-\infty\) hasta \(t\) se recupera \(3u(t) - 3u(t - 2) = x(t)\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Muestreo con escalamiento en δ(at)](/content/figures/senales/senales-sistemas-m1-fig6-44.svg)

Usa \(\delta(a t) = \frac{1}{\lvert a\rvert}\delta(t)\) para evaluar \(\int_{-\infty}^\infty \cos(\pi t)\,\delta(2t - 1)\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Escalamiento temporal del impulso \(\delta(at - b) = \frac{1}{|a|}\delta(t - b/a)\) combinado con la propiedad de muestreo.
- **Desarrollo paso a paso:** \(\delta(2(t - 0.5)) = \frac{1}{2}\delta(t - 0.5) \implies \frac{1}{2}\cos(0.5\pi) = \mathbf{0}\).
- **Comprobación:** Con el cambio de variable \(u = 2t - 1\) (\(dt = du/2\)), el integrando evaluado en \(u=0\) (\(t=0.5\)) da \(\frac{1}{2}\cos(\pi/2) = 0\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice \(\int_{-\infty}^\infty (t^2 + 3)\delta(t - 2)\,dt\).

<details>
<summary>Comprobar predicción</summary>

\(2^2 + 3 = \mathbf{7}\).

</details>

**Detecta el error**

Un alumno graficó \(x(t - 3)\) moviendo \(x(t)\) hacia la izquierda. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Busca cuándo ocurre lo que antes pasaba en \(t = 0\): hace falta \(t-3 = 0\), o sea \(t = 3\). Pasa 3 segundos **después**: se mueve a la derecha. Restar retrasa y sumar adelanta.

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas
\(\int_{-\infty}^\infty f(t)\delta(t - t_0)\,dt = f(t_0)\); \(\frac{du}{dt} = \delta(t)\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 1.2–1.4.

## Autoevaluación del capítulo

```practica
id: ss-escalon
pregunta: El escalón unitario \(u(t)\) vale 1 para \(t>0\) y 0 para \(t<0\). ¿Cuánto vale \(u(5)\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: \(5>0\).
solucion: \(u(5)=1\).
paso: \(u(5)=1\).
paso: Resultado comprobado: 1.
```

```practica
id: ss-impulso
pregunta: La integral del impulso \(\int_{-\infty}^{\infty}\delta(t)\,dt\) vale...
respuesta: 1
unidad: 
tolerancia: 0
pista: El área del impulso unitario es 1 por definición.
solucion: \(=1\).
paso: \(=1\).
paso: Resultado comprobado: 1.
```

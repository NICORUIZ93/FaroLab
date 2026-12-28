# Módulo 17: Criterio de Nyquist

Bode dice cuánto margen hay; Nyquist dice además **cuántas** raíces inestables hay. Aquí deduces el criterio \(Z=N+P\) y lo aplicas a plantas inestables.

**Objetivo:** Aplicar el criterio de Nyquist \(N = Z - P\) contando rodeos al punto crítico \(-1 + j0\) para determinar estabilidad en lazo cerrado incluso con retardos o polos inestables.

#### Problema de apertura
Cuando una planta ya es inestable en lazo abierto (\(P > 0\)) o tiene un retardo puro \(e^{-Ts}\), Routh-Hurwitz o Bode básico pueden fallar o no aplicar directo. ¿Cómo usas el contorno cerrado en frecuencia para saber exactamente cuántos polos inestables quedan en lazo cerrado?

#### Marco teórico y modelo mental
El criterio de Nyquist relaciona el número de polos inestables en lazo cerrado \(Z\) con el número de polos inestables en lazo abierto \(P\) y el número de rodeos horarios \(N\) de \(L(j\omega)\) alrededor del punto crítico \(-1+j0\), mediante \(Z = N + P\). A diferencia de Routh o Bode básico, Nyquist aplica incluso con plantas inestables en lazo abierto (\(P>0\)) y retardos puros.

**Vienes de:** [Módulo 16: Respuesta en frecuencia y diagramas de Bode](/curso/control-1/16).

**Sigues con:** [Módulo 18: Compensación en el dominio de la frecuencia](/curso/control-1/18).

### Antes de empezar: el problema en palabras y los símbolos

Si le hablas a un micrófono frente a su propio parlante, chilla cuando el sonido vuelve **igual de fuerte y sumando**. Para un lazo de control ese punto peligroso es el −1: ganancia 1 y media vuelta de atraso. Nyquist dibuja el recorrido del lazo y mira si **rodea** ese punto.

| Símbolo | Qué es |
|---|---|
| \(P\) | Polos inestables que el lazo ya tenía abierto |
| \(N\) | Vueltas alrededor de −1, en el sentido del reloj |
| \(Z = N+P\) | Polos inestables del lazo cerrado: tiene que dar 0 |

### Tema 1: Del Bode al diagrama polar

#### Explicación

El diagrama de Nyquist es el lugar de \(L(j\omega)\) en el plano complejo cuando \(\omega\) va de \(0\) a \(\infty\), completado con su simétrico para \(\omega<0\).

- \(|L(j\omega)|\) es la distancia al origen.
- \(\angle L(j\omega)\) es el ángulo.
- El punto crítico es \(-1\).

#### Ejemplos

**Ejemplo.** \(L(s)=\dfrac{K}{(s+1)(s+2)(s+3)}\). Evaluando en \(j\omega\):

\[
\begin{aligned}
L(j\omega) &= \frac{K}{(6-6\omega^2)+j\omega(11-\omega^2)}
\end{aligned}
\]

En \(\omega=0\), \(L=K/6\) (ángulo \(0^\circ\)). En \(\omega=\sqrt{11}=3.317\), la parte imaginaria se anula y

\[
\begin{aligned}
L(j\sqrt{11}) &= \frac{K}{6-6(11)} = -\frac{K}{60}
\end{aligned}
\]

El cruce del eje real negativo está en \(-K/60\).

![Nyquist de \(K/((s+1)(s+2)(s+3))\) para dos ganancias](/content/figures/control-1/nyquist-tercer-orden.svg)

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Del Bode al diagrama polar»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: El criterio Z = N + P

#### Explicación

Sea \(P\) el número de polos de \(L(s)\) en el semiplano derecho, \(N\) el número de vueltas **horarias** alrededor de \(-1\) (las antihorarias cuentan como negativas), y \(Z\) el número de polos del lazo cerrado en el semiplano derecho. Entonces

\[
\begin{aligned}
Z &= N+P
\end{aligned}
\]

El lazo cerrado es estable si \(Z=0\), es decir, si

\[
\begin{aligned}
N &= -P
\end{aligned}
\]

**De dónde sale.** El criterio de Cauchy aplicado a \(1+L(s)\): los ceros de \(1+L\) son los polos del lazo cerrado. Al recorrer el contorno del semiplano derecho, el número de vueltas de \(1+L\) alrededor del origen es \(Z-P\). Contar alrededor de \(-1\) en \(L\) es lo mismo que contar alrededor de \(0\) en \(1+L\).

#### Ejemplos

**Lectura práctica.**
- Planta estable (\(P=0\)): no debe haber vueltas. \(N=0\).
- Planta con un polo inestable (\(P=1\)): hace falta **una** vuelta antihoraria. \(N=-1\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El criterio Z = N + P»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Polos en el origen y estabilidad relativa

#### Explicación

Un polo en \(s=0\) no está dentro del semiplano derecho, pero el contorno lo rodea con un semicírculo de radio \(\varepsilon\). Ese rodeo se traduce en un arco de radio infinito en \(L(j\omega)\), que se recorre en sentido horario. Por eso los integradores aportan \(-90^\circ\) por cada uno y el diagrama se cierra por el infinito.

**Ejemplo resuelto 1.** \(L(s)=\dfrac{K}{(s+1)(s+2)(s+3)}\), \(P=0\). El cruce está en \(-K/60\). Para \(K<60\), \(-1\) queda fuera del lazo y \(N=0\): estable. Para \(K>60\), el diagrama rodea a \(-1\) dos veces en sentido horario: \(N=2\), y \(Z=N+P=2\). Hay dos polos inestables. El límite es \(K=60\). \(\checkmark\)

**Ejemplo resuelto 2.** \(L(s)=\dfrac{K}{s-1}\), \(P=1\). El diagrama es un círculo de diámetro \([-K,0]\). Para \(K>1\), el punto \(-1\) queda dentro y se recorre una vez en sentido antihorario: \(N=-1\). Entonces

\[
\begin{aligned}
Z &= N+P = -1+1=0 \quad \text{estable}
\end{aligned}
\]

Para \(K<1\), \(-1\) queda fuera, \(N=0\), \(Z=1\): inestable. Cuanto más grande la ganancia, más estable: es lo contrario de una planta estable.

**Por qué los márgenes de Bode engañan aquí.** Para \(K/(s-1)\), el margen de ganancia calculado con la fórmula clásica puede ser menor que 1 y aun así el lazo ser estable. La razón: la fórmula supone \(P=0\). Con plantas inestables hay que contar vueltas, no solo medir distancias.

**Ejercicio 1 (Nivel 1 · Básico)**

¿Cuántas vueltas y en qué sentido hacen falta si \(P=2\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(N=-P=-2\): dos vueltas antihorarias (es decir, dos horarias negativas) alrededor de \(-1\) para que \(Z=0\).
- **Comprobación:** Sustituyendo en \(Z=N+P\): \(Z = -2 + 2 = 0\), sin polos en el semiplano derecho. \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

¿Qué representa el punto \(-1\) en el diagrama?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La dinámica de un sistema LTI está gobernada por los polos de su función de transferencia en lazo cerrado: la parte real \(-\sigma\) fija la rapidez de decaimiento (\(t_s \approx 4/\sigma\)) y la parte imaginaria \(\omega_d\) fija la oscilación. Todos los polos deben tener \(\operatorname{Re}(s) < 0\) para estabilidad.
- **Paso 1 · Planteamiento:** Es el punto donde \(L=-1\), es decir, \(1+L=0\): el límite de estabilidad.
- **Paso 2 · Despeje y cálculo:** Si el diagrama lo rodea, hay polos del lazo cerrado en el semiplano derecho (según \(P\)).
- **Comprobación:** En el punto \(-1+j0\), \(|L|=1\) y \(\angle L = -180^\circ\), lo que corresponde a \(\text{MF}=0^\circ\) y \(\text{MG}=0\,\text{dB}\). \(\checkmark\)

</details>

**Ejercicio 3 (Nivel 2 · Aplicación)**

Para \(L=\dfrac{K}{(s+1)(s+2)(s+3)}\), ¿qué pasa en \(K=60\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** El cruce cae exactamente en \(-1\): el lazo es marginal, con polos sobre el eje \(j\omega\). Para \(K<60\), estable; para \(K>60\), inestable.
- **Comprobación:** Verificando con Routh sobre \((s+1)(s+2)(s+3)+K = s^3+6s^2+11s+(6+K)=0\): la fila \(s^1\) da \(\frac{66-(6+K)}{6} = \frac{60-K}{6}\), cuyo límite es \(K=60\). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

Dibuja cualitativamente el Nyquist de \(L=\dfrac{1}{s(s+1)}\) e indica si rodea \(-1\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Evaluación de \(L(j\omega)\) en forma rectangular \(\operatorname{Re}(L)+j\operatorname{Im}(L)\) y conteo de rodeos al punto \(-1\) con \(P=0\).
- **Paso 1 · Planteamiento:** Por el integrador, en \(\omega\to0^+\) la magnitud tiende a infinito y la fase empieza en \(-90^\circ\).
- **Paso 2 · Cálculo:** Para \(\omega>0\),
\[
\begin{aligned}
L(j\omega) &= \frac{1}{-\omega^2+j\omega} = -\frac{1}{1+\omega^2}-j\frac{1}{\omega(1+\omega^2)}
\end{aligned}
\]
La parte real es siempre negativa y la imaginaria siempre negativa: la rama vive en el tercer cuadrante. En \(\omega=1\), \(L=-0.5-j0.5\). Cuando \(\omega\to\infty\), \(L\to0\) con fase \(-180^\circ\). El eje real solo se alcanza en el límite \(\omega\to\infty\), no en \(\omega=1\). La curva no encierra \(-1\): el lazo es estable.
- **Comprobación:** El lazo cerrado es \(\frac{1}{s^2+s+1}\), cuyos polos están en \(-0.5\pm j0.866\) (semiplano izquierdo, \(Z=0\)). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Para \(L=\dfrac{K}{s-1}\), demuestra con \(Z=N+P\) que el lazo es estable para \(K>1\) y explica por qué subir \(K\) estabiliza.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio de Nyquist \(Z=N+P\) aplicado a una planta inestable en lazo abierto (\(P=1\)).
- **Mapa de la pregunta — TE PIDEN:** La demostración con \(Z=N+P\) y la explicación física.
Con \(P=1\): para \(K>1\), el círculo de diámetro \([-K,0]\) contiene a \(-1\) y se recorre una vez antihoraria, \(N=-1\). \(Z=-1+1=0\): estable. Para \(K<1\), \(-1\) queda fuera, \(N=0\), \(Z=1\): inestable.

Subir \(K\) agranda el círculo y obliga a que \(-1\) quede dentro. Físicamente, la realimentación gana autoridad suficiente para invertir la dinámica inestable.
- **Comprobación:** Algebraicamente, el lazo cerrado es \(\frac{K}{s+(K-1)}\), cuyo polo \(s=1-K\) es negativo si y solo si \(K>1\). \(\checkmark\)

</details>

#### Ejemplos

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 7; Nise, *Sistemas de control moderno*, Cap. 10.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Polos en el origen y estabilidad relativa»:** revisa signos, unidades y cada paso algebraico.

## Taller 17: Contar vueltas con un programa

> **Qué vas a resolver:** comprobar \(Z=N+P\) en tres casos, incluido uno donde **bajar** la ganancia tumba el sistema.

### Paso 1. Un levitador magnético

\(L(s) = \frac{K(s+2)}{(s-1)(s+4)}\) tiene un polo en +1: \(P=1\). Solo, se cae. Para que cerrado sea estable hace falta \(N=-1\): **una vuelta en contra del reloj**.

En \(\omega=0\): \(L = \frac{2K}{-4} = -\frac K2\). El recorrido empieza ahí y termina en 0. Para rodear a −1 necesita empezar más a la izquierda: \(\frac K2 > 1\), o sea \(K>2\).

Routh lo confirma: \((s-1)(s+4)+K(s+2) = s^2+(3+K)s+(2K-4)\). El último término es positivo si \(K>2\).

### Paso 2. Cómo cuenta vueltas un programa

Recorre \(\omega\) desde muy negativo hasta muy positivo y suma cuánto gira la flecha que va de −1 a \(L\). Una vuelta completa son 360°.

### Paso 3. Compruébalo

`taller17.py`

```python
import numpy as np
import matplotlib.pyplot as plt

w = np.concatenate([-np.logspace(4, -4, 200_000), np.logspace(-4, 4, 200_000)])
def vueltas(num, den):
    L = np.polyval(num, 1j * w) / np.polyval(den, 1j * w)
    giro = np.unwrap(np.angle(L + 1))
    return -int(round((giro[-1] - giro[0]) / (2 * np.pi))), L        # positivo: sentido del reloj

for nombre, num, den in (("K/((s+1)(s+2)(s+3)), K=30", [30], [1, 6, 11, 6]),
                         ("K/((s+1)(s+2)(s+3)), K=90", [90], [1, 6, 11, 6]),
                         ("levitador, K=1", [1, 2], [1, 3, -4]),
                         ("levitador, K=6", [6, 12], [1, 3, -4])):
    N, L = vueltas(num, den)
    P = int(sum(np.roots(den).real > 0))
    real = int(sum(np.roots(np.polyadd(den, num)).real > 0))
    print(f"{nombre:>26}: P = {P}  N = {N:+d}  Z = {N + P}   (polos inestables reales: {real})")
    if "levitador" in nombre:
        plt.plot(L.real, L.imag, label=nombre)
plt.plot(-1, 0, "ko", label="punto crítico −1")
plt.xlabel("parte real")
plt.ylabel("parte imaginaria")
plt.legend(loc="upper left")
plt.savefig("m17-nyquist.png")
```

```bash
python3 taller17.py
```

```salida
 K/((s+1)(s+2)(s+3)), K=30: P = 0  N = +0  Z = 0   (polos inestables reales: 0)
 K/((s+1)(s+2)(s+3)), K=90: P = 0  N = +2  Z = 2   (polos inestables reales: 2)
            levitador, K=1: P = 1  N = +0  Z = 1   (polos inestables reales: 1)
            levitador, K=6: P = 1  N = -1  Z = 0   (polos inestables reales: 0)
```

![Con K=6 el recorrido rodea el punto −1; con K=1 queda por fuera](./figures/m17-nyquist.png)

La última columna cuenta los polos directamente. Coincide siempre con \(N+P\).

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| «No rodea a −1, entonces es estable» | Eso solo vale si \(P=0\) | Con un polo inestable, no rodear es justo el problema. |
| \(N\) con el signo al revés | Contaste positivo en contra del reloj | Aquí \(N\) es positivo **en el sentido** del reloj. |
| \(Z=-1\) | Revisa la cuenta: \(Z\) no puede ser negativo | Falta contar un polo en \(P\) o sobra una vuelta. |

## Autoevaluación interactiva

```practica
id: c1m17-nyq
pregunta: Según el criterio de Nyquist (lazo abierto estable), el lazo cerrado es inestable si la curva…
opciones:
- [x] rodea el punto \(-1\)
- pasa por el origen
- no toca el eje real
- se queda en el primer cuadrante
pista: El punto crítico es \(-1\).
solucion: Si el diagrama de Nyquist encierra \(-1\), hay polos de lazo cerrado inestables.
paso: Si el diagrama de Nyquist encierra \(-1\), hay polos de lazo cerrado inestables.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: c1m17-rel
pregunta: Nyquist y Bode están relacionados porque ambos…
opciones:
- [x] usan la respuesta en frecuencia \(G(j\omega)\)
- solo sirven para primer orden
- ignoran la fase
- requieren el plano s
pista: Los dos parten de \(G(j\omega)\).
solucion: Nyquist es \(G(j\omega)\) en el plano complejo; Bode, su magnitud y fase por separado.
paso: Nyquist es \(G(j\omega)\) en el plano complejo; Bode, su magnitud y fase por separado.
paso: Verifica unidades y consistencia del resultado.
```

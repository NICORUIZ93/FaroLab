# Módulo 1: Ley de Gauss

Calcular el campo de una carga repartida sumando trocitos (Capítulo 0) es laborioso. La ley de Gauss da un atajo: si la carga tiene **simetría** (una esfera, un cable largo, una placa grande), el campo sale en dos líneas.

Además explica por qué dentro de un conductor el campo es cero, que es el principio de los blindajes y de la jaula de Faraday. Cierra con el **Taller 1**: comprobar con Python que la suma de 200 000 trocitos da lo mismo que Gauss, y el campo dentro y fuera de una esfera conductora.

> 📖 **Lee en tu libro:** Serway, capítulo 2 (en el PDF, capítulo 24), secciones 2.1 a 2.4, páginas 37–57 del índice (**PDF 45–65**).

**Vienes de:** [Módulo 0: Carga eléctrica, ley de Coulomb y campo eléctrico](/curso/fisica-em/0).

**Sigues con:** [Módulo 2: Potencial eléctrico](/curso/fisica-em/2).

## Aprende construyendo

### Tema 1: Flujo eléctrico · Aplicación · 35 min

#### Explicación

> 📖 Serway 2.1 (PDF 45–48).

**Para qué sirve:** es la cantidad que aparece en la ley de Gauss, y la misma idea (el flujo magnético) será la base de la ley de Faraday y de los transformadores.

**La idea.** El flujo mide **cuántas líneas de campo atraviesan una superficie**. Piensa en lluvia cayendo sobre una ventana: entra más agua si la ventana es grande, si la lluvia es intensa y si la ventana está de frente a la lluvia (no de canto).

\[
\boxed{\Phi_E = E\,A\cos\theta}
\]

\(\theta\) es el ángulo entre el campo y la **perpendicular** a la superficie. De frente (\(\theta = 0\)), flujo máximo; de canto (\(\theta = 90°\)), flujo cero. Si el campo cambia de punto a punto, se parte la superficie en trocitos y se suma: \(\Phi_E = \oint\vec E\cdot d\vec A\) (otra vez un producto punto dentro de una integral).

**Superficie cerrada:** por convención, el flujo que **sale** es positivo y el que **entra**, negativo.

![Flujo eléctrico ΦE = E A cos(θ) según el ángulo entre el campo eléctrico y el vector normal al área](/content/figures/eng-editorial/em-m1-flujo-electrico.svg)

#### Ejemplos

> **Error común:** usar el ángulo entre el campo y la **superficie**. Es el ángulo con la **perpendicular** (la normal).

#### Comprueba que funciona

Un campo de \(2000\ \text{N/C}\) atraviesa una placa de \(0{,}5\ \text{m}^2\) formando 60° con su normal. ¿Cuánto flujo?

<details>
<summary>Ver solución</summary>

\(\Phi = 2000\cdot 0{,}5\cdot\cos 60° = 500\ \text{N·m}^2/\text{C}\).

</details>

### Tema 2: La ley de Gauss · Aplicación · 40 min

#### Explicación

![Superficie gaussiana esférica rodeando una carga +Q](/content/figures/eng-editorial/fem-ley-gauss.svg)

Observa que por simetría el campo tiene igual módulo en toda la esfera y sale perpendicular a ella.

> 📖 Serway 2.2 (PDF 48–51).

**La ley.** El flujo total que sale de **cualquier superficie cerrada** solo depende de la carga que queda **adentro**:

\[
\boxed{\Phi_E = \oint\vec E\cdot d\vec A = \frac{q_{\text{int}}}{\varepsilon_0}}, \qquad \varepsilon_0 = 8{,}854\times 10^{-12}\ \text{C}^2/(\text{N·m}^2)
\]

**Por qué es cierta (para una carga puntual).** Toma una esfera de radio \(r\) centrada en la carga. El campo vale \(k_e\frac{q}{r^2}\) en toda la superficie y sale perpendicular. Flujo = campo × área \(= k_e\frac{q}{r^2}\cdot 4\pi r^2 = 4\pi k_e q = \frac{q}{\varepsilon_0}\). El \(r^2\) se cancela: el flujo **no depende del tamaño** de la esfera. Las mismas líneas que salen de la carga atraviesan cualquier superficie que la encierre.

**Consecuencias directas:**
- Una carga **fuera** de la superficie no aporta flujo neto: sus líneas entran por un lado y salen por otro.
- Si no hay carga adentro, el flujo neto es cero (aunque el campo no sea cero en la superficie).

#### Ejemplos

> **Error común:** creer que si el flujo es cero el campo es cero en la superficie. Puede haber campo entrando y saliendo que se compensa.

#### Comprueba que funciona

Una superficie cerrada encierra \(+3\ \text{nC}\) y \(-5\ \text{nC}\); afuera hay \(+10\ \text{nC}\). ¿Flujo neto?

<details>
<summary>Ver solución</summary>

Solo cuenta la carga interior: \(\frac{-2\times 10^{-9}}{8{,}854\times 10^{-12}} \approx -226\ \text{N·m}^2/\text{C}\). Negativo: entra más de lo que sale.

</details>

### Tema 3: Aplicar Gauss a esferas, cables y placas · Aplicación · 50 min

#### Explicación

> 📖 Serway 2.3 (PDF 51–55). Estudia los **Ejemplos 24.3** (simetría esférica), **24.4** (cable: simetría cilíndrica) y **24.5** (plano de carga).

**El método (siempre el mismo):**

1. Mira la **simetría** de la carga y deduce la dirección del campo.
2. Elige una **superficie gaussiana** imaginaria con esa misma forma, para que el campo sea perpendicular y constante sobre ella.
3. Entonces \(\oint\vec E\cdot d\vec A = E\cdot(\text{área})\), y despejas \(E\).

**Los tres resultados que usarás en ingeniería:**

| Distribución | Superficie gaussiana | Campo |
|---|---|---|
| Esfera con carga \(Q\), fuera de ella | esfera de radio \(r\) | \(E = k_e\dfrac{Q}{r^2}\) (como si toda la carga estuviera en el centro) |
| Cable largo con \(\lambda\) C/m | cilindro de radio \(r\) | \(E = \dfrac{\lambda}{2\pi\varepsilon_0 r}\) (cae como \(\frac{1}{r}\), no \(\frac{1}{r^2}\)) |
| Placa grande con \(\sigma\) C/m² | «caja de pastillas» que la atraviesa | \(E = \dfrac{\sigma}{2\varepsilon_0}\) (¡no depende de la distancia!) |

**Deducción del cable**, para que veas lo corto que es: cilindro de radio \(r\) y largo \(\ell\). El campo sale radial, así que solo atraviesa la pared lateral, de área \(2\pi r\ell\). Carga encerrada: \(\lambda\ell\). Gauss: \(E\cdot 2\pi r\ell = \frac{\lambda\ell}{\varepsilon_0} \Rightarrow E = \frac{\lambda}{2\pi\varepsilon_0 r}\).

**Dos placas con cargas opuestas** (un condensador): entre ellas los campos de ambas se suman, \(E = \frac{\sigma}{\varepsilon_0}\); afuera se cancelan. Es el campo uniforme que usaste en el Taller 0.

![Las tres superficies gaussianas clásicas: esfera para carga esférica, cilindro para cable largo y caja cilíndrica para plano](/content/figures/eng-editorial/em-m1-gauss-tres-simetrias.svg)

#### Ejemplos

> **Error común:** aplicar Gauss a una distribución sin simetría (por ejemplo, un cubo cargado) y sacar \(E\) de la integral. La ley sigue siendo cierta, pero el campo no es constante sobre la superficie y no se puede despejar así.

#### Comprueba que funciona

Una placa grande tiene \(\sigma = 3\ \mu\text{C/m}^2\). ¿Cuánto vale el campo a 1 cm? ¿Y a 5 cm?

<details>
<summary>Ver solución</summary>

\(E = \frac{3\times 10^{-6}}{2\cdot 8{,}854\times 10^{-12}} \approx 1{,}69\times 10^{5}\ \text{N/C}\) a **ambas** distancias: una placa infinita produce un campo uniforme.

</details>

### Tema 4: Conductores en equilibrio electrostático · Aplicación · 35 min

#### Explicación

> 📖 Serway 2.4 (PDF 55–57). Estudia el **Ejemplo 24.7** (esfera dentro de un cascarón).

**Para qué sirve:** explica los blindajes de cables coaxiales, por qué un ascensor o un carro protegen de un rayo, y por qué las cargas se acumulan en las puntas (pararrayos).

**Las cuatro propiedades de un conductor en equilibrio (cargas quietas):**

1. **El campo dentro es cero.** Si no lo fuera, los electrones libres se moverían, y no estarían en equilibrio.
2. **Toda la carga en exceso está en la superficie.** Aplica Gauss a una superficie justo debajo de la superficie: \(E = 0\) ahí, así que la carga encerrada es cero.
3. **Justo afuera, el campo es perpendicular a la superficie** y vale \(\frac{\sigma}{\varepsilon_0}\).
4. **La carga se concentra donde la superficie es más curva** (en las puntas), y ahí el campo es más intenso.

**La jaula de Faraday:** una caja metálica cerrada, aunque reciba un campo externo, tiene campo cero adentro. Por eso los cables coaxiales llevan una malla y los equipos sensibles van en cajas metálicas.

![Conductor en equilibrio electrostático: campo nulo en el interior, carga en la superficie y líneas perpendiculares](/content/figures/eng-editorial/em-m1-conductor-equilibrio.svg)

#### Ejemplos

> **Error común:** pensar que el campo dentro de un conductor es cero **siempre**. Solo en **equilibrio**. Cuando circula corriente (Capítulo 4) sí hay campo dentro del metal: es lo que empuja a los electrones.

#### Comprueba que funciona

Una esfera metálica hueca tiene \(+8\ \text{nC}\). ¿Cuánto campo hay en su centro?

<details>
<summary>Ver solución</summary>

**Cero.** Toda la carga está en la superficie exterior y el campo dentro del conductor (y en el hueco sin cargas) es nulo.

</details>

## Taller 1: Gauss contra la fuerza bruta

> **Qué vas a resolver:** el campo de un cable cargado a 10 cm, calculado de dos maneras: sumando con Python el aporte de cientos de miles de trocitos (lo que harías sin Gauss, como en el Capítulo 0) y con la fórmula de Gauss en una línea. Después, el campo dentro, en la superficie y fuera de una esfera conductora.
> **Tiempo:** 45 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: Gauss en una esfera, un cable y una placa (Pestaña 2)](/visuals/temas/ingenieria/fisica-em-lab.html#gauss)

### Paso 1. Con Gauss (a mano)

Cable con \(\lambda = 2\ \mu\text{C/m}\), punto a \(r = 0{,}1\ \text{m}\):

\[
E = \frac{\lambda}{2\pi\varepsilon_0 r} = \frac{2\times 10^{-6}}{2\pi(8{,}854\times 10^{-12})(0{,}1)} \approx 3{,}595\times 10^{5}\ \text{N/C}
\]

### Paso 2. Por fuerza bruta (planteo)

Parte el cable, de largo \(L\), en \(N\) trocitos de carga \(dq = \frac{\lambda L}{N}\). Cada uno, a una altura \(z\), está a distancia \(\sqrt{r^2 + z^2}\) del punto. Por simetría solo sobrevive la componente perpendicular al cable, que es la del campo puntual multiplicada por \(\frac{r}{\sqrt{r^2 + z^2}}\):

\[
E \approx \sum k_e\,\frac{dq\;r}{(r^2 + z^2)^{3/2}}
\]

Gauss supone un cable **infinito**; aquí verás qué tan largo tiene que ser uno real para que la fórmula valga.

### Paso 3. Esfera conductora (a mano)

Esfera de radio \(R = 0{,}1\ \text{m}\) con \(Q = 5\ \text{nC}\):
- Dentro (\(r = 0{,}05\)): **0**.
- En la superficie: \(k_e\frac{Q}{R^2} = 8{,}99\times 10^{9}\cdot\frac{5\times 10^{-9}}{0{,}01} \approx 4495\ \text{N/C}\).
- A \(r = 0{,}2\): la cuarta parte, \(\approx 1124\ \text{N/C}\).

### Paso 4. Comprueba con Python

**Archivo:** `taller1.py`

```python
import numpy as np

e0 = 8.854e-12
k = 1 / (4 * np.pi * e0)
lam, r = 2e-6, 0.10

E_gauss = lam / (2 * np.pi * e0 * r)
for L, N in [(1, 2000), (5, 20000), (20, 200000)]:
    z = np.linspace(-L / 2, L / 2, N)
    dq = lam * L / N
    E_suma = np.sum(k * dq * r / (r**2 + z**2) ** 1.5)
    print(f"alambre de {L:>2} m en {N:>6} trozos: E = {E_suma:.4e} N/C ({E_suma / E_gauss * 100:.2f} % de Gauss)")
print(f"ley de Gauss (alambre infinito): E = {E_gauss:.4e} N/C")

Q, R = 5e-9, 0.10
for rr in [0.05, 0.10, 0.20, 0.40]:
    E = 0 if rr < R else k * Q / rr**2
    print(f"esfera conductora, r = {rr:.2f} m: E = {E:.1f} N/C")
```

```bash
python3 taller1.py
```

**Salida real:**
```text
alambre de  1 m en   2000 trozos: E = 3.5236e+05 N/C (98.01 % de Gauss)
alambre de  5 m en  20000 trozos: E = 3.5920e+05 N/C (99.92 % de Gauss)
alambre de 20 m en 200000 trozos: E = 3.5949e+05 N/C (99.99 % de Gauss)
ley de Gauss (alambre infinito): E = 3.5951e+05 N/C
esfera conductora, r = 0.05 m: E = 0.0 N/C
esfera conductora, r = 0.10 m: E = 4493.9 N/C
esfera conductora, r = 0.20 m: E = 1123.5 N/C
esfera conductora, r = 0.40 m: E = 280.9 N/C
```

**Lectura:** un cable de solo 1 m ya da el 98 % del valor de Gauss a 10 cm, y uno de 5 m, el 99,9 %. Para un punto cercano, el cable «parece infinito». Es lo que justifica usar estas fórmulas en problemas reales. La esfera muestra el salto: cero adentro, máximo en la superficie y decayendo como \(\frac{1}{r^2}\) afuera.

### El resultado en una gráfica

![El campo del cable de un metro se separa de la recta de Gauss desde unos 30 centímetros](./figures/m1-cable.png)

Cerca, todos los cables parecen infinitos. El de 1 m se separa de Gauss cuando la distancia ya es parecida a su propio largo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| La suma da justo la mitad | Sumaste solo un lado del cable | Los trocitos van de \(-\frac{L}{2}\) a \(+\frac{L}{2}\). |
| La suma da un valor enorme | Olvidaste el factor \(\frac{r}{\sqrt{r^2 + z^2}}\) | Solo se suma la componente perpendicular; las paralelas se cancelan por simetría. |
| Campo de la esfera en \(r = 0{,}05\) no nulo | Usaste la fórmula exterior adentro | Dentro de un conductor en equilibrio, \(E = 0\). |

### Retos para afianzar

1. Calcula a qué distancia del cable el campo baja a la mitad del valor a 10 cm. ¿Por qué no es \(10\sqrt{2}\) cm, como sería para una carga puntual?
2. Modifica el script para un cable de 1 m y mide el campo a 50 cm. ¿Sigue valiendo Gauss? Explica.
3. ¿Cuánta carga debe tener la esfera para que el campo en su superficie llegue a \(3\times 10^{6}\ \text{N/C}\) (el aire se ioniza y salta una chispa)?

<details>
<summary>Ver las respuestas</summary>

1. A 20 cm. El campo de un cable cae como \(\frac1r\): para la mitad, el doble de distancia. El de una carga puntual cae como \(\frac{1}{r^2}\), y por eso ahí basta con \(\sqrt2\).
2. Da \(5{,}09\times10^4\) N/C, el 70,7 % de lo que predice Gauss (\(7{,}19\times10^4\)). A 50 cm, un cable de 1 m ya no parece infinito: se notan sus extremos.
3. \(Q = \frac{ER^2}{k_e} = \frac{3\times10^6\cdot0{,}01}{8{,}99\times10^9} = 3{,}34\ \mu\text{C}\). Parece poquísimo, y es lo máximo que esa esfera aguanta en aire.

</details>

## Problemas de tu libro

Los problemas de este capítulo empiezan en la **página 60 del PDF**; las respuestas de los impares, desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 24.1 Flujo eléctrico | 1–2 | 1 |
| 24.2 Ley de Gauss | 3–22 | 3, 5, 9, 13 |
| 24.3 Aplicaciones de Gauss | 23–29 | 23, 25, 27 |
| 24.4 Conductores en equilibrio | 30–39 | 31, 33, 35 |
| Problemas adicionales | 40–54 | 41, 43 |
| Problemas de desafío | 55–66 | cuando termines el curso |

## Autoevaluación del capítulo

```practica
id: em-gauss
pregunta: Flujo eléctrico por una superficie cerrada que encierra \(Q=8{,}85\ \text{nC}\): \(\Phi=Q/\varepsilon_0\) con \(\varepsilon_0=8{,}85\times10^{-12}\). ¿Cuánto (N·m²/C)?
respuesta: 1000
unidad: 
tolerancia: 3%
pista: \(\Phi=Q_{enc}/\varepsilon_0\); solo depende de la carga encerrada.
solucion: \(8{,}85\times10^{-9}/8{,}85\times10^{-12}=1000\).
paso: \(8{,}85\times10^{-9}/8{,}85\times10^{-12}=1000\).
paso: Resultado comprobado: 1000.
```
```practica
id: fem1-conductor
pregunta: En equilibrio electrostático, ¿cuánto vale el campo eléctrico en el interior del material de un conductor sólido?
respuesta: 0
unidad: N/C
tolerancia: 0
pista: Si hubiera campo dentro, las cargas libres seguirían moviéndose.
paso: En equilibrio no hay corriente neta dentro del conductor.
paso: Por tanto E = 0 en el interior y toda carga neta reside en la superficie.
```

# Módulo 3: Capacitancia y materiales dieléctricos

Un **capacitor** (o condensador) son dos conductores separados por un aislante: guarda carga y energía en el campo eléctrico que hay entre ellos. Está en todas partes: filtra la tensión de una fuente, guarda el flash de una cámara, sostiene la memoria RAM y marca el tiempo en los circuitos RC.

En este capítulo aprendes a calcular su capacitancia, a combinarlos y a calcular la energía que guardan, y ves por qué un dieléctrico aumenta la capacitancia. Al final aparece la ley \(i = C\,\frac{dv}{dt}\) que usarás toda la carrera. Cierra con el **Taller 3**: diseñar un capacitor de placas y elegir su dieléctrico.

> 📖 **Lee en tu libro:** Serway, capítulo 4 (en el PDF, capítulo 26), secciones 4.1 a 4.7, páginas 89–119 del índice (**PDF 97–127**).

**Vienes de:** [Módulo 2: Potencial eléctrico](/curso/fisica-em/2).

**Sigues con:** [Módulo 4: Corriente, resistencia y circuitos de corriente directa](/curso/fisica-em/4).

## Aprende construyendo

### Tema 1: Qué es la capacitancia y cómo se calcula · Aplicación · 40 min

#### Explicación

> 📖 Serway 4.1 y 4.2 (PDF 97–102). Estudia los **Ejemplos 26.1** (capacitor cilíndrico) y **26.2** (esférico).

**Definición.** Si las placas tienen cargas \(+Q\) y \(-Q\) y entre ellas hay una diferencia de potencial \(\Delta V\):

\[
\boxed{C = \frac{Q}{\Delta V}} \qquad \text{unidad: faradio, } 1\ \text{F} = 1\ \text{C/V}
\]

Un faradio es enorme; en la práctica verás µF, nF y pF.

**Lo que dice:** la capacitancia es «cuánta carga cabe por cada voltio». Depende **solo de la geometría** y del material entre placas, no de la carga ni de la tensión (si duplicas \(\Delta V\), se duplica \(Q\) y el cociente no cambia).

**Capacitor de placas paralelas** (el modelo que más usarás). Con el campo entre placas del Capítulo 1, \(E = \frac{\sigma}{\varepsilon_0} = \frac{Q}{\varepsilon_0 A}\), y \(\Delta V = Ed\):

\[
C = \frac{Q}{\Delta V} = \frac{Q}{\frac{Q}{\varepsilon_0 A}d} \;\Rightarrow\; \boxed{C = \frac{\varepsilon_0 A}{d}}
\]

Más área → más capacitancia; más separación → menos. Por eso los capacitores grandes enrollan láminas muy finas, muy juntas.

![Capacitancia C = Q/ΔV en las tres geometrías clásicas: placas paralelas, cilíndrico y esférico](/content/figures/eng-editorial/em-m3-capacitor-geometrias.svg)

#### Ejemplos

> **Error común:** pensar que un capacitor descargado «no tiene capacitancia». La capacitancia es una propiedad de la forma, como el volumen de una botella vacía.

#### Comprueba que funciona

Dos placas de 2 cm × 2 cm separadas 0,1 mm, en aire. ¿Capacitancia?

<details>
<summary>Ver solución</summary>

\(C = \frac{8{,}854\times 10^{-12}\cdot 4\times 10^{-4}}{10^{-4}} \approx 35{,}4\ \text{pF}\).

</details>

### Tema 2: Capacitores en serie y en paralelo · Aplicación · 40 min

#### Explicación

> 📖 Serway 4.3 (PDF 102–106). Estudia el **Ejemplo 26.3** (capacitancia equivalente).

**En paralelo:** comparten la misma tensión; las cargas se suman. Es como juntar las áreas de las placas:

\[
C_{\text{eq}} = C_1 + C_2 + \cdots
\]

**En serie:** comparten la misma carga; las tensiones se suman. Es como separar más las placas:

\[
\frac{1}{C_{\text{eq}}} = \frac{1}{C_1} + \frac{1}{C_2} + \cdots
\]

¡Exactamente al revés que las resistencias! La regla «producto sobre suma» del Taller 0 de Matemáticas Base sirve aquí para capacitores **en serie**.

![Comparación de capacitores en paralelo (misma tensión, Ceq = C1+C2) y en serie (misma carga, 1/Ceq = 1/C1+1/C2)](/content/figures/eng-editorial/em-m3-capacitores-serie-paralelo.svg)

#### Ejemplos

**Ejemplo.** \(10\ \mu\text{F}\) y \(15\ \mu\text{F}\): en paralelo \(25\ \mu\text{F}\); en serie \(\frac{10\cdot 15}{25} = 6\ \mu\text{F}\) (menor que la más pequeña).

**Procedimiento para circuitos mixtos:** reduce de adentro hacia afuera, como con resistencias, cuidando qué regla toca en cada paso.

> **Error común:** usar las reglas de las resistencias. Para capacitores, **paralelo suma** y **serie usa inversos**.

#### Comprueba que funciona

\((10\ \mu\text{F} \parallel 5\ \mu\text{F})\) en serie con \(15\ \mu\text{F}\).

<details>
<summary>Ver solución</summary>

Paralelo: \(15\ \mu\text{F}\). Dos de 15 en serie: \(7{,}5\ \mu\text{F}\).

</details>

### Tema 3: Energía almacenada · Aplicación · 35 min

#### Explicación

> 📖 Serway 4.4 (PDF 106–110). Estudia los **Ejemplos 26.4** y **26.5** (energía antes y después de reconectar).

**Por qué sale \(\frac{1}{2}\).** Cargar el capacitor es llevar carga de una placa a otra contra una tensión que va **creciendo** desde 0 hasta \(\Delta V\). El trabajo es la integral \(\int_0^Q\frac{q}{C}\,dq = \frac{Q^2}{2C}\): la tensión promedio durante la carga es la mitad de la final.

\[
\boxed{U = \frac{Q^2}{2C} = \frac{1}{2}C(\Delta V)^2 = \frac{1}{2}Q\,\Delta V}
\]

**Dónde está la energía:** en el **campo** entre las placas. Por unidad de volumen, \(u_E = \frac{1}{2}\varepsilon_0E^2\). Esta idea (la energía vive en los campos) reaparece con las bobinas y con las ondas electromagnéticas.

**La ley del capacitor en circuitos.** Derivando \(Q = Cv\) respecto al tiempo: \(\frac{dQ}{dt} = C\frac{dv}{dt}\), es decir,

\[
\boxed{i = C\,\frac{dv}{dt}}
\]

Consecuencia práctica: la tensión de un capacitor **no puede saltar** de golpe (haría falta corriente infinita). Es lo que viste en el Taller 0 de Cálculo.

![Gráfica lineal ΔV frente a q mostrando el área triangular igual a la energía almacenada U = ½ Q ΔV](/content/figures/eng-editorial/em-m3-energia-capacitor-area.svg)

#### Ejemplos

> **Error común:** olvidar el \(\frac{1}{2}\). La energía guardada es la **mitad** de \(Q\Delta V\).

#### Comprueba que funciona

El flash de una cámara usa \(150\ \mu\text{F}\) a 300 V. ¿Cuánta energía libera?

<details>
<summary>Ver solución</summary>

\(U = \frac{1}{2}(150\times 10^{-6})(300)^2 = 6{,}75\ \text{J}\), soltados en una fracción de milisegundo.

</details>

### Tema 4: Dieléctricos · Aplicación · 35 min

#### Explicación

> 📖 Serway 4.5 a 4.7 (PDF 110–119). Mira la tabla de constantes dieléctricas y rigideces de la sección 4.5.

**Qué hace un dieléctrico.** Al llenar el espacio entre placas con un aislante, sus moléculas se orientan (se **polarizan**) y crean un campo propio que se opone al de las placas. El campo neto baja; para la misma carga hay menos tensión; la capacitancia **sube**:

\[
C = \kappa\,C_0 = \kappa\frac{\varepsilon_0 A}{d}
\]

\(\kappa\) es la **constante dieléctrica**: 1 en vacío, ≈ 3,2 en Mylar, ≈ 3,7 en papel, ≈ 80 en agua.

**Rigidez dieléctrica:** el campo máximo antes de que el aislante se perfore y salte una chispa. Aire: ≈ \(3\times 10^{6}\ \text{V/m}\). Fija la **tensión máxima** del capacitor: \(V_{\max} = E_{\max}\,d\). Por eso un capacitor siempre trae dos valores impresos: capacitancia **y tensión**.

![Efecto de un dieléctrico entre placas: los dipolos inducidos crean un campo opuesto reduciendo E en factor κ y multiplicando C por κ](/content/figures/eng-editorial/em-m3-dielectrico-polarizacion.svg)

#### Ejemplos

> **Error común:** creer que el dieléctrico solo sirve para aislar. Su función principal es aumentar \(C\) y la tensión que soporta.

#### Comprueba que funciona

Un capacitor de 100 pF en aire se llena de Mylar (\(\kappa = 3{,}2\)). ¿Nueva capacitancia?

<details>
<summary>Ver solución</summary>

\(320\ \text{pF}\).

</details>

## Taller 3: Diseña un capacitor de placas y elige su dieléctrico

> **Qué vas a resolver:** la capacitancia de dos placas de 10 cm × 10 cm separadas 1 mm, cómo cambia con tres materiales, la tensión máxima que soporta cada uno y la energía que guarda a 12 V. Después reduces dos combinaciones de capacitores.
> **Tiempo:** 45 min · **Probado con:** Python 3. Las salidas son reales.

[Laboratorio interactivo: capacitor de placas (Pestaña 4)](/visuals/temas/ingenieria/fisica-em-lab.html#capacitor)

### Paso 1. Capacitancia en aire (a mano)

\(A = 0{,}1\times 0{,}1 = 0{,}01\ \text{m}^2\), \(d = 10^{-3}\ \text{m}\):

\[
C_0 = \frac{8{,}854\times 10^{-12}\cdot 0{,}01}{10^{-3}} = 8{,}854\times 10^{-11}\ \text{F} \approx 88{,}5\ \text{pF}
\]

Fíjate en lo pequeña que es: dos placas del tamaño de una mano dan menos de una décima de nanofaradio. Los capacitores de µF necesitan áreas enormes enrolladas y separaciones de micrómetros.

### Paso 2. Tres dieléctricos (a mano)

| Material | \(\kappa\) | Rigidez (V/m) | \(C\) | \(V_{\max} = E_{\max}d\) |
|---|---|---|---|---|
| aire | 1,00059 | \(3\times 10^{6}\) | 88,6 pF | 3000 V |
| Mylar | 3,2 | \(7\times 10^{6}\) | 283 pF | 7000 V |
| papel | 3,7 | \(16\times 10^{6}\) | 328 pF | 16 000 V |

El papel mejora **las dos cosas** a la vez: más capacitancia y más tensión soportada.

### Paso 3. Energía a 12 V (a mano)

Con Mylar: \(U = \frac{1}{2}(283\times 10^{-12})(12)^2 \approx 20{,}4\ \text{nJ}\).

### Paso 4. Combinaciones (a mano)

- \(10\ \mu\text{F}\) y \(15\ \mu\text{F}\): paralelo 25, serie 6.
- \((10 \parallel 5)\) en serie con 15: \(15\) en serie con \(15\) = 7,5 µF.

### Paso 5. Comprueba con Python

**Archivo:** `taller3.py`

```python
e0 = 8.854e-12
A, d = 0.10 * 0.10, 1e-3

C0 = e0 * A / d
print(f"placas en aire: C = {C0 * 1e12:.1f} pF")
for nombre, kappa, rigidez in [("aire", 1.00059, 3e6), ("Mylar", 3.2, 7e6), ("papel", 3.7, 16e6)]:
    C = kappa * C0
    print(f"{nombre:>6}: C = {C * 1e12:6.1f} pF   V máx = {rigidez * d:7.0f} V   U a 12 V = {0.5 * C * 12**2 * 1e9:.2f} nJ")

serie = lambda *cs: 1 / sum(1 / c for c in cs)
print(f"10 µF y 15 µF en serie = {serie(10, 15):.1f} µF; en paralelo = {10 + 15} µF")
print(f"(10 µF ∥ 5 µF) en serie con 15 µF = {serie(10 + 5, 15):.1f} µF")
```

```bash
python3 taller3.py
```

**Salida real:**
```text
placas en aire: C = 88.5 pF
  aire: C =   88.6 pF   V máx =    3000 V   U a 12 V = 6.38 nJ
 Mylar: C =  283.3 pF   V máx =    7000 V   U a 12 V = 20.40 nJ
 papel: C =  327.6 pF   V máx =   16000 V   U a 12 V = 23.59 nJ
10 µF y 15 µF en serie = 6.0 µF; en paralelo = 25 µF
(10 µF ∥ 5 µF) en serie con 15 µF = 7.5 µF
```

### El resultado en una gráfica

![Al acercar las placas la capacitancia sube y la tensión máxima baja](./figures/m3-separacion.png)

No puedes tener las dos cosas: acercar las placas da más capacitancia y menos tensión soportada. Por eso en un capacitor siempre se compran **dos** números.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(C\) da \(885\ \text{nF}\) | Usaste el área en cm² | Pasa a m²: 100 cm² = 0,01 m². |
| \(V_{\max}\) de \(3\times 10^{6}\ \text{V}\) | Usaste \(d\) en mm | \(d = 10^{-3}\ \text{m}\). |
| Serie de 10 y 15 da 25 | Aplicaste la regla de resistencias | En capacitores, serie usa inversos. |
| Energía 40,8 nJ | Olvidaste el \(\frac{1}{2}\) | \(U = \frac{1}{2}CV^2\). |

### Retos para afianzar

1. ¿Qué separación necesitas, en aire, para llegar a 1 nF con las mismas placas? ¿Qué tensión soportaría?
2. Un capacitor de 1 µF cargado a 50 V se conecta a otro de 1 µF descargado (Ejemplo 26.5 del libro). Calcula la tensión final y la energía antes y después. ¿Dónde fue la energía que falta?
3. Calcula la densidad de energía \(u_E = \frac{1}{2}\varepsilon_0E^2\) en el capacitor de aire a su tensión máxima y multiplícala por el volumen entre placas. ¿Coincide con \(\frac{1}{2}CV_{\max}^2\)?

<details>
<summary>Ver las respuestas</summary>

1. \(d = \frac{\varepsilon_0A}{C} = \frac{8{,}854\times10^{-14}}{10^{-9}} = 0{,}0885\) mm. Soportaría \(3\times10^6\cdot8{,}85\times10^{-5} = 266\) V. Ganas capacitancia y pierdes tensión.
2. La carga, 50 µC, se reparte: 25 V en cada uno. Antes había 1,25 mJ y después \(2\cdot\frac12\cdot10^{-6}\cdot25^2 = 0{,}625\) mJ. La mitad se fue en calor en los cables y en la chispa, sin importar qué tan pequeña sea su resistencia.
3. \(u_E = \frac12\cdot8{,}854\times10^{-12}(3\times10^6)^2 = 39{,}8\) J/m³. Por \(10^{-5}\) m³ da 0,398 mJ. Y \(\frac12\cdot88{,}5\text{ pF}\cdot3000^2 = 0{,}398\) mJ. Coinciden: la energía está **en el campo**.

</details>

## Problemas de tu libro

Empiezan en la **página 121 del PDF**; respuestas de los impares desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 26.1 Definición de capacitancia | 1–3 | 1, 3 |
| 26.2 Cálculo de la capacitancia | 4–5 | 5 |
| 26.3 Combinaciones | 6–30 | 7, 9, 11, 15, 19 |
| 26.4 Energía almacenada | 31–41 | 31, 33, 35 |
| 26.5 Dieléctricos | 42–44 | 43 |
| 26.6 Dipolo en un campo | 45–52 | 47 |
| 26.7 Descripción atómica | 53 | — |
| Problemas adicionales | 54–71 | 55, 57 |
| Problemas de desafío | 72–75 | cuando termines el curso |

## Autoevaluación del capítulo

```practica
id: em-carga
pregunta: Un capacitor \(C=2\ \mu\text{F}\) a \(V=10\ \text{V}\). ¿Carga almacenada \(Q\) en \(\mu\text{C}\)?
respuesta: 20
unidad: µC
tolerancia: 1%
pista: \(Q=CV\).
solucion: \(2\ \mu\text{F}\cdot10\ \text{V}=20\ \mu\text{C}\).
paso: \(2\ \mu\text{F}\cdot10\ \text{V}=20\ \mu\text{C}\).
paso: Resultado comprobado: 20.
```

```practica
id: em-energia-c
pregunta: Energía en ese capacitor: \(E=\tfrac12 CV^2\). ¿Cuánto (en \(10^{-4}\ \text{J}\), escribe 1)?
respuesta: 1
unidad: 
tolerancia: 5%
pista: \(E=\tfrac12 CV^2=\tfrac12(2\times10^{-6})(100)\).
solucion: \(=1\times10^{-4}\ \text{J}\).
paso: \(=1\times10^{-4}\ \text{J}\).
paso: Resultado comprobado: 1.
```

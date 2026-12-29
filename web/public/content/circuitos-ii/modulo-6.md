# Módulo 6: Taller integrador de Circuitos AC y Potencia

**Objetivo:** Integrar fasores, corrección del factor de potencia, trifásica y respuesta en frecuencia en un diseño completo.

#### Problema de apertura
Una planta industrial opera con factor de potencia 0.72 inductivo y sufre penalización eléctrica. ¿Qué banco de capacitores en paralelo corrige el FP a 0.95?

#### Marco teórico y modelo mental
La potencia activa \(P\) realiza trabajo útil; la reactiva \(Q\) oscila entre fuente y carga aumentando la corriente y pérdidas en cables. Añadir capacitores aporta \(Q_C < 0\) reduciendo \(S\).

**Vienes de:** [Módulo 5: Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos](/curso/circuitos-ii/5).

### Antes de empezar: qué une este proyecto

Aquí usas los cinco módulos en un caso que un técnico electricista resuelve en la vida real: una empresa que paga penalización por energía reactiva. Vas a medir, calcular el banco de capacitores, elegir uno que exista en el comercio y comprobar que no cause un problema nuevo.

| Dato que te dan | Módulo de donde sale lo que haces con él |
|---|---|
| Potencia y factor de potencia | 3 |
| Red trifásica de 440 V | 4 |
| Transformador con inductancia propia | 5 (resonancia) |

### Tema 1: Corrección del factor de potencia e integración AC · Experto · 2,5 h

#### Explicación

![Triángulo de potencias antes y después de conectar un banco de capacitores Qc en paralelo: P constante, Q disminuye y S baja](/content/figures/eng-editorial/c2-m6-correccion-fp.svg)

Corregir el factor de potencia añade un banco de capacitores en paralelo para compensar parte de la potencia reactiva inductiva sin alterar la potencia activa \(P\).

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso**

Carga de \(P = 10\,\text{kW}\) a \(220\,\text{V}_{\text{rms}}\), \(60\,\text{Hz}\), \(\text{FP}_1 = 0.8\) inductivo; llevar a \(\text{FP}_2 = 0.95\).
- **Paso 1:** \(Q_1 = P\tan(\arccos 0.8) = 10(0.75) = 7.5\,\text{kVAR}\).
- **Paso 2:** \(Q_2 = 10\tan(\arccos 0.95) \approx 3.29\,\text{kVAR}\).
- **Paso 3:** \(Q_C = Q_1 - Q_2 = 4.21\,\text{kVAR} \implies C = \frac{Q_C}{\omega V^2} \approx \mathbf{231\,\mu\text{F}}\).


#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Al corregir el FP de 0.8 a 0.95 manteniendo constante \(P\), ¿sube o baja la corriente tomada de la red?

<details>
<summary>Comprobar predicción</summary>

**Baja**, porque \(I = S / V\) y \(S = P / \text{FP}\) disminuye al subir el factor de potencia.

</details>

**Detecta el error**

Un técnico conectó el banco de capacitores **en serie** con el motor para corregir el factor de potencia. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

En serie, la corriente del motor pasa por el banco y la tensión se reparte entre los dos: el motor ya no recibe su tensión nominal, y puede haber sobretensión por resonancia. En **paralelo** el motor sigue igual, y el banco solo entrega los reactivos que antes traía la red.

</details>

### Tema 2: Comprobar la respuesta en frecuencia con ngspice · Experto · 40 min

#### Explicación

![Flujo de verificación en ngspice: netlist del circuito, análisis .ac dec en frecuencia y contraste con el cálculo manual de Bode](/content/figures/eng-editorial/c2-m6-flujo-ngspice.svg)

**Para qué sirve:** ver el diagrama de Bode de un circuito sin instrumentos y confirmar la frecuencia de corte calculada.

**Netlist.** La fuente `AC 1` hace que la salida sea directamente la ganancia. Guarda como `rc.cir`:

```text
Filtro RC
V1 in 0 AC 1
R1 in out 10k
C1 out 0 10n
.control
ac dec 20 10 100k
meas ac fc when vdb(out)=-3.0103
.endc
.end
```

#### Ejemplos

**Ejemplo resuelto.** Con `ngspice -b rc.cir` sale:

```salida
fc                  =  1.591563e+03
```

El cálculo da \(f_c = 1/(2\pi RC) = 1591{,}55\) Hz. ✓

**Cómo leer la orden.** `ac dec 20 10 100k` recorre de 10 Hz a 100 kHz con 20 puntos por década, y `vdb` es la salida en decibeles.

> **Error común:** olvidar `AC 1` en la fuente. Todas las salidas quedan en cero.

#### Comprueba que funciona

Si cambias `C1` a `100n`, ¿dónde queda el corte?

<details>
<summary>Ver solución</summary>

Diez veces más abajo: unos 159 Hz.

</details>

## Taller 6: Quitarle la multa a una fábrica

> **Qué vas a resolver:** 150 kW trifásicos, 440 V, 60 Hz, fp de 0.72. La empresa cobra si baja de 0.9. Diseñas el banco para llegar a 0.95 y revisas que no resuene con la red.

### Paso 1. La reactiva

- Ahora: \(\tan(\arccos0.72) = 0.964\); \(Q_1 = 144.6\) kVAR.
- Meta: \(\tan(\arccos0.95) = 0.329\); \(Q_2 = 49.3\) kVAR.
- Banco: \(Q_C = 95.3\) kVAR. En el comercio hay de 100 kVAR.

### Paso 2. Lo que se gana

Corriente de línea \(I = \frac{P}{\sqrt3V_L\,\text{fp}}\): antes \(\frac{150\,000}{762.1\cdot0.72} = 273\) A. Con 100 kVAR queda \(Q = 44.6\), fp = 0.9585 e \(I = 205\) A. Las pérdidas en los cables dependen de \(I^2\): bajan 44 %.

### Paso 3. Los capacitores, en triángulo

Cada uno aporta 33.3 kVAR a 440 V:

\[
C = \frac{33\,333}{377\cdot440^2} = 457\ \mu\text{F por fase}
\]

En estrella recibirían 254 V y harían falta 3 veces más microfaradios. Por eso se usa Δ.

### Paso 4. El peligro: resonancia

El banco y la inductancia del transformador forman un circuito LC. El transformador es de 300 kVA con 5 % de impedancia: su potencia de cortocircuito es \(\frac{300}{0.05} = 6000\) kVA. La resonancia cae en \(60\sqrt{\frac{6000}{100}} = 465\) Hz, que es el armónico 7.7.

Los variadores de velocidad producen armónicos 5, 7, 11 y 13. El 7.7 está cerca del 7: hay que poner bobinas en serie con el banco. Quien solo calcula el factor de potencia se lleva la sorpresa después.

### Paso 5. Compruébalo

`taller6.py`

```python
import numpy as np

P, V, f, fp1, meta = 150e3, 440, 60, 0.72, 0.95
w = 2 * np.pi * f
Q = lambda fp: P * np.tan(np.arccos(fp))
I = lambda Q: np.hypot(P, Q) / (np.sqrt(3) * V)
print(f"banco necesario = {(Q(fp1) - Q(meta)) / 1000:.1f} kVAR")
Qc = 100e3
Qn = Q(fp1) - Qc
print(f"con 100 kVAR: fp = {P / np.hypot(P, Qn):.4f}   corriente {I(Q(fp1)):.0f} A -> {I(Qn):.0f} A   pérdidas en cables -{100 * (1 - (I(Qn) / I(Q(fp1))) ** 2):.0f} %")
print(f"C por fase: triángulo = {Qc / 3 / (w * V**2) * 1e6:.0f} µF   estrella = {Qc / 3 / (w * V**2 / 3) * 1e6:.0f} µF")
Scc = 300e3 / 0.05
for banco in (50e3, 100e3, 150e3):
    h = np.sqrt(Scc / banco)
    cerca = min((5, 7, 11, 13), key=lambda n: abs(n - h))
    print(f"banco de {banco / 1000:.0f} kVAR: resuena en el armónico {h:.1f} (el más cercano que existe: {cerca})")
print(f"en la noche, con 20 kW de carga y fp 0,72: Q = {(20e3 * np.tan(np.arccos(fp1)) - Qc) / 1000:.0f} kVAR")
```

```bash
python3 taller6.py
```

```salida
banco necesario = 95.3 kVAR
con 100 kVAR: fp = 0.9586   corriente 273 A -> 205 A   pérdidas en cables -44 %
C por fase: triángulo = 457 µF   estrella = 1370 µF
banco de 50 kVAR: resuena en el armónico 11.0 (el más cercano que existe: 11)
banco de 100 kVAR: resuena en el armónico 7.7 (el más cercano que existe: 7)
banco de 150 kVAR: resuena en el armónico 6.3 (el más cercano que existe: 7)
en la noche, con 20 kW de carga y fp 0,72: Q = -81 kVAR
```

La última línea muestra otro problema: de noche, con poca carga, el mismo banco **sobra** y la fábrica pasa a entregar reactiva, que también se penaliza. Por eso los bancos reales van por escalones que un controlador conecta y desconecta.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(Q_C = 34.5\) kVAR | Restaste factores de potencia | Se restan las **reactivas**: \(P(\tan\theta_1-\tan\theta_2)\). |
| 273 A con \(\sqrt3\) de más o de menos | Mezclaste línea y fase | \(P = \sqrt3\,V_LI_L\,\text{fp}\). |
| El banco hace saltar los fusibles | Resonancia con un armónico | Cambia el tamaño del banco o ponle bobinas en serie. |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Integración)**
Calcula \(Q_C\) para llevar una carga de \(5\,\text{kW}\) desde \(\text{FP}=0.7\) a \(\text{FP}=0.95\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(Q_1 = 5\tan(\arccos 0.7) \approx 5.10\,\text{kVAR}\), \(Q_2 = 5\tan(\arccos 0.95) \approx 1.64\,\text{kVAR}\). **Resultado:** \(Q_C = 3.46\,\text{kVAR}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

### Verificación autónoma y rutas de retorno
1. **Criterio 1:** ¿Calculo \(P, Q, S\) y FP sin confundir grados con radianes? — Si fallas, repasa Módulo 3.
2. **Criterio 2:** ¿Dimensiono el capacitor de compensación en paralelo? — Si fallas, repite el ejemplo.
3. **Criterio 3:** ¿Distingo impedancia en serie vs paralelo en AC? — Si fallas, repasa Módulo 2.

**Puente al siguiente módulo**
Con Circuitos I (DC) y Circuitos II (AC) dominados, estás listo para **[Electrónica I](/curso/electronica-i/0)** y **[Electrónica de Potencia](/curso/electronica-potencia/0)**.

## Autoevaluación del capítulo

```practica
id: ac-fp-corr
pregunta: Corregir el factor de potencia de 0,8 a 1 reduce la corriente de línea. Si la carga consume \(P=480\ \text{W}\) a 120 V, con \(fp=1\) la corriente es \(P/V\). ¿Cuánto (A)?
respuesta: 4
unidad: A
tolerancia: 1%
pista: Con \(fp=1\): \(I=P/V\).
solucion: \(480/120=4\ \text{A}\) (antes era 5 A con fp 0,8).
paso: \(480/120=4\ \text{A}\) (antes era 5 A con fp 0,8).
paso: Resultado comprobado: 4.
```

```practica
id: ac-q-carga
pregunta: Una carga industrial consume \(P=10\ \text{kW}\) con factor de potencia \(0.7\) en atraso. ¿Cuál es su potencia reactiva \(Q\) en kVAR?
respuesta: 10.2
unidad: kVAR
tolerancia: 3%
pista: \(Q=P\tan\theta\), con \(\theta=\arccos(0.7)\).
solucion: \(\theta=45.6^\circ\Rightarrow Q=10\cdot\tan 45.6^\circ=10.2\ \text{kVAR}\).
paso: \(\theta=45.6^\circ\Rightarrow Q=10\cdot\tan 45.6^\circ=10.2\ \text{kVAR}\).
paso: Resultado comprobado: 10.2.
```

```practica
id: ac-qc-correccion
pregunta: Para subir el factor de potencia de esa carga de \(10\ \text{kW}\) desde \(0.7\) hasta \(0.95\), ¿qué potencia reactiva capacitiva \(Q_C\) hay que instalar (kVAR)?
respuesta: 6.92
unidad: kVAR
tolerancia: 3%
pista: \(Q_C=P(\tan\theta_1-\tan\theta_2)\), con \(\theta_1=\arccos 0.7\) y \(\theta_2=\arccos 0.95\).
solucion: \(Q_C=10(\tan 45.6^\circ-\tan 18.2^\circ)=10(1.020-0.329)=6.92\ \text{kVAR}\).
paso: \(Q_C=10(\tan 45.6^\circ-\tan 18.2^\circ)=10(1.020-0.329)=6.92\ \text{kVAR}\).
paso: Resultado comprobado: 6.92.
```

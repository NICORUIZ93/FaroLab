# Módulo 6: Taller integrador de Circuitos AC y Potencia

**Objetivo:** Integrar fasores, corrección del factor de potencia, trifásica y respuesta en frecuencia en un diseño completo.

#### Problema de apertura
Una planta industrial opera con factor de potencia 0.72 inductivo y sufre penalización eléctrica. ¿Qué banco de capacitores en paralelo corrige el FP a 0.95?

#### Marco teórico y modelo mental
La potencia activa \(P\) realiza trabajo útil; la reactiva \(Q\) oscila entre fuente y carga aumentando la corriente y pérdidas en cables. Añadir capacitores aporta \(Q_C < 0\) reduciendo \(S\).

**Vienes de:** [Módulo 5: Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos](/curso/circuitos-ii/5).

### Tema 1: Corrección del factor de potencia e integración AC · Experto · 2,5 h

#### Procedimiento y ejemplo resuelto paso a paso

Carga de \(P = 10\,\text{kW}\) a \(220\,\text{V}_{\text{rms}}\), \(60\,\text{Hz}\), \(\text{FP}_1 = 0.8\) inductivo; llevar a \(\text{FP}_2 = 0.95\).
- **Paso 1:** \(Q_1 = P\tan(\arccos 0.8) = 10(0.75) = 7.5\,\text{kVAR}\).
- **Paso 2:** \(Q_2 = 10\tan(\arccos 0.95) \approx 3.29\,\text{kVAR}\).
- **Paso 3:** \(Q_C = Q_1 - Q_2 = 4.21\,\text{kVAR} \implies C = \frac{Q_C}{\omega V^2} \approx \mathbf{231\,\mu\text{F}}\).

#### Práctica guiada (predice antes de desplegar)
Al corregir el FP de 0.8 a 0.95 manteniendo constante \(P\), ¿sube o baja la corriente tomada de la red?

<details>
<summary>Comprobar predicción</summary>

**Baja**, porque \(I = S / V\) y \(S = P / \text{FP}\) disminuye al subir el factor de potencia.

</details>

#### Detecta el error
Un técnico conecta el banco de capacitores en serie con el motor cambiando la impedancia y tensión nominal de la carga.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Integración)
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

#### Puente al siguiente módulo
Con Circuitos I (DC) y Circuitos II (AC) dominados, estás listo para **Electrónica I** y **Máquinas Eléctricas**.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ac-fp-corr
pregunta: Corregir el factor de potencia de 0,8 a 1 reduce la corriente de línea. Si la carga consume \(P=480\ \text{W}\) a 120 V, con \(fp=1\) la corriente es \(P/V\). ¿Cuánto (A)?
respuesta: 4
unidad: A
tolerancia: 1%
pista: Con \(fp=1\): \(I=P/V\).
solucion: \(480/120=4\ \text{A}\) (antes era 5 A con fp 0,8).
```

```practica
id: ac-q-carga
pregunta: Una carga industrial consume \(P=10\ \text{kW}\) con factor de potencia \(0.7\) en atraso. ¿Cuál es su potencia reactiva \(Q\) en kVAR?
respuesta: 10.2
unidad: kVAR
tolerancia: 3%
pista: \(Q=P\tan\theta\), con \(\theta=\arccos(0.7)\).
solucion: \(\theta=45.6^\circ\Rightarrow Q=10\cdot\tan 45.6^\circ=10.2\ \text{kVAR}\).
```

```practica
id: ac-qc-correccion
pregunta: Para subir el factor de potencia de esa carga de \(10\ \text{kW}\) desde \(0.7\) hasta \(0.95\), ¿qué potencia reactiva capacitiva \(Q_C\) hay que instalar (kVAR)?
respuesta: 6.92
unidad: kVAR
tolerancia: 3%
pista: \(Q_C=P(\tan\theta_1-\tan\theta_2)\), con \(\theta_1=\arccos 0.7\) y \(\theta_2=\arccos 0.95\).
solucion: \(Q_C=10(\tan 45.6^\circ-\tan 18.2^\circ)=10(1.020-0.329)=6.92\ \text{kVAR}\).
```

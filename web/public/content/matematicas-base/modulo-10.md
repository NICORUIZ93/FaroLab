# Módulo 10: Integrador de admisión: problemas que encadenan todo

> **Objetivo del módulo:** cerrar Matemáticas Base al nivel que exige un examen de admisión a ingeniería: problemas que **encadenan varios temas a la vez** —álgebra, trigonometría, números complejos/fasores, exponenciales/logaritmos y cónicas— sin que te digan qué fórmula usar. Aquí no se aprende una técnica nueva: se aprende a **elegir y combinar** las que ya tienes bajo presión, que es justo lo que piden Cálculo, Circuitos y Control.

**Vienes de:** [Módulo 9: Geometría analítica: distancias, rectas y cónicas](/curso/matematicas-base/9).

**Al terminar podrás:**
- Atacar un problema de varios pasos decidiendo tú el camino, no siguiendo una receta.
- Pasar con soltura entre forma rectangular y polar de un número complejo (fasores).
- Combinar trigonometría con álgebra para resolver triángulos y senoides.
- Usar logaritmos (decibeles) y exponenciales (carga/descarga) en un mismo problema.

---

## Aprende construyendo

### Tema 1: Estrategia para un problema de varios pasos · Integración · 40 min

#### Explicación

**Para qué sirve.** En un examen no te dicen «usa la ley de cosenos». Te dan una situación y tú decides. La diferencia entre quien aprueba y quien no suele ser el **método de ataque**, no saber más fórmulas.

**El método en cuatro pasos:** (1) escribe lo que te dan y lo que piden, con unidades; (2) dibuja; (3) elige la herramienta que conecta dato con incógnita (¿triángulo? → leyes de seno/coseno; ¿algo que crece o decae? → exponencial; ¿proporción enorme? → logaritmo); (4) resuelve y **verifica el orden de magnitud**.

![Flujo en cuatro fases para resolver problemas matemáticos de varios pasos: traducir, elegir herramienta, ejecutar y verificar](/content/figures/math-editorial/mb-m10-estrategia-resolucion.svg)

#### Ejemplos

**Ejemplo encadenado.** Un triángulo tiene lados \(a=5\) y \(b=7\) con ángulo \(C=60°\) entre ellos. ¿Cuánto mide el tercer lado?

Dato + incógnita ⇒ dos lados y el ángulo entre ellos ⇒ **ley de cosenos**: \(c^2 = a^2+b^2-2ab\cos C = 25+49-2(5)(7)\cos 60° = 74-35 = 39\), así que \(c=\sqrt{39}\approx 6{,}24\). Verificación de magnitud: entre 7 y 2 (la diferencia y la suma), ✓.

#### Comprueba que funciona

Si el ángulo fuera \(90°\), ¿qué fórmula queda y cuánto da \(c\)? (Pista: \(\cos 90°=0\).)

### Tema 2: Números complejos y fasores: rectangular ↔ polar · Integración · 45 min

#### Explicación

**Para qué sirve.** En circuitos de alterna, cada tensión o corriente es un **fasor**: un número complejo. Sumar se hace fácil en forma rectangular \((a+bj)\); multiplicar y dividir, en forma polar \((r\angle\theta)\). Saber cambiar de una a otra es la destreza central.

**De rectangular a polar:** \(r=\sqrt{a^2+b^2}\), \(\theta=\arctan(b/a)\). Ejemplo: \(3+4j\) tiene \(r=\sqrt{9+16}=5\) y \(\theta=53{,}13°\), es decir \(5\angle53{,}13°\).

![Conversión entre forma rectangular a + jb y forma polar r∠θ de un número complejo o fasor en el plano complejo](/content/figures/math-editorial/mb-m10-fasores-rect-polar.svg)

#### Ejemplos

**Suma de fasores (en rectangular).** \(10\angle0° + 10\angle90° = (10+0j)+(0+10j)=10+10j\). Pasado a polar: \(r=\sqrt{200}\approx14{,}14\), \(\theta=45°\). Dos senoides de \(10\) desfasadas \(90°\) se suman en una de \(14{,}14\), no de \(20\): ese es el error clásico que este módulo te enseña a no cometer.

#### Comprueba que funciona

Convierte \(-1+2j\) a forma polar (ojo con el cuadrante).

### Tema 3: Exponenciales, logaritmos y cónicas en un mismo problema · Experto · 50 min

#### Explicación

**Para qué sirve.** Un decibelio es un logaritmo; una descarga de capacitor es una exponencial; la antena que enfoca la señal es una parábola. Un problema real los mezcla.

**Logaritmo (decibeles).** Una etapa amplifica \(100\) veces. En decibelios: \(20\log_{10}(100)=20\cdot2=40\ \text{dB}\). El log convierte «multiplicar por 100» en «sumar 40 dB».

**Exponencial (descarga).** Un capacitor descarga según \(v(t)=100\,e^{-t/\tau}\) con \(\tau=2\ \text{s}\). En \(t=4\ \text{s}\): \(v=100\,e^{-2}\approx13{,}53\ \text{V}\) (quedó ~13,5 %, coherente con «tras \(2\tau\) queda poco»).

![Integración de tres familias de curvas en ingeniería: descarga exponencial, escala logarítmica en decibelios y foco parabólico](/content/figures/math-editorial/mb-m10-exp-log-conicas.svg)

#### Ejemplos

**Cónica (parábola).** La antena \(y=x^2\) tiene su foco en el eje a altura \(1/4\) (de \(x^2=4py\) con \(4p=1\)): ahí va el receptor.

#### Comprueba que funciona

¿Cuántos dB son una ganancia de \(1000\)? ¿Y una atenuación a la mitad (ganancia \(0{,}5\))?

### Tema 4: Conteo: permutaciones y combinaciones · Experto · 45 min

#### Explicación

**Para qué sirve:** para contar casos sin listarlos: cuántos códigos admite un bus de 8 bits o de cuántas formas elegir un equipo. Es la base de la probabilidad.

**Principio de multiplicación.** Si una decisión tiene \(m\) opciones y otra independiente tiene \(n\), juntas dan \(m \cdot n\). Con 8 bits de 2 opciones cada uno: \(2^8 = 256\) códigos.

**Factorial.** \(n! = n\cdot(n-1)\cdots 2\cdot 1\), y por convenio \(0! = 1\). Ordenar \(n\) objetos distintos se puede de \(n!\) formas.

**Permutación (el orden importa):** \(P(n,k) = \dfrac{n!}{(n-k)!}\).

**Combinación (el orden no importa):** \(C(n,k) = \dfrac{n!}{k!\,(n-k)!}\).

**Por qué se divide entre \(k!\).** Cada grupo de \(k\) elementos aparece \(k!\) veces entre las permutaciones, una por cada orden posible. Dividir entre \(k!\) lo cuenta una sola vez.

![Árbol de decisión de conteo combinatorio según si importa el orden y si se permite repetición](/content/figures/math-editorial/mb-m10-conteo-permutaciones-combinaciones.svg)

#### Ejemplos

**Ejemplo resuelto.** Hay 10 sensores.

1. Elegir 3 y asignarlos a las posiciones A, B y C: el orden importa, \(P(10,3) = 10\cdot 9\cdot 8 = 720\).
2. Elegir 3 para revisarlos, sin posiciones: \(C(10,3) = \dfrac{720}{6} = 120\).

**Cómo decidir.** Intercambia dos de los elegidos. Si el resultado es distinto, es permutación; si es el mismo, combinación.

> **Error común:** usar \(C(n,k)\) para una clave. En una clave 12 y 21 son diferentes.

#### Comprueba que funciona

¿Cuántas claves de 4 dígitos sin repetir hay? ¿Cuántos grupos de 2 se forman con 6 personas?

<details>
<summary>Ver solución</summary>

Claves: \(10\cdot 9\cdot 8\cdot 7 = \mathbf{5040}\). Grupos: \(C(6,2) = \dfrac{6\cdot 5}{2} = \mathbf{15}\).

</details>

## Autoevaluación interactiva

Comprueba al instante antes del taller. Cada ejercicio trae pista y solución.

```practica
id: mbm10-coseno
pregunta: Triángulo con \(a=5\), \(b=7\) y ángulo \(C=60°\) entre ellos. ¿Cuánto mide el tercer lado \(c\)?
respuesta: 6.24
tolerancia: 2%
pista: Ley de cosenos: \(c^2=a^2+b^2-2ab\cos C\), con \(\cos 60°=0{,}5\).
solucion: \(c^2=25+49-35=39\Rightarrow c=\sqrt{39}=6{,}24\).
paso: \(c^2=25+49-35=39\Rightarrow c=\sqrt{39}=6{,}24\).
paso: Resultado comprobado: 6.24.
```

```practica
id: mbm10-fasor
pregunta: Suma de fasores \(10\angle0° + 10\angle90°\). ¿Cuál es la magnitud del resultado?
respuesta: 14.14
unidad: 
tolerancia: 2%
pista: Suma en rectangular \((10+0j)+(0+10j)\) y luego \(\sqrt{a^2+b^2}\).
solucion: \(10+10j\Rightarrow\sqrt{200}=14{,}14\) (no 20).
paso: \(10+10j\Rightarrow\sqrt{200}=14{,}14\) (no 20).
paso: Resultado comprobado: 14.14.
```

```practica
id: mbm10-db
pregunta: Una etapa amplifica 100 veces. ¿Cuántos decibelios son? \(20\log_{10}(\text{ganancia})\).
respuesta: 40
unidad: dB
pista: \(\log_{10}(100)=2\).
solucion: \(20\cdot2=40\ \text{dB}\).
paso: \(20\cdot2=40\ \text{dB}\).
paso: Resultado comprobado: 40.
```

```practica
id: mbm10-exp
pregunta: Capacitor \(v(t)=100\,e^{-t/\tau}\) con \(\tau=2\ \text{s}\). ¿Cuánto vale en \(t=4\ \text{s}\)?
respuesta: 13.53
unidad: V
tolerancia: 3%
pista: \(t=4,\ \tau=2\Rightarrow e^{-2}\).
solucion: \(100\,e^{-2}=13{,}53\ \text{V}\).
paso: \(100\,e^{-2}=13{,}53\ \text{V}\).
paso: Resultado comprobado: 13.53.
```

```practica
id: mbm10-log
pregunta: ¿Para qué valor de \(x\) se cumple \(2^x = 32\)?
respuesta: 5
pista: \(32=2^5\), o toma \(\log_2\).
solucion: \(x=\log_2 32 = 5\).
paso: \(x=\log_2 32 = 5\).
paso: Resultado comprobado: 5.
```

```practica
id: mbm10-polar
pregunta: El número complejo \(3+4j\) en forma polar tiene magnitud…
respuesta: 5
tolerancia: 1%
pista: \(\sqrt{a^2+b^2}\).
solucion: \(\sqrt{9+16}=5\) (ángulo \(53{,}13°\)).
paso: \(\sqrt{9+16}=5\) (ángulo \(53{,}13°\)).
paso: Resultado comprobado: 5.
```

## Taller 10: Un problema de admisión, de principio a fin

> **Qué vas a hacer:** resolver un problema compuesto como los de un examen de ingreso, encadenando tres temas. **Tiempo:** 50 min.

### Paso 1. El montaje

Una antena parabólica \(y=x^2\) (en metros) capta una señal. El receptor va en el foco. Un amplificador sube la señal \(100\) veces y la lleva por un cable cuya respuesta decae como \(v(t)=5\,e^{-t/\tau}\), \(\tau=2\ \text{ms}\). Dos sensores miden fasores \(10\angle0°\) y \(10\angle90°\).

### Paso 2. ¿Dónde va el receptor?

De \(x^2=4py\) con \(4p=1\): \(p=1/4\). El foco está en \((0,\ 0{,}25)\) m.

### Paso 3. ¿Cuánta ganancia en dB?

\(20\log_{10}(100)=40\ \text{dB}\).

### Paso 4. La señal combinada de los sensores

\(10\angle0°+10\angle90°=10+10j=14{,}14\angle45°\).

### Paso 5. El nivel tras \(2\tau\)

\(v(4\ \text{ms})=5\,e^{-2}=0{,}677\ \text{V}\): ~13,5 % del inicial.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Sumas fasores y te da 20 | Los sumaste como números reales | Suma en rectangular y saca \(\sqrt{a^2+b^2}\). |
| El foco te sale lejísimos | Confundiste \(4p\) con \(p\) | De \(x^2=4py\), \(p\) es un cuarto del coeficiente. |
| dB enormes | Usaste \(10\log\) en vez de \(20\log\) para amplitud | Para tensiones/amplitudes es \(20\log_{10}\). |

### Retos para afianzar

1. Repite el Paso 4 con \(10\angle0°+10\angle60°\). ¿Cambia mucho la magnitud?
2. ¿En qué instante la señal del cable cae a \(1\ \text{V}\)? (Despeja \(t\) con logaritmo.)
3. Si la parábola fuera \(y=2x^2\), ¿dónde queda el foco?

<details>
<summary>Ver las respuestas</summary>

1. \(10+(5+8{,}66j) = 15+8{,}66j = 17{,}32\angle30^\circ\). Sube de 14,14 a 17,32: un 22 % más, porque están más alineados. Con \(0^\circ\) de diferencia llegaría a 20.
2. \(1 = 5e^{-t/\tau}\), de donde \(t = \tau\ln5 = 2\cdot1{,}609 = 3{,}22\) ms.
3. \(x^2 = \frac{y}{2}\), así que \(4p = \frac12\) y \(p = \frac18\): foco en \((0;\ 0{,}125)\) m. La parábola más cerrada tiene el foco más cerca.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 3 · Experto)**

Resuelve \(x^2+2x+5=0\) y exprésalo en forma rectangular.

<details>
<summary>Ver solución paso a paso</summary>

Discriminante \(4-20=-16<0\): raíces complejas. \(x=\dfrac{-2\pm\sqrt{-16}}{2}=\dfrac{-2\pm4j}{2}=-1\pm2j\).

</details>

**Ejercicio 2 (Nivel 3 · Experto)**

Un triángulo tiene \(a=8\), \(c=6\) y ángulo \(B=90°\). Halla \(b\) y el ángulo \(A\).

<details>
<summary>Ver solución paso a paso</summary>

Con \(B=90°\), la ley de cosenos es Pitágoras: \(b=\sqrt{8^2+6^2}=10\). \(\tan A = a/c = 8/6\Rightarrow A=53{,}13°\).

</details>

**Ejercicio 3 (Nivel 3 · Experto)**

Una señal pasa por una ganancia de \(1000\) y luego una atenuación a la mitad. ¿Ganancia total en dB?

<details>
<summary>Ver solución paso a paso</summary>

\(20\log_{10}(1000)=60\ \text{dB}\); \(20\log_{10}(0{,}5)=-6{,}02\ \text{dB}\). Total \(\approx 54\ \text{dB}\) (los dB se suman).

</details>

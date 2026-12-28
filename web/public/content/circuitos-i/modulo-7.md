# Módulo 7: Circuitos de segundo orden (RLC): respuesta natural y al escalón

> 📖 **Tu libro:** Alexander y Sadiku, *Fundamentos de circuitos eléctricos* (5.ª ed.), capítulo 8 «Circuitos de segundo orden». (Los valores numéricos de abajo están verificados con cálculo.)

**Vienes de:** [Módulo 6: Amplificadores operacionales (op-amps)](/curso/circuitos-i/6).

**Necesitas:** los [circuitos de primer orden](/curso/circuitos-i/5) (constante de tiempo, respuesta natural y al escalón) y la [ecuación homogénea de 2.º orden con ecuación característica](/curso/ecuaciones-diferenciales/5). Un circuito con **dos** elementos almacenadores (una L y una C) produce una ecuación diferencial de segundo orden: por eso este capítulo descansa en aquel.

**Al terminar podrás:**
- Plantear la ecuación característica \(s^2 + 2\alpha s + \omega_0^2 = 0\) de un RLC serie o paralelo.
- Calcular \(\alpha\) y \(\omega_0\) y clasificar la respuesta en sobreamortiguada, críticamente amortiguada o subamortiguada.
- Escribir la respuesta natural en cada uno de los tres casos.
- Obtener la respuesta al escalón sumando el estado estable y la parte transitoria.

## Aprende construyendo

### Tema 1: La ecuación característica y los tres casos · Aplicación · 45 min

#### Explicación

> 📖 Alexander y Sadiku, secciones 8.2 (RLC serie sin fuente) y 8.3 (RLC paralelo sin fuente).

**Para qué sirve:** describe cómo responde un circuito que tiene a la vez inductancia y capacitancia: oscilaciones amortiguadas, timbres («ringing») en conmutación, y la base de osciladores y filtros resonantes.

**La idea:** aplicar Kirchhoff a un RLC sin fuente da una ecuación diferencial de segundo orden que se resuelve con su **ecuación característica**:

\[
\boxed{s^2 + 2\alpha s + \omega_0^2 = 0 \quad\Rightarrow\quad s_{1,2} = -\alpha \pm \sqrt{\alpha^2 - \omega_0^2}}
\]

El **factor de amortiguamiento** \(\alpha\) (en Np/s) y la **frecuencia resonante** \(\omega_0\) (en rad/s) dependen de la topología:

\[
\boxed{\text{Serie:}\;\; \alpha = \frac{R}{2L} \qquad \text{Paralelo:}\;\; \alpha = \frac{1}{2RC}} \qquad \boxed{\omega_0 = \frac{1}{\sqrt{LC}}\;\text{(ambos)}}
\]

![Circuito RLC serie: fuente, resistencia, inductor y capacitor en un solo lazo; produce una ecuación diferencial de segundo orden](/content/figures/circuitos/c13-rlc-serie.svg)

El signo de \(\alpha^2 - \omega_0^2\) decide **los tres casos**:

| Caso | Condición | Raíces \(s_{1,2}\) |
|------|-----------|--------------------|
| **Sobreamortiguado** | \(\alpha > \omega_0\) | dos reales distintas |
| **Críticamente amortiguado** | \(\alpha = \omega_0\) | una real doble |
| **Subamortiguado** | \(\alpha < \omega_0\) | complejas conjugadas (oscila) |

> **Error común:** usar \(\alpha = R/2L\) para un circuito paralelo. En serie amortigua la \(R\) grande; en paralelo amortigua la \(R\) **pequeña** (por eso \(\alpha = 1/2RC\)).

#### Ejemplos

**Ejemplo resuelto**

RLC serie con \(L = 1\ \text{H}\), \(C = 0{,}25\ \text{F}\): \(\omega_0 = 1/\sqrt{(1)(0{,}25)} = 2\ \text{rad/s}\).

- Con \(R = 10\ \Omega\): \(\alpha = 10/2 = 5 > 2\) → **sobreamortiguado**. \(s = -5 \pm \sqrt{25-4} = -5 \pm \sqrt{21}\) → \(s_1 = -0{,}417,\; s_2 = -9{,}583\).
- Con \(R = 4\ \Omega\): \(\alpha = 2 = \omega_0\) → **crítico**. \(s = -2\) (doble).
- Con \(R = 2\ \Omega\): \(\alpha = 1 < 2\) → **subamortiguado**. \(s = -1 \pm j\sqrt{3}\).

```practica
id: rlc-w0
pregunta: Un RLC tiene \(L = 1\ \text{H}\) y \(C = 0{,}25\ \text{F}\). ¿Frecuencia resonante \(\omega_0\)?
respuesta: 2
unidad: rad/s
tolerancia: 1%
pista: \(\omega_0 = 1/\sqrt{LC}\).
solucion: \(\omega_0 = 1/\sqrt{(1)(0{,}25)} = 1/\sqrt{0{,}25} = 1/0{,}5 = 2\ \text{rad/s}\).
paso: \(\omega_0 = 1/\sqrt{(1)(0{,}25)} = 1/\sqrt{0{,}25} = 1/0{,}5 = 2\ \text{rad/s}\).
paso: Resultado comprobado: 2.
```

```practica
id: rlc-alpha-serie
pregunta: Ese circuito en configuración serie con \(R = 2\ \Omega\) y \(L = 1\ \text{H}\). ¿Factor de amortiguamiento \(\alpha\)?
respuesta: 1
unidad: Np/s
tolerancia: 1%
pista: Serie: \(\alpha = R/2L\).
solucion: \(\alpha = 2/(2\cdot 1) = 1\ \text{Np/s}\).
paso: \(\alpha = 2/(2\cdot 1) = 1\ \text{Np/s}\).
paso: Resultado comprobado: 1.
```

```practica
id: rlc-clasifica
pregunta: Con \(\alpha = 1\) y \(\omega_0 = 2\), ¿qué tipo de respuesta es? (escribe 1 = sobreamortiguado, 2 = crítico, 3 = subamortiguado)
respuesta: 3
unidad:
tolerancia: 0
pista: Compara \(\alpha\) con \(\omega_0\): si \(\alpha < \omega_0\) oscila.
solucion: \(\alpha = 1 < \omega_0 = 2\) → subamortiguado (opción 3): raíces complejas, la respuesta oscila mientras decae.
paso: \(\alpha = 1 < \omega_0 = 2\) → subamortiguado (opción 3): raíces complejas, la respuesta oscila mientras decae.
paso: Resultado comprobado: 3.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «La ecuación característica y los tres casos»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: La respuesta natural subamortiguada · Aplicación · 40 min

#### Explicación

> 📖 Alexander y Sadiku, sección 8.2 (caso subamortiguado).

**La idea:** el caso subamortiguado es el más interesante porque **oscila**. Las raíces son \(s = -\alpha \pm j\omega_d\), con la **frecuencia amortiguada**

\[
\boxed{\omega_d = \sqrt{\omega_0^2 - \alpha^2}}
\]

y la respuesta es una senoide dentro de una envolvente exponencial que decae:

\[
\boxed{x(t) = e^{-\alpha t}\big(A_1\cos\omega_d t + A_2\sin\omega_d t\big)}
\]

La envolvente \(e^{-\alpha t}\) marca qué tan rápido se apaga la oscilación; \(\omega_d\) marca cada cuánto oscila. Si \(\alpha \to 0\) (sin pérdidas), \(\omega_d \to \omega_0\) y oscilaría para siempre.

![Los tres casos de amortiguamiento de un RLC: sobreamortiguado (sin oscilar), crítico (el más rápido sin oscilar) y subamortiguado (oscila mientras decae)](/content/figures/circuitos/c13-rlc-casos.svg)

#### Ejemplos

**Ejemplo resuelto**

Para el RLC serie con \(R = 2\), \(L = 1\), \(C = 0{,}25\): \(\alpha = 1\), \(\omega_0 = 2\), entonces

\[
\omega_d = \sqrt{2^2 - 1^2} = \sqrt{3} = 1{,}732\ \text{rad/s},
\]

y la respuesta natural tiene la forma \(x(t) = e^{-t}\big(A_1\cos 1{,}732\,t + A_2\sin 1{,}732\,t\big)\), con \(A_1, A_2\) fijados por las condiciones iniciales.

```practica
id: rlc-wd
pregunta: Con \(\alpha = 1\ \text{Np/s}\) y \(\omega_0 = 2\ \text{rad/s}\), ¿frecuencia amortiguada \(\omega_d\)?
respuesta: 1.732
unidad: rad/s
tolerancia: 2%
pista: \(\omega_d = \sqrt{\omega_0^2 - \alpha^2}\).
solucion: \(\omega_d = \sqrt{4 - 1} = \sqrt{3} = 1{,}732\ \text{rad/s}\).
paso: \(\omega_d = \sqrt{4 - 1} = \sqrt{3} = 1{,}732\ \text{rad/s}\).
paso: Resultado comprobado: 1.732.
```

```practica
id: rlc-r-critico
pregunta: Para \(L = 1\ \text{H}\) y \(C = 0{,}25\ \text{F}\) en serie, ¿qué \(R\) da amortiguamiento crítico? (sugerencia: \(R = 2\sqrt{L/C}\))
respuesta: 4
unidad: Ω
tolerancia: 1%
pista: Crítico significa \(\alpha = \omega_0\), o sea \(R/2L = 1/\sqrt{LC}\).
solucion: \(R = 2\sqrt{L/C} = 2\sqrt{1/0{,}25} = 2\sqrt{4} = 2\cdot 2 = 4\ \Omega\).
paso: \(R = 2\sqrt{L/C} = 2\sqrt{1/0{,}25} = 2\sqrt{4} = 2\cdot 2 = 4\ \Omega\).
paso: Resultado comprobado: 4.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «La respuesta natural subamortiguada»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: La respuesta al escalón · Aplicación · 35 min

#### Explicación

> 📖 Alexander y Sadiku, secciones 8.4 (RLC serie) y 8.5 (RLC paralelo).

**La idea:** al conectar una fuente de CC, la respuesta completa es la suma del **valor final** (estado estable) más la parte **transitoria**, que tiene exactamente la misma forma que la respuesta natural del caso que corresponda:

\[
\boxed{x(t) = x(\infty) + x_{\text{transitorio}}(t)}
\]

Por ejemplo, para el caso subamortiguado:

\[
x(t) = x(\infty) + e^{-\alpha t}\big(A_1\cos\omega_d t + A_2\sin\omega_d t\big).
\]

**El método en cuatro pasos:**
1. **Valor final** \(x(\infty)\): resuelve el circuito en CC estable (capacitor abierto, inductor en corto, como en el [capítulo 4](/curso/circuitos-i/4)).
2. **\(\alpha\) y \(\omega_0\)**: según la topología (serie o paralelo) y clasifica el caso.
3. **Forma de la transitoria**: elige la fórmula de los tres casos.
4. **Constantes** (\(A_1, A_2\) o \(A, B\)): con las condiciones iniciales \(x(0)\) y \(dx/dt\big|_{0}\) (la corriente del inductor y la tensión del capacitor no cambian de golpe).

#### Ejemplos

```practica
id: rlc-valor-final
pregunta: En un RLC serie alimentado por una fuente de CC de 12 V, la tensión del capacitor en estado estable es la de la fuente (el inductor es un corto y no cae tensión en R sin corriente). ¿Cuánto vale \(v_C(\infty)\)?
respuesta: 12
unidad: V
tolerancia: 1%
pista: En CC estable no circula corriente; toda la tensión de la fuente queda en el capacitor.
solucion: \(v_C(\infty) = 12\ \text{V}\): sin corriente no hay caída en R ni en L, así que el capacitor queda con toda la tensión de la fuente.
paso: \(v_C(\infty) = 12\ \text{V}\): sin corriente no hay caída en R ni en L, así que el capacitor queda con toda la tensión de la fuente.
paso: Resultado comprobado: 12.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «La respuesta al escalón»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Simular antes de armar: ngspice · Aplicación · 45 min

#### Explicación

**Para qué sirve:** comprobar un cálculo o probar un diseño sin quemar piezas. LTspice usa el mismo lenguaje SPICE con ventanas.

**La netlist.** Cada línea es un componente: nombre, los dos nodos y el valor. El nodo `0` es tierra. La primera línea es siempre el título.

#### Ejemplos

**Ejemplo resuelto.** El divisor de 12 V a 5 V. Guarda esto como `divisor.cir`:

```text
Divisor de tension
V1 in 0 DC 12
R1 in out 7k
R2 out 0 5k
.control
op
print v(out)
.endc
.end
```

Se ejecuta con `ngspice -b divisor.cir` y responde:

```salida
v(out) = 5.000000e+00
```

Coincide con \(12\cdot 5/12 = 5\) V.

**Instalación.** En Ubuntu, `sudo apt install ngspice`; en macOS, `brew install ngspice`.

**Cuidado con los sufijos.** `k` es mil, `m` es milésima y `meg` es un millón.

> **Error común:** escribir `1M` creyendo que es un megaohmio. SPICE lo lee como un miliohmio.

#### Comprueba que funciona

Cambia `R2` a `14k`. ¿Qué voltaje sale?

<details>
<summary>Ver solución</summary>

\(12\cdot 14/21 = 8\) V.

</details>

## Taller 7: Los tres casos de un RLC serie

> **Qué vas a hacer:** para el mismo \(L\) y \(C\), variar \(R\) y ver cómo el circuito pasa de sobreamortiguado a crítico y a subamortiguado, comprobando las raíces con Python.
> **Tiempo:** 45 min · **Probado con:** Python 3. Las salidas son reales.

### Paso 1. La frecuencia resonante (a mano)

Con \(L = 1\ \text{H}\) y \(C = 0{,}25\ \text{F}\): \(\omega_0 = 1/\sqrt{LC} = 1/\sqrt{0{,}25} = 2\ \text{rad/s}\). Fija para los tres casos; lo que cambia con \(R\) es \(\alpha = R/2L\).

### Paso 2. Clasificar los tres casos (a mano)

- \(R = 10\): \(\alpha = 5 > 2\) → **sobreamortiguado**, raíces reales \(s = -5 \pm \sqrt{21}\).
- \(R = 4\): \(\alpha = 2 = \omega_0\) → **crítico**, raíz doble \(s = -2\).
- \(R = 2\): \(\alpha = 1 < 2\) → **subamortiguado**, raíces complejas \(s = -1 \pm j\sqrt{3}\).

### Paso 3. Comprueba con Python

**Archivo:** `taller7.py`

```python
import cmath, math
def raices_serie(R, L, C):
    alpha = R/(2*L); w0 = 1/math.sqrt(L*C)
    disc = alpha**2 - w0**2
    s1 = -alpha + cmath.sqrt(disc); s2 = -alpha - cmath.sqrt(disc)
    caso = "sobreamortiguado" if alpha>w0 else "crítico" if abs(alpha-w0)<1e-9 else "subamortiguado"
    return alpha, w0, s1, s2, caso

L, C = 1.0, 0.25
for R in (10, 4, 2):
    a, w0, s1, s2, caso = raices_serie(R, L, C)
    print(f"R={R:>2}: alpha={a:.3f}, w0={w0:.1f} -> {caso}; s1={s1:.3f}, s2={s2:.3f}")
```

```bash
python3 taller7.py
```

**Salida real:**
```text
R=10: alpha=5.000, w0=2.0 -> sobreamortiguado; s1=-0.417+0.000j, s2=-9.583+0.000j
R= 4: alpha=2.000, w0=2.0 -> crítico; s1=-2.000+0.000j, s2=-2.000+0.000j
R= 2: alpha=1.000, w0=2.0 -> subamortiguado; s1=-1.000+1.732j, s2=-1.000-1.732j
```

Observa el salto: cuando \(R\) baja de 4 Ω, la parte imaginaria deja de ser cero (\(\pm 1{,}732j\)): ahí empieza a oscilar. Esa parte imaginaria es \(\omega_d = \sqrt{3}\).

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Clasificas mal el caso | Comparaste \(\alpha\) con \(\omega_0^2\) en vez de \(\omega_0\) | Compara \(\alpha\) con \(\omega_0\) (mismas unidades). |
| En paralelo te da otro \(\alpha\) | Usaste la fórmula serie | Paralelo: \(\alpha = 1/2RC\), no \(R/2L\). |
| Raíces complejas donde esperabas reales | El circuito sí oscila (\(\alpha < \omega_0\)) | Es correcto: parte imaginaria ≠ 0 significa subamortiguado. |

### Retos para afianzar

1. ¿Qué \(R\) hace crítico el mismo circuito en configuración **paralelo**? (Pista: \(\alpha = 1/2RC = \omega_0\).)
2. Con \(R = 2\ \Omega\), calcula el periodo de la oscilación amortiguada: \(T_d = 2\pi/\omega_d\).
3. Sube \(C\) a \(1\ \text{F}\) manteniendo \(R = 2\): ¿sigue oscilando? Recalcula \(\omega_0\) y \(\alpha\) y vuelve a clasificar.

<details>
<summary>Ver las respuestas</summary>

1. \(\frac{1}{2RC} = \omega_0\), de donde \(R = \frac{1}{2\cdot0{,}25\cdot2} = 1\ \Omega\). En serie eran 4 Ω: en paralelo se amortigua con resistencia **baja**.
2. \(\omega_d = \sqrt{4-1} = 1{,}732\) rad/s y \(T_d = \frac{2\pi}{1{,}732} = 3{,}63\) s. En ese tiempo la amplitud cae a \(e^{-3{,}63} = 2{,}7\ \%\): apenas se ve una oscilación.
3. \(\omega_0 = \frac{1}{\sqrt1} = 1\) rad/s y \(\alpha\) sigue en 1: **crítico**. Deja de oscilar. En serie, subir \(C\) baja \(\omega_0\) y acerca el circuito al caso sobreamortiguado.

</details>

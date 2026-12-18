# Módulo 8: Laplace aplicada: ecuaciones diferenciales y circuitos en el dominio s

**Vienes de:** [Señales y Sistemas, módulo 7](/curso/senales-sistemas/7).

**Sigues con:** [Módulo 9: Series de Fourier](/curso/senales-sistemas/9).
**Necesitas:** Transitorios ([Circuitos, módulos 12–13](/curso/electronica-i/5)) y Laplace inversa ([Módulo 7](/curso/senales-sistemas/7)).
**Al terminar podrás:**
- Transformar circuitos RLC directamente al dominio \(s\) con impedancias \(sL\) y \(\frac{1}{sC}\) e incluir condiciones iniciales.
- Definir función de transferencia \(G(s)\), polos, ceros y leer la estabilidad en el plano \(s\).

### Tema 1: Circuitos en s, función de transferencia, polos y ceros · Integración · 45 min

#### Problema de apertura
¿Cómo resuelves un circuito RLC completo con condiciones iniciales sin plantear ninguna EDO en el tiempo?

Transformando \(v_L = L\,di/dt\) con Laplace obtenemos \(V_L(s) = sL\,I_L(s) - L\,i_L(0^-)\), y para el capacitor \(I_C(s) = sC\,V_C(s) - C\,v_C(0^-)\). Con **condiciones iniciales nulas**, todo circuito se vuelve puramente algebraico con impedancias \(Z_R = R\), \(Z_L = sL\) y \(Z_C = \frac{1}{sC}\):

![Circuito RLC transformado al dominio s](/content/figures/senales/s08-circuito-s.svg)

\[
\boxed{\,G(s) = \frac{V_o(s)}{V_i(s)} = \frac{\frac{1}{sC}}{R + sL + \frac{1}{sC}} = \frac{1}{LC s^2 + RC s + 1}\,}
\]

Las raíces del numerador son los **ceros**, las del denominador son los **polos** (¡los mismos autovalores que en [Cálculo, capítulo 8](/curso/calculo/8)!). Un sistema LTI es estable si y solo si **todos sus polos están en el semiplano izquierdo** (\(\operatorname{Re}(p_k) < 0\)).

#### Procedimiento y ejemplo resuelto paso a paso (Circuitos en s, función de transferencia, polos y ceros)

**Ejemplo.** Filtro RC pasa-bajas (entrada en R+C, salida en C). En el dominio \(s\), el capacitor es \(1/(sC)\) y por divisor de tensión:
- \(H(s)=\dfrac{1/(sC)}{R+1/(sC)}=\dfrac{1}{1+RCs}\).
- **Polo** en \(s=-1/(RC)\) (y sin ceros finitos). Con \(R=1\,\text{k}\Omega\), \(C=1\,\mu\text{F}\): polo en \(s=-1000\,\text{rad/s}\), la frecuencia de corte.


### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Función de transferencia RLC](/content/figures/senales/senales-sistemas-m8-fig2-719.svg)

En la figura (\(R = 6\,\Omega, L = 1\,\text{H}, C = 0.125\,\text{F}\)), escribe \(G(s) = V_C(s)/V_i(s)\) y halla sus polos.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** \[G(s) = \frac{1}{0.125 s^2 + 0.75 s + 1} = \frac{8}{s^2 + 6s + 8} = \frac{8}{(s+2)(s+4)}\]
Polos en \(\mathbf{s = -2}\) y \(\mathbf{s = -4}\) (estable, sobreamortiguado).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Respuesta al escalón por Laplace](/content/figures/senales/senales-sistemas-m8-fig3-719.svg)

Para el RLC anterior con \(V_i(s) = 12/s\) (escalón de \(12\,\text{V}\), reposo inicial), halla \(v_C(t)\) por Laplace y compárala con el Módulo 13 de Circuitos.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** \(V_C(s) = \frac{96}{s(s+2)(s+4)} = \frac{12}{s} - \frac{24}{s+2} + \frac{12}{s+4} \implies \mathbf{v_C(t) = (12 - 24e^{-2t} + 12e^{-4t})u(t)\,\text{V}}\) (idéntica a la resuelta por EDO).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Condición inicial en Laplace](/content/figures/senales/senales-sistemas-m8-fig4-719.svg)

Un inductor \(L = 0.5\,\text{H}\) con \(i_L(0^-) = 4\,\text{A}\) se conecta en \(t=0\) a \(R = 10\,\Omega\) sin fuente externa. Halla \(I_L(s)\) e \(i_L(t)\) por Laplace.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** LKV en \(s\): \(10 I_L(s) + 0.5[s I_L(s) - 4] = 0 \implies (0.5s + 10)I_L(s) = 2 \implies I_L(s) = \frac{4}{s + 20} \implies \mathbf{i_L(t) = 4e^{-20t}u(t)\,\text{A}}\).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

#### Ejercicio 4 (Nivel 3 · Examen)

![Estabilidad en el plano s](/content/figures/senales/senales-sistemas-m8-fig5-719.svg)

¿Qué polos posee \(G(s) = \dfrac{s + 5}{s(s^2 + 4s + 8)}\) y es BIBO estable?

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** ¿Qué polos posee \(G(s) = \dfrac{s + 5}{s(s^2 + 4s + 8)}\) y es BIBO estable?
- **Desarrollo paso a paso:** Polos en \(\mathbf{s = 0}\) y \(\mathbf{s = -2 \pm j2}\). Por el polo en el origen \(s = 0\), **no es BIBO estable** (un escalón produce una rampa creciente).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice dónde están los polos de un sistema estable en el plano \(s\).

<details>
<summary>Comprobar predicción</summary>

Todos estrictamente en el semiplano izquierdo (\(\operatorname{Re}(s) < 0\)).

</details>

#### Detecta el error
Un compañero olvidó las fuentes equivalentes de condición inicial \(L i_L(0^-)\) y \(C v_C(0^-)\) al transformar un circuito energizado.

## Resumen de fórmulas
\(G(s) = \frac{Y(s)}{U(s)}\) (con condiciones iniciales nulas); estabilidad \(\iff \operatorname{Re}(\text{polos}) < 0\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ss-zc
pregunta: La impedancia de un capacitor en el dominio \(s\) es \(Z_C=1/(sC)\). Para \(C=0{,}5\ \text{F}\), \(Z_C=k/s\). ¿Cuánto vale \(k\)?
respuesta: 2
unidad: 
tolerancia: 1%
pista: \(k=1/C\).
solucion: \(1/0{,}5=2\), así \(Z_C=2/s\).
```

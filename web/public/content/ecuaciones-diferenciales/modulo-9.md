# Módulo 9: Sistemas de ecuaciones diferenciales

**Objetivo:** escribir un sistema de ecuaciones diferenciales lineales en forma matricial \(\mathbf{x}'=A\mathbf{x}\), resolverlo con autovalores y autovectores, y clasificar su equilibrio en el plano de fase.

**Vienes de:** [Módulo 8: Resolver EDO con Laplace](/curso/ecuaciones-diferenciales/8).

**Sigues con:** [Módulo 10: Soluciones en serie de potencias](/curso/ecuaciones-diferenciales/10).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), capítulo 8 «Sistemas de ecuaciones diferenciales lineales de primer orden». (Todos los resultados de abajo están verificados con cálculo simbólico.)

**Necesitas:** los [autovalores y autovectores](/curso/algebra-lineal/5) y las [ecuaciones homogéneas de segundo orden](/curso/ecuaciones-diferenciales/5). Un sistema aparece cuando varias variables cambian a la vez y se influyen entre sí.

**Al terminar podrás:**
- Escribir un sistema lineal en forma \(\mathbf{x}'=A\mathbf{x}\).
- Hallar la solución general con autovalores y autovectores reales.
- Clasificar el equilibrio (nodo, punto silla, espiral) por los autovalores.
- Conectar un sistema con una ecuación de segundo orden.

## Aprende construyendo

### Tema 1: Un sistema en forma matricial · Aplicación · 35 min

#### Explicación

Un **sistema** de ecuaciones diferenciales describe varias funciones del tiempo que cambian a la vez. El caso lineal de dos variables se escribe en forma matricial (Zill, sección 8.1):

\[
\boxed{\mathbf{x}'=A\mathbf{x}, \qquad \mathbf{x}=\begin{pmatrix} x_1 \\ x_2 \end{pmatrix}}
\]

Aquí \(A\) es una matriz de coeficientes constante. Una ecuación de segundo orden también se convierte en un sistema: con \(x_1=y\) y \(x_2=y'\), la ecuación \(y''+3y'+2y=0\) se vuelve \(x_1'=x_2\) y \(x_2'=-2x_1-3x_2\). Así, resolver sistemas y resolver ecuaciones de orden superior son el mismo problema visto de dos maneras.

![Escritura de un sistema acoplado de ecuaciones diferenciales en forma matricial compacta X′ = A X + F(t)](/content/figures/math-editorial/ed-m9-sistema-matricial.svg)

#### Ejemplos

```pasos
titulo: Escribir y'' + 3y' + 2y = 0 como sistema
paso: Define las variables de estado \(x_1=y\) y \(x_2=y'\).
paso: La primera ecuación es \(x_1'=x_2\).
paso: Despeja \(y''=-3y'-2y\), es decir \(x_2'=-2x_1-3x_2\).
paso: En forma matricial, \(A=\begin{pmatrix}0&1\\-2&-3\end{pmatrix}\).
```

```practica
id: sis-matriz
pregunta: Para el sistema \(x_1'=x_2\), \(x_2'=-2x_1-3x_2\), ¿cuánto vale la entrada \((2,1)\) de la matriz \(A\) (el coeficiente de \(x_1\) en la segunda ecuación)?
respuesta: -2
unidad:
tolerancia: 0
pista: Mira el coeficiente que multiplica a \(x_1\) en \(x_2'\).
paso: La segunda ecuación es \(x_2'=-2x_1-3x_2\).
paso: El coeficiente de \(x_1\) es \(-2\), que ocupa la posición \((2,1)\) de \(A\).
```

#### Comprueba que funciona

La ecuación \(y''+3y'+2y=0\) se vuelve el sistema con \(A=\begin{pmatrix}0&1\\-2&-3\end{pmatrix}\). Fíjate que la primera fila siempre es \((0,1)\): solo dice que \(x_1'=x_2\).

### Tema 2: Solución con autovalores y autovectores · Integración · 45 min

#### Explicación

Para resolver \(\mathbf{x}'=A\mathbf{x}\) se buscan soluciones de la forma \(\mathbf{x}=\mathbf{v}\,e^{\lambda t}\). Al sustituir aparece el problema de autovalores del [capítulo 5 de Álgebra Lineal](/curso/algebra-lineal/5):

\[
\boxed{A\mathbf{v}=\lambda\mathbf{v}}
\]

Cada autovalor \(\lambda\) con su autovector \(\mathbf{v}\) da una solución \(\mathbf{v}\,e^{\lambda t}\). Si hay dos autovalores reales distintos, la solución general es la combinación:

\[
\mathbf{x}(t)=c_1\mathbf{v}_1 e^{\lambda_1 t}+c_2\mathbf{v}_2 e^{\lambda_2 t}.
\]

Los autovalores son los mismos números que las raíces de la ecuación característica de la ecuación de segundo orden equivalente: el álgebra lineal y las ecuaciones diferenciales cuentan la misma historia.

![Resolución de X′ = A X hallando det(A - λI) = 0, sus autovectores K y combinando X(t) = c1 K1 e^(λ1 t) + c2 K2 e^(λ2 t)](/content/figures/math-editorial/ed-m9-autovalores-sistema.svg)

#### Ejemplos

```pasos
titulo: Resolver x' = Ax con A = [[0,1],[-2,-3]]
paso: Plantea \(\det(A-\lambda I)=0\), que da \(\lambda^2+3\lambda+2=0\).
paso: Factoriza \((\lambda+1)(\lambda+2)=0\), así \(\lambda_1=-1\) y \(\lambda_2=-2\).
paso: Para \(\lambda_1=-1\), el autovector es \(\mathbf{v}_1=(1,-1)\).
paso: Para \(\lambda_2=-2\), el autovector es \(\mathbf{v}_2=(1,-2)\).
paso: La solución general es \(\mathbf{x}=c_1(1,-1)e^{-t}+c_2(1,-2)e^{-2t}\).
```

```practica
id: sis-autoval
pregunta: El sistema con \(A=\begin{pmatrix}0&1\\-2&-3\end{pmatrix}\) tiene un autovalor \(\lambda_1=-1\). ¿Cuál es el otro?
respuesta: -2
unidad:
tolerancia: 0
pista: Resuelve \(\lambda^2+3\lambda+2=0\).
paso: Factoriza el característico como \((\lambda+1)(\lambda+2)=0\).
paso: La segunda raíz es \(\lambda_2=-2\).
```

#### Comprueba que funciona

Con \(\lambda_1=-1\), \(\lambda_2=-2\) y sus autovectores, la solución \(\mathbf{x}=c_1(1,-1)e^{-t}+c_2(1,-2)e^{-2t}\) decae a cero: las dos exponenciales tienen exponente negativo.

### Tema 3: El plano de fase y la estabilidad · Integración · 40 min

#### Explicación

![Plano de fase: foco estable frente a punto silla](/content/figures/math-editorial/edo-plano-fase.svg)

Observa la diferencia visual: el foco estable atrae toda trayectoria al origen; el punto silla expulsa casi todas.

El **plano de fase** dibuja las trayectorias \((x_1,x_2)\) sin el tiempo explícito. El tipo de equilibrio en el origen lo deciden los autovalores de \(A\):

| Autovalores | Equilibrio |
|---|---|
| reales, ambos negativos | nodo estable (todo decae al origen) |
| reales, ambos positivos | nodo inestable (todo se aleja) |
| reales de signo opuesto | punto silla (inestable) |
| complejos con parte real negativa | espiral estable |
| imaginarios puros | centro (órbitas cerradas) |

La parte real de los autovalores manda sobre la estabilidad: negativa significa que las trayectorias vuelven al origen. Es el mismo criterio de polos que verás en Control.

#### Ejemplos

```pasos
titulo: Clasificar el equilibrio según los autovalores
paso: Si los autovalores son \(-1\) y \(-2\) (reales negativos), el origen es un nodo estable.
paso: Si fueran \(2\) y \(-3\) (signo opuesto), sería un punto silla.
paso: Si fueran \(\pm j\) (imaginarios puros), serían órbitas cerradas (un centro).
```

```practica
id: sis-estab
pregunta: Un sistema tiene autovalores \(-1\) y \(-2\). ¿El origen es estable? (1 = sí, 0 = no)
respuesta: 1
unidad:
tolerancia: 0
pista: Mira el signo de la parte real de los autovalores.
paso: Ambos autovalores son reales y negativos.
paso: Con parte real negativa las trayectorias decaen al origen: es un nodo estable.
```

#### Comprueba que funciona

Para \(A=\begin{pmatrix}0&1\\-1&0\end{pmatrix}\) los autovalores son \(\pm j\) (imaginarios puros): el equilibrio es un centro y las trayectorias son órbitas cerradas, como un oscilador sin pérdidas.

## Taller 9: Dos tanques conectados

> **Qué vas a resolver:** un sistema de dos tanques, desde el dibujo hasta la solución con números, y su plano de fase.

### Paso 1. Plantear

Dos tanques de 100 L intercambian agua: 5 L/min van del primero al segundo y 5 L/min regresan. Con \(x_1, x_2\) kilos de sal, cada litro lleva \(\frac{x}{100}\):

\[
x_1' = -0{,}05x_1+0{,}05x_2, \qquad x_2' = 0{,}05x_1-0{,}05x_2
\]

### Paso 2. Autovalores

\(\det(A-\lambda I) = (-0{,}05-\lambda)^2-0{,}0025 = \lambda^2+0{,}1\lambda = 0\): \(\lambda = 0\) y \(\lambda = -0{,}1\).

### Paso 3. Autovectores

- \(\lambda=0\): \(-0{,}05a+0{,}05b=0\), o sea \(a=b\): \((1,1)\). Los dos tanques **iguales**: es el equilibrio.
- \(\lambda=-0{,}1\): \(0{,}05a+0{,}05b=0\), o sea \(b=-a\): \((1,-1)\). Es la **diferencia** entre los tanques, que se apaga.

### Paso 4. Los datos iniciales

Empieza con 8 kg en el primero y 2 en el segundo: \(c_1(1,1)+c_2(1,-1) = (8,2)\). Sumando y restando: \(c_1=5\), \(c_2=3\).

\[
x_1 = 5+3e^{-0{,}1t}, \qquad x_2 = 5-3e^{-0{,}1t}
\]

La suma es siempre 10: la sal no se pierde, solo se reparte.

### Paso 5. Compruébalo

`taller9.py`

```python
import numpy as np
from scipy.linalg import expm
import matplotlib.pyplot as plt

A = np.array([[-0.05, 0.05], [0.05, -0.05]])
lam, V = np.linalg.eig(A)
print("autovalores:", np.round(lam.real, 3) + 0.0)
for t in (0, 10, 40):
    x = expm(A * t) @ [8, 2]
    print(f"t = {t:2d}: computadora = {np.round(x, 3)}   a mano = [{5 + 3 * np.exp(-0.1 * t):.3f} {5 - 3 * np.exp(-0.1 * t):.3f}]")

for inicio in ((8, 2), (1, 9), (9, 5), (2, 1)):
    camino = np.array([expm(A * t) @ inicio for t in np.linspace(0, 60, 100)])
    plt.plot(camino[:, 0], camino[:, 1])
    plt.plot(*inicio, "ko", ms=4)
plt.plot([0, 9], [0, 9], "k--", lw=1, label="equilibrios: tanques iguales")
plt.xlabel("sal en el tanque 1 (kg)")
plt.ylabel("sal en el tanque 2 (kg)")
plt.legend()
plt.savefig("m9-tanques.png")
```

```bash
python3 taller9.py
```

```salida
autovalores: [ 0.  -0.1]
t =  0: computadora = [8. 2.]   a mano = [8.000 2.000]
t = 10: computadora = [6.104 3.896]   a mano = [6.104 3.896]
t = 40: computadora = [5.055 4.945]   a mano = [5.055 4.945]
```

![Desde cualquier inicio se llega en línea recta a la diagonal donde los tanques son iguales](./figures/m9-tanques.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Todo decae a cero | Olvidaste el agua que regresa | Es un circuito cerrado: revisa que cada columna de \(A\) sume 0. |
| \(\lambda = +0{,}1\) | Error de signo | Una mezcla no puede crecer sola. |
| \(c_1 = 8, c_2 = 2\) | Usaste los datos como constantes | Primero escríbelos como combinación de los autovectores. |

## Problemas de tu libro

Practica con Zill (9.ª ed.), capítulo 8: escribir sistemas en forma matricial y resolverlos con autovalores y autovectores, incluyendo casos de autovalores complejos. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

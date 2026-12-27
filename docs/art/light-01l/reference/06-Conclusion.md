# The Roots · La luz de las criaturas

**Elegiría 01 Prisma para el primer encuentro y 01L Ligero a distancia.** Primero probaría Distracción. En la pequeña imagen de 0.5.4 se reconocen la cara oscura, los ojos blancos y la diagonal rota incluso antes de distinguir el cristal. Esos tres rasgos sobreviven en la sala y en gris. El último detalle que recortaría es la máscara.

| Tratamiento | Qué aporta | Dónde pierde |
|---|---|---|
| 01 Prisma | Facetas, brillo que cambia con la cámara y motas de luz. | El sombreado por píxel cuesta más de cerca. |
| 02 Talla | Piedra y madera con vetas, incisiones y piezas superpuestas. | La piedra se confunde con el ladrillo a distancia. |
| 03 Núcleo nocturno | El cuerpo se abre alrededor de una luz interior. | Se pierden placas en sombra. Guardaría este contraste para el aviso de carga. |
| 01L Ligero | Color por vértice, menos piezas y dos motas por ser. | Los planos grandes de la puerta vuelven a verse lisos de cerca. |

**Distracción**, pisos 1–5. Los dos ojos desiguales miran desde una máscara compacta. El rastro diagonal sugiere un cambio de rumbo. Conservaría la pausa de medio segundo del juego antes del impulso.

**Resistencia**, pisos 1–2. El dintel, los pies anchos y la cerradura convierten al jefe en una puerta que se planta delante de ti. Haría que la línea vertical avise de la embestida. Evitaría que parezca un punto débil interactivo.

**Grillo de sótano**, pisos 1–2. Las antenas llevan la luz y los ojos son negros, con un reflejo pequeño. El canto se ve en la mandíbula y las alas. Con niebla se leen primero los dos puntos verdes.

## Qué se puede comprobar

El visor HTML funciona sin conexión en un navegador con WebGL 2. Arrastra para girar, elige criatura y material, y alterna Acción o Pausa. Las láminas 01 y 02 y el vídeo de 15 segundos son estudios 3D con poses dirigidas. La lámina 03 procede del sandbox del juego. En sus dos imágenes superiores cambié la vista de tres entidades reales en el mismo instante, tras ocho pasos de simulación. Abajo hay una puesta en escena más lejana. El vídeo se generó a intervalos fijos de 1/30 s y no mide la velocidad del juego.

Base de comparación del repositorio yeagob/sotano, rama develop en 3d49443 (0.6.1-dev tras la publicación 0.6.0). Modelos de src/content/enemies/distraction.ts, bosses/resistance.ts y creatures/chirper.ts bajo src/content. El laboratorio usa buildModel de src/entities/enemies.ts. Todos los tratamientos se ejecutan en WebGL. El volumen translúcido es una ilusión sobre caras opacas. Solo los halos y motas usan mezcla aditiva. Sin luces dinámicas nuevas, refracción, bloom de pantalla completa ni bordes redondeados.

## Coste observado

Chromium WebGL 2, SwiftShader por software, 1280 × 720, sin antialiasing en la sala. Tres actores visibles. La última columna incluye la geometría del escenario.

| Versión | Llamadas de dibujo de los actores | Triángulos | Motas decorativas | Actores solos | Con sala |
|---|---:|---:|---:|---:|---:|
| Actual | 21 | 270 | 0 | 2,90 ms | 74,50 ms |
| Prisma | 6 | 1.466 | 24 | 6,43 ms | 76,17 ms |
| Ligero | 6 | 636 | 6 | 2,38 ms | 71,50 ms |

Medianas de nueve lotes alternados tras tres de calentamiento. Cuatro fotogramas por lote aislado y tres con sala, con lectura de un píxel al final. Incluyen envío, espera y renderizado. Excluyen IA, interfaz y manos. Hay variación entre muestras. **No se ha demostrado paridad en GPU móvil.** Prisma aumenta el coste aislado a pesar de reducir las llamadas. Las cifras de sala se solapan.

Cada actor combina las piezas en una malla y agrupa halos y motas en una segunda llamada instanciada. Para producción probaría 01L por debajo de unos 80 píxeles de altura, un límite compartido de 24 motas visibles y un atlas de facetas si el coste por píxel lo requiere. Estos cambios de nivel automáticos y el atlas quedan por implementar. Validaría el percentil 95 en un móvil real con una sala concurrida.

El violeta comparte tonos reservados a la senda de la Mente, y algunos detalles usan fracciones de téxel. Antes de integrar habría que aprobar o ajustar esos dos criterios, probar colisiones visuales, aliados, variantes de nivel, escarcha y daño. No se han cambiado las reglas, las ramas compartidas ni las versiones públicas.

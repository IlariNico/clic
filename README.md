# Clic

Juego para aprender a usar la compu desde cero, en el navegador y sin instalar nada.

**Jugar:** https://ilarinico.github.io/clic/

Volvieron del viaje a Bariloche y hay que armar el anuario de 4°B. Carpi, un carpincho, te lleva paso a paso por un escritorio simulado con ventanas, carpetas, papelera, navegador y correo.

## Qué enseña

1. **Primeros pasos:** escritorio y mouse, ventanas, Inicio y programas, teclado y texto.
2. **Archivos y carpetas:** el Explorador, crear y guardar, tipos de archivo, seleccionar, copiar y mover, papelera.
3. **La compu en la vida real:** buscar, pendrive y ZIP, internet, correo, ajustes y trucos, seguridad y problemas.
4. **Gran desafío** con diploma, y una práctica libre con 12 retos.

Cada paso tiene pistas, "Mostrame dónde" y "Mostrame cómo". Si alguien se equivoca varias veces, la ayuda aparece sola. El progreso queda guardado en el navegador.

Todo es simulado: nada toca los archivos reales de la compu. Las páginas, los correos y las personas son inventados. Se juega mejor con mouse y teclado.

## Probarlo en tu compu

```
python -m http.server 8000
```

Y abrir http://localhost:8000.

## Pruebas

```
node tests/run.mjs
```

Necesita Node 22 y Chrome o Edge. Juega todas las lecciones con clics y teclas simuladas, comprueba las ayudas, los errores más comunes y 1500 acciones al azar. En cada cambio a `main`, GitHub Actions corre las pruebas y solo publica si pasan.

## Cómo está hecho

HTML, CSS y JavaScript, sin dependencias.

| Archivo | Qué hace |
|---|---|
| `js/fs.js`, `js/data.js` | Sistema de archivos simulado y datos de la historia |
| `js/os.js`, `js/os-input.js` | Escritorio, ventanas, menús, mouse y teclado |
| `js/apps.js` | Programas: notas, navegador, correo, configuración y demás |
| `js/lessons.js` | Las lecciones: acá se cambian los textos o se agregan pasos |
| `js/tutor.js`, `js/driver.js` | Carpi, las ayudas y las demostraciones |

Clic es un simulador educativo independiente, sin relación con Microsoft. Windows, Word y Excel son marcas de Microsoft.

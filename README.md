# Rinde

App web personal para repartir el sueldo por quincena (Colombia, pesos).
Página: https://eljorgs6-commits.github.io/sueldo/

JavaScript puro, sin servidor ni librerías. Los datos se guardan solo en el navegador (`localStorage`, clave `rinde-v1`).

## Archivos, en el orden en que se cargan

| Archivo | Qué tiene |
|---|---|
| `index.html` | Estructura de la página. La versión va en `?v=` y se sube en cada cambio. |
| `estilos.css` | Colores (modo claro y oscuro) y todo el diseño. |
| `datos.js` | Los datos y los cálculos: quincenas, plan, metas, categorías, lectura de montos, consejos. Aquí nace `ACC` (acciones de botones). |
| `iconos.js` | Íconos (Tabler Icons, licencia MIT). En el código se escriben emojis y al dibujar la pantalla se cambian por estos íconos. |
| `vistas.js` | Pantallas: preguntas iniciales, Hoy (separar, anotar, metas), Créditos, Consejos, Automatizaciones. |
| `calendario.js` | Calendario, festivos de Colombia y la pestaña Todo. |
| `ajustes.js` | Ajustes (estilo iPhone), tema, ocultar montos, plan, respaldo y modo prueba. |
| `app.js` | Lo que hace cada botón: registrar gastos e ingresos, devoluciones, sueldo, metas, atajos del iPhone. |
| `extras.js` | Carita, confeti, rachas y logros, hoja que sube desde abajo, editar y deslizar gastos, buscador, PIN. |
| `historias.js` | Pestaña Datos: historias, selector Quincena/Mes/Año y exportar a Excel. |
| `inicio.js` | Va de último: lista de pantallas, la única función `pintar()` y el arranque. |
| `sw.js` | Guarda los archivos en el celular para que abra sin internet. |
| `manifest.json`, `icono-*.png` | Ícono y modo app al agregarla a la pantalla de inicio. |

## Reglas para cambiar algo

- Cada archivo agrega sus botones con `Object.assign(ACC, { ... })`. El botón los llama con `data-a="nombre"`.
- Después de cambiar datos se llama `listo()` (guarda y vuelve a dibujar).
- Solo `inicio.js` define `pintar()`. No se redefine en otros archivos.
- Al subir una versión: cambiar `?v=` en `index.html` y `CACHE` en `sw.js`.
- No subir respaldos ni montos reales: el repositorio es público.

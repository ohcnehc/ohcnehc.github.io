# Instalar El planeta de Vega en Google Apps Script

1. Abre https://script.google.com con tu cuenta **personal** y crea un proyecto nuevo. Llámalo "El planeta de Vega".
2. Borra lo que hay en `Código.gs` y pega el contenido de `Codigo.gs`.
3. Con el botón **+** crea estos archivos y pega el contenido de cada uno (sin escribir la extensión):
   - Secuencia de comandos: `Catalogo`
   - HTML: `Index`
   - HTML: `App_numeros`
   - HTML: `App_arte`
   - HTML: `App_musica`
   - HTML: `App_naturaleza`
4. Guarda, elige la función `preparar` y pulsa **Ejecutar**. Google pedirá permiso para crear hojas de cálculo. Como la aplicación es tuya y no está verificada, puede salir un aviso: entra en "Configuración avanzada" y continúa.
5. Pulsa **Implementar > Nueva implementación > Aplicación web**. En "Ejecutar como" elige **Yo**, y en "Quién tiene acceso" elige **Cualquier usuario**.
6. Copia la dirección que termina en `/exec`. Es la que se comparte.

Las estadísticas quedan en tu Drive, en la hoja "El planeta de Vega (datos)": pestañas Resumen, Jugadores y Uso.

## Actualizar una versión ya publicada

1. En Apps Script abre cada archivo que cambia, borra todo lo que tiene y pega el nuevo. De la versión 4 a la 5 cambian los cinco que ya tienes: `Codigo`, `Catalogo`, `Index`, `App_numeros` y `App_arte`.
2. Con el botón **+ > HTML** crea dos archivos nuevos, `App_musica` y `App_naturaleza` (sin escribir la extensión). Borra lo que traen y pega el contenido de cada uno.
3. Guarda, elige la función `preparar` y pulsa **Ejecutar**. No toca a los jugadores ni sus partidas.
4. En el registro tiene que salir `BIEN` en `Index`, `App_numeros`, `App_arte`, `App_musica` y `App_naturaleza`, y al final "Todo en su sitio, versión 5". Si alguno sale `MAL`, vuelve a pegar ese archivo y repite.
5. Publica: **Implementar > Gestionar implementaciones > Editar > Nueva versión > Implementar**. La dirección no cambia.
6. Para comprobar lo publicado, abre la aplicación y entra en la zona de mayores: al final del texto pone "Versión 5".

`appsscript.json` es opcional: solo hace falta si activas el archivo de manifiesto en la configuración del proyecto.

## Comprobar que cada archivo está en su sitio

La función `comprobar` lo dice sola (`preparar` también la ejecuta). A simple vista:

| Archivo | Empieza por | Líneas |
|---|---|---|
| `Codigo` | `/**` y "El planeta de Vega: contenedor" | 466 |
| `Catalogo` | `/**` y "CATÁLOGO" | 47 |
| `Index` | `<!DOCTYPE html>` | 984 |
| `App_numeros` | `<!-- App_numeros: Reto de números -->` | 210 |
| `App_arte` | `<!-- App_arte: Reto de arte y Lienzo libre -->` | 686 |
| `App_musica` | `<!-- App_musica: Reto de música y Estudio libre -->` | 935 |
| `App_naturaleza` | `<!-- App_naturaleza: Reto de naturaleza y Memoria de animales -->` | 1084 |

Si la pestaña Resumen de la hoja muestra `#ERROR!`, ejecuta otra vez `preparar`: rehace sus fórmulas y no toca las pestañas Jugadores ni Uso.

## Si un niño olvida su clave

- **Si la tableta lo recuerda:** entra con ese niño, abre la zona de mayores y pulsa "Ver la clave" o "Cambiar la clave".
- **Si no lo recuerda ninguna:** en la hoja de datos, pestaña Jugadores, busca su nombre y vacía la celda de la columna `secreto`. Después elegid "Ya tengo nombre", escribid su nombre y tocad cuatro dibujos: esos serán la clave nueva. Hacedlo enseguida, porque mientras la celda esté vacía cualquiera que escriba ese nombre puede poner la clave. El historial se conserva.

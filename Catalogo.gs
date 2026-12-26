/**
 * CATÁLOGO: lo único que hay que tocar para añadir una aplicación nueva.
 *
 * 1. Crea en este proyecto un archivo HTML, por ejemplo "App_letras".
 * 2. Añade una línea en APPS con su materia y el nombre de ese archivo.
 * 3. Publica una versión nueva (Implementar > Gestionar implementaciones).
 *
 * Los niveles van dirigidos a niños de 6 a 8 años. Los cambia a mano quien juega.
 *
 * Dentro de la aplicación está disponible el objeto Vega:
 *   Vega.app                   'id' con el que se ha abierto, por si un archivo sirve para varias
 *   Vega.jugador               nombre de quien juega
 *   Vega.nivel                 nivel elegido, de 1 al número de 'niveles' de APPS (5 como máximo, salvo con sinTope: true)
 *   Vega.decir('Hola')         lee en voz alta (segundo dato opcional: 'en' para inglés). Cada frase corta la anterior.
 *                              Devuelve una promesa que se cumple al acabar de hablar: await Vega.decir('Hola')
 *   Vega.terminar({ aciertos: 5, fallos: 1 })
 *                              acaba la partida: el contenedor da las estrellas, la guarda
 *                              y propone subir o bajar de nivel según los aciertos
 *
 *   Vega.vuelta, Vega.semilla  para no repetir ejercicios: rondas ya empezadas de ese nivel y un número al azar
 *   Vega.veces                 rondas que ha terminado en total quien juega
 *
 * Con libre: true la aplicación no da estrellas ni tiene que llamar a Vega.terminar. Entonces lleva también:
 *   lema   lo que pone debajo de su nombre
 *   obra   lo que se pierde al salir, para avisar antes
 * Con medida se cambia lo que cuentan los aciertos en el historial. Si no se pone, son "a la primera".
 *
 * En las frases habladas, mejor sin la "y" suelta: algunas voces la leen como "i griega".
 */
const MATERIAS = [
  { id: 'mates', nombre: 'Reto de números' },
  { id: 'lengua', nombre: 'Reto de letras' },
  { id: 'ingles', nombre: 'Reto de inglés' },
  { id: 'naturaleza', nombre: 'Reto de naturaleza' },
  { id: 'musica', nombre: 'Reto de música' },
  { id: 'arte', nombre: 'Reto de arte' }
];

const APPS = [
  { id: 'numeros', materia: 'mates', nombre: 'Reto de números', archivo: 'App_numeros', niveles: 5 },
  { id: 'arte', materia: 'arte', nombre: 'Reto de arte', archivo: 'App_arte', niveles: 6, sinTope: true, medida: 'puntos de precisión' },
  { id: 'lienzo', materia: 'arte', nombre: 'Lienzo libre', archivo: 'App_arte', libre: true, lema: 'Pinta lo que quieras', obra: 'el dibujo' },
  { id: 'musica', materia: 'musica', nombre: 'Reto de música', archivo: 'App_musica', niveles: 5, medida: 'puntos de precisión' },
  { id: 'estudio', materia: 'musica', nombre: 'Estudio libre', archivo: 'App_musica', libre: true, lema: 'Inventa tu canción', obra: 'la canción' },
  { id: 'naturaleza', materia: 'naturaleza', nombre: 'Reto de naturaleza', archivo: 'App_naturaleza', niveles: 5 },
  { id: 'memoria', materia: 'naturaleza', nombre: 'Memoria de animales', archivo: 'App_naturaleza', niveles: 2, medida: 'puntos de memoria' }
];

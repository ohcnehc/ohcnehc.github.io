/**
 * El planeta de Vega: contenedor de aplicaciones educativas.
 * by @ohcnehc for Vega
 *
 * Las funciones que acaban en "_" son privadas: nadie puede llamarlas desde internet.
 */
const AVATARES = ['gato', 'perro', 'conejo', 'oso', 'rana', 'panda', 'zorro', 'buho'];
const DIBUJOS = ['sol', 'luna', 'casa', 'flor', 'pez', 'barco', 'arbol', 'corazon', 'globo'];
const VERSION = 5;
const COLUMNAS = ['id', 'clave', 'nombre', 'avatar', 'sal', 'secreto', 'creado', 'ultima_partida', 'partidas', 'aciertos', 'fallos', 'estrellas', 'historial', 'permiso'];
const COLUMNAS_PARTIDA = ['ultima_partida', 'partidas', 'aciertos', 'fallos', 'estrellas', 'historial'];
const COLUMNAS_USO = ['fecha', 'app', 'lanzamientos', 'partidas_jugadores', 'partidas_invitados', 'aciertos', 'fallos'];
const CONTENEDOR = '(contenedor)';
const MAX_NIVELES = 5;
const MAX_RECIENTES = 40;
const MAX_INTENTOS = 5;
const MAX_ALTAS_POR_HORA = 300;

/**
 * Ejecuta esta función desde el editor la primera vez y después de cada cambio.
 * Da permiso, crea la hoja de datos si no existe, rehace la pestaña Resumen y comprueba los archivos.
 * No toca a los jugadores ni las estadísticas.
 */
function preparar() {
  const libro = libro_();
  escribirResumen_(libro);
  libro.getSheetByName('Jugadores').getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]);
  semilla_();
  comprobar();
}

/** Dice en el registro si cada archivo está en su sitio y completo. */
function comprobar() {
  const nombres = ['Index'].concat(APPS.map(a => a.archivo)).filter((n, i, todos) => todos.indexOf(n) === i);
  let bien = true;
  nombres.forEach(n => {
    const problema = problemaDe_(n);
    if (problema) bien = false;
    console.log((problema ? 'MAL   ' : 'BIEN  ') + n + (problema ? ': ' + problema : ''));
  });
  console.log(bien ? 'Todo en su sitio, versión ' + VERSION + '. Ya puedes publicar.' : 'NO publiques todavía: vuelve a pegar los archivos marcados con MAL.');
}

function doGet() {
  const pagina = HtmlService.createTemplateFromFile('Index');
  pagina.catalogo = catalogo_();
  return pagina.evaluate()
    .setTitle('El planeta de Vega')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** La página avisa de que se ha abierto el contenedor. */
function anotarVisita() {
  anotar_(CONTENEDOR, { lanzamientos: 1 });
}

/** Y de que se ha abierto un reto. Va aparte para que el reto no espere a las estadísticas. */
function anotarApertura(idApp) {
  const app = APPS.find(a => a.id === idApp);
  if (app) anotar_(app.id, { lanzamientos: 1 });
}

function abrirApp(idApp) {
  const app = APPS.find(a => a.id === idApp);
  if (!app) return { error: 'no_existe' };
  return { html: HtmlService.createTemplateFromFile(app.archivo).getRawContent() };
}

/** Se pregunta antes de elegir animal y clave, para no tener que repetirlos si el nombre está cogido. */
function nombreLibre(nombre) {
  nombre = limpiarNombre_(nombre);
  if (!nombre) return { error: 'nombre_no_valido' };
  return { libre: !buscarFila_('clave', claveNombre_(nombre)) };
}

/** 'permiso' es true cuando una persona adulta ha aceptado que se guarden los datos. Sin él no se crea nada. */
function crearJugador(nombre, avatar, secreto, permiso) {
  nombre = limpiarNombre_(nombre);
  if (!nombre) return { error: 'nombre_no_valido' };
  if (AVATARES.indexOf(avatar) < 0 || !secretoValido_(secreto)) return { error: 'datos_no_validos' };
  if (permiso !== true) return { error: 'falta_permiso' };

  return conCerrojo_(() => {
    const clave = claveNombre_(nombre);
    if (buscarFila_('clave', clave)) return { error: 'nombre_ocupado' };

    const cache = CacheService.getScriptCache();
    const hora = 'altas_' + Math.floor(Date.now() / 3600000);
    const altas = Number(cache.get(hora) || 0);
    if (altas >= MAX_ALTAS_POR_HORA) return { error: 'demasiadas_altas' };
    cache.put(hora, String(altas + 1), 3600);

    const id = 'j_' + Utilities.getUuid();
    const sal = 's_' + Utilities.getUuid();
    const ahora = new Date().toISOString();
    const jugador = {
      id: id, clave: clave, nombre: nombre, avatar: avatar, sal: sal,
      secreto: firmar_(sal + '|' + secreto.join(',')),
      creado: ahora, ultima_partida: '',
      partidas: 0, aciertos: 0, fallos: 0, estrellas: 0,
      historial: JSON.stringify({ apps: {}, recientes: [] }),
      permiso: ahora
    };
    hoja_().appendRow(COLUMNAS.map(c => jugador[c]));
    return { jugador: publico_(jugador) };
  });
}

function entrar(nombre, secreto) {
  nombre = limpiarNombre_(nombre);
  if (!nombre || !secretoValido_(secreto)) return { error: 'no_coincide' };
  const clave = claveNombre_(nombre);

  return conCerrojo_(() => {
    const cache = CacheService.getScriptCache();
    const llaveIntentos = 'intentos_' + firmar_(clave);
    const intentos = Number(cache.get(llaveIntentos) || 0);
    if (intentos >= MAX_INTENTOS) return { error: 'espera' };

    const fila = buscarFila_('clave', clave);
    const jugador = fila && leerFila_(fila);
    // Clave olvidada: si el dueño vacía la celda "secreto" en la hoja, los próximos dibujos serán la clave nueva.
    if (jugador && jugador.secreto === '') {
      ponerSecreto_(fila, jugador, secreto);
      cache.remove(llaveIntentos);
      return { jugador: publico_(jugador), claveNueva: true };
    }
    if (!jugador || jugador.secreto !== firmar_(jugador.sal + '|' + secreto.join(','))) {
      cache.put(llaveIntentos, String(intentos + 1), 600);
      return { error: 'no_coincide' };
    }
    cache.remove(llaveIntentos);
    return { jugador: publico_(jugador) };
  });
}

/** Cambia la clave desde una tableta en la que ya se ha entrado. Las demás tendrán que usar la nueva. */
function cambiarClave(id, llave, secreto) {
  if (!secretoValido_(secreto)) return { error: 'datos_no_validos' };
  return conCerrojo_(() => {
    const encontrado = autorizar_(id, llave);
    if (!encontrado) return { error: 'no_encontrado' };
    ponerSecreto_(encontrado.fila, encontrado.jugador, secreto);
    return { jugador: publico_(encontrado.jugador) };
  });
}

/** Vuelve a entrar en una tableta que ya conoce al jugador. */
function continuar(id, llave) {
  const encontrado = autorizar_(id, llave);
  return encontrado ? { jugador: publico_(encontrado.jugador) } : { error: 'no_encontrado' };
}

function guardarPartida(id, llave, partida) {
  const app = partida && APPS.find(a => a.id === partida.app);
  if (!app) return { error: 'datos_no_validos' };

  return conCerrojo_(() => {
    const encontrado = autorizar_(id, llave);
    if (!encontrado) return { error: 'no_encontrado' };
    const jugador = encontrado.jugador;
    const historial = JSON.parse(jugador.historial);
    const idPartida = String(partida.id || '').slice(0, 20);

    // Si la tableta reintenta un envío que sí llegó, no se cuenta dos veces.
    if (!historial.recientes.some(p => p.id === idPartida)) {
      const aciertos = entero_(partida.aciertos, 999);
      const fallos = entero_(partida.fallos, 999);
      const nueva = {
        id: idPartida, app: app.id, fecha: new Date().toISOString(),
        estrellas: calcularEstrellas_(aciertos, fallos), aciertos: aciertos, fallos: fallos
      };
      const total = historial.apps[app.id] || { veces: 0, mejor: 0, nivel: 1 };
      nueva.nivel = nivelValido_(app, partida.nivel);
      // Rondas seguidas casi perfectas (como mucho un fallo) en el mismo nivel. La página sugiere subir cada tres.
      const mismoNivel = total.nivel === nueva.nivel;
      total.racha = aciertos && fallos <= 1 ? (mismoNivel ? total.racha || 0 : 0) + 1 : 0;
      total.nivel = nueva.nivel;
      total.veces += 1;
      total.mejor = Math.max(total.mejor, nueva.estrellas);
      historial.apps[app.id] = total;
      historial.recientes = [nueva].concat(historial.recientes).slice(0, MAX_RECIENTES);
      jugador.partidas = Number(jugador.partidas) + 1;
      jugador.aciertos = Number(jugador.aciertos) + aciertos;
      jugador.fallos = Number(jugador.fallos) + fallos;
      jugador.estrellas = Number(jugador.estrellas) + nueva.estrellas;
      jugador.ultima_partida = nueva.fecha;
      jugador.historial = JSON.stringify(historial);
      hoja_().getRange(encontrado.fila, COLUMNAS.indexOf('ultima_partida') + 1, 1, COLUMNAS_PARTIDA.length)
        .setValues([COLUMNAS_PARTIDA.map(c => jugador[c])]);
      sinFallar_(() => anotarUso_(app.id, { partidas_jugadores: 1, aciertos: aciertos, fallos: fallos }));
    }
    return { jugador: publico_(jugador) };
  });
}

/** El nivel se sube y se baja a mano; aquí solo se recuerda el último elegido. */
function ponerNivel(id, llave, idApp, nivel) {
  const app = APPS.find(a => a.id === idApp);
  if (!app) return { error: 'datos_no_validos' };
  return conCerrojo_(() => {
    const encontrado = autorizar_(id, llave);
    if (!encontrado) return { error: 'no_encontrado' };
    const historial = JSON.parse(encontrado.jugador.historial);
    const total = historial.apps[app.id] || (historial.apps[app.id] = { veces: 0, mejor: 0 });
    total.nivel = nivelValido_(app, nivel);
    total.racha = 0;
    hoja_().getRange(encontrado.fila, COLUMNAS.indexOf('historial') + 1, 1, 1).setValues([[JSON.stringify(historial)]]);
    return { ok: true };
  });
}

/** Quien entra como invitado no deja historial: solo suma en las estadísticas del día. */
function partidaInvitado(partida) {
  const app = partida && APPS.find(a => a.id === partida.app);
  if (!app) return { error: 'datos_no_validos' };
  const aciertos = entero_(partida.aciertos, 999);
  const fallos = entero_(partida.fallos, 999);
  anotar_(app.id, { partidas_invitados: 1, aciertos: aciertos, fallos: fallos });
  return { ok: true };
}

/** Borra al jugador y todo su historial, sin dejar copia. */
function borrarJugador(id, llave) {
  return conCerrojo_(() => {
    const encontrado = autorizar_(id, llave);
    if (!encontrado) return { error: 'no_encontrado' };
    hoja_().deleteRow(encontrado.fila);
    return { ok: true };
  });
}

/* ---------- Privadas ---------- */

/** Lo que la página necesita saber de Catalogo. */
function catalogo_() {
  return JSON.stringify({
    materias: MATERIAS,
    apps: APPS.map(a => ({
      id: a.id, materia: a.materia, nombre: a.nombre, niveles: maximoNivel_(a),
      libre: !!a.libre, lema: a.lema, obra: a.obra, medida: a.medida
    }))
  }).replace(/</g, '\\u003c');
}

function calcularEstrellas_(aciertos, fallos) {
  if (!(aciertos + fallos)) return 0;
  const parte = aciertos / (aciertos + fallos);
  return parte >= 0.85 ? 3 : parte >= 0.6 ? 2 : 1;
}

function maximoNivel_(app) {
  return app.sinTope ? app.niveles : Math.min(app.niveles || 1, MAX_NIVELES);
}

function nivelValido_(app, nivel) {
  return Math.max(entero_(nivel, maximoNivel_(app)), 1);
}

/** Dice qué le pasa a un archivo HTML del proyecto, o '' si está bien. */
function problemaDe_(nombre) {
  let texto;
  try { texto = HtmlService.createTemplateFromFile(nombre).getRawContent().trim(); }
  catch (e) { return 'falta este archivo, o su nombre no está escrito igual.'; }
  const esIndex = nombre === 'Index';
  if (texto.indexOf(esIndex ? '<!DOCTYPE html>' : '<!-- ' + nombre + ':') !== 0) return 'dentro hay otra cosa, una versión antigua o le falta el principio.';
  if (!texto.endsWith(esIndex ? '</html>' : '</script>')) return 'le falta el final.';
  if (esIndex && texto.indexOf('const VERSION = ' + VERSION + ';') < 0) return 'es de otra versión.';
  return '';
}

/**
 * Suma en las estadísticas sin hacer esperar a nadie. Si en ese momento se está guardando otra cosa,
 * apunta en una fila suelta: el Resumen suma todas las filas, así que las cuentas salen igual.
 */
function anotar_(app, sumas) {
  sinFallar_(() => {
    const cerrojo = LockService.getScriptLock();
    if (!cerrojo.tryLock(300)) {
      libro_().getSheetByName('Uso').appendRow([hoy_(), app].concat(COLUMNAS_USO.slice(2).map(c => sumas[c] || 0)));
      return;
    }
    try {
      anotarUso_(app, sumas);
      SpreadsheetApp.flush();
    } finally {
      cerrojo.releaseLock();
    }
  });
}

function hoy_() {
  return Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd');
}

/** Suma en la fila de hoy de la hoja Uso. Se llama siempre dentro del cerrojo. */
function anotarUso_(app, sumas) {
  const hoja = libro_().getSheetByName('Uso');
  const hoy = hoy_();
  const ultima = hoja.getLastRow();
  // Las filas de hoy están al final. Si hay tantas sueltas que no aparece la suya, se empieza otra.
  const desde = Math.max(2, ultima - APPS.length - 20);
  const filas = ultima < 2 ? [] : hoja.getRange(desde, 1, ultima - desde + 1, COLUMNAS_USO.length).getValues();
  const i = filas.findIndex(f => f[0] === hoy && f[1] === app);
  const fila = i < 0 ? [hoy, app, 0, 0, 0, 0, 0] : filas[i];
  COLUMNAS_USO.forEach((c, n) => { if (sumas[c]) fila[n] = Number(fila[n]) + sumas[c]; });
  if (i < 0) hoja.appendRow(fila);
  else hoja.getRange(desde + i, 1, 1, fila.length).setValues([fila]);
}

/** Las estadísticas nunca deben impedir que se juegue. */
function sinFallar_(tarea) {
  try { tarea(); } catch (e) { console.error(e); }
}

function entero_(valor, maximo) {
  const n = Math.floor(Number(valor));
  return n > 0 ? Math.min(n, maximo) : 0;
}

function limpiarNombre_(nombre) {
  const limpio = String(nombre || '').normalize('NFC').trim().replace(/\s+/g, ' ');
  return /^\p{L}[\p{L}\p{N} ]{1,11}$/u.test(limpio) ? limpio : '';
}

function claveNombre_(nombre) {
  return 'n:' + nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function secretoValido_(secreto) {
  return Array.isArray(secreto) && secreto.length === 4 && secreto.every(d => DIBUJOS.indexOf(d) >= 0);
}

function ponerSecreto_(fila, jugador, secreto) {
  jugador.secreto = firmar_(jugador.sal + '|' + secreto.join(','));
  hoja_().getRange(fila, COLUMNAS.indexOf('secreto') + 1, 1, 1).setValues([[jugador.secreto]]);
}

function publico_(jugador) {
  const historial = JSON.parse(jugador.historial);
  return {
    id: jugador.id, llave: llave_(jugador), nombre: String(jugador.nombre), avatar: jugador.avatar,
    estrellas: Number(jugador.estrellas), apps: historial.apps, recientes: historial.recientes
  };
}

function llave_(jugador) {
  return firmar_('llave|' + jugador.id + '|' + jugador.secreto);
}

function autorizar_(id, llave) {
  if (typeof id !== 'string' || !/^j_[0-9a-f-]{36}$/.test(id)) return null;
  // Si mientras se busca se borra a otro jugador, las filas se mueven: entonces se busca otra vez.
  for (let intento = 0; intento < 3; intento++) {
    const fila = buscarFila_('id', id);
    if (!fila) return null;
    const jugador = leerFila_(fila);
    if (jugador.id === id) return llave === llave_(jugador) ? { fila: fila, jugador: jugador } : null;
  }
  return null;
}

function firmar_(texto) {
  return 'h_' + Utilities.computeHmacSha256Signature(texto, semilla_())
    .map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

/* Google limita cuántas veces al día se leen las propiedades: se leen una sola vez en cada llamada. */
let propiedades_ = null;

function propiedad_(nombre) {
  propiedades_ = propiedades_ || PropertiesService.getScriptProperties().getProperties();
  return propiedades_[nombre];
}

function ponerPropiedad_(nombre, valor) {
  PropertiesService.getScriptProperties().setProperty(nombre, valor);
  propiedades_ = null;
}

function semilla_() {
  if (!propiedad_('SEMILLA')) ponerPropiedad_('SEMILLA', Utilities.getUuid() + Utilities.getUuid());
  return propiedad_('SEMILLA');
}

function hoja_() {
  return libro_().getSheetByName('Jugadores');
}

let libroAbierto_ = null;

function libro_() {
  if (libroAbierto_) return libroAbierto_;
  const id = propiedad_('HOJA');
  return (libroAbierto_ = id ? SpreadsheetApp.openById(id) : crearLibro_());
}

function crearLibro_() {
  const libro = SpreadsheetApp.create('El planeta de Vega (datos)');

  libro.getSheets()[0].setName('Resumen');
  escribirResumen_(libro);

  const jugadores = libro.insertSheet('Jugadores');
  jugadores.getRange('A:H').setNumberFormat('@');
  jugadores.getRange('M:N').setNumberFormat('@');
  jugadores.appendRow(COLUMNAS);
  jugadores.setFrozenRows(1);

  const uso = libro.insertSheet('Uso');
  uso.getRange('A:B').setNumberFormat('@');
  uso.appendRow(COLUMNAS_USO);
  uso.setFrozenRows(1);

  ponerPropiedad_('HOJA', libro.getId());
  return libro;
}

/**
 * Las fórmulas no llevan ningún separador de argumentos: así valen en hojas en español (;) y en inglés (,).
 * No toca las pestañas Jugadores y Uso.
 */
function escribirResumen_(libro) {
  const resumen = libro.getSheetByName('Resumen');
  if (!resumen) return;
  resumen.getRange(1, 1, 7, 2).setValues([
    ['Estadísticas de El planeta de Vega', ''],
    ['Usuarios creados', '=COUNTA(Jugadores!A2:A)'],
    ['Veces que se ha abierto el contenedor', '=SUMPRODUCT((Uso!B2:B="' + CONTENEDOR + '")*Uso!C2:C)'],
    ['Veces que se ha abierto una aplicación', '=SUM(Uso!C2:C)-B3'],
    ['Partidas terminadas por usuarios', '=SUM(Uso!D2:D)'],
    ['Partidas terminadas por invitados', '=SUM(Uso!E2:E)'],
    ['Porcentaje de aciertos', '=IFERROR(SUM(Uso!F2:F)/(SUM(Uso!F2:F)+SUM(Uso!G2:G)))']
  ]);
  resumen.getRange('B7').setNumberFormat('0%');
  resumen.getRange('A1').setFontWeight('bold');
  resumen.setColumnWidth(1, 300);
}

function buscarFila_(columna, valor) {
  const hoja = hoja_();
  const ultima = hoja.getLastRow();
  if (ultima < 2) return 0;
  const celda = hoja.getRange(2, COLUMNAS.indexOf(columna) + 1, ultima - 1, 1)
    .createTextFinder(valor).matchEntireCell(true).findNext();
  return celda ? celda.getRow() : 0;
}

function leerFila_(fila) {
  const valores = hoja_().getRange(fila, 1, 1, COLUMNAS.length).getValues()[0];
  const jugador = {};
  COLUMNAS.forEach((c, i) => { jugador[c] = valores[i]; });
  return jugador;
}

function conCerrojo_(tarea) {
  const cerrojo = LockService.getScriptLock();
  if (!cerrojo.tryLock(10000)) return { error: 'ocupado' };
  try {
    const resultado = tarea();
    SpreadsheetApp.flush();
    return resultado;
  } finally {
    cerrojo.releaseLock();
  }
}

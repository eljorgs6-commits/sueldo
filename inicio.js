// ===== Arranque: pantallas, menú, cómo se dibuja todo y lo primero que hace la app =====
// Este archivo va de último: aquí se junta todo lo de los demás.

// Pantallas. Las que tienen nombre salen en el menú de abajo.
const VISTAS = {
  hoy: ['🏠<br>Hoy', vHoy], calendario: ['📅<br>Calendario', vCalendario], creditos: ['💳<br>Deudas', vCreditos],
  datos: ['📊<br>Datos', vDatos], todo: ['🎯<br>Metas', vTodo], consejos: ['', vConsejos],
  ajustes: ['', vAjustes], nueva: ['', vNueva], auto: ['', vAuto]
};
// Título que aparece arriba al bajar la pantalla
const NOMBRE_VISTA = { hoy: 'Hoy', calendario: 'Calendario', creditos: 'Deudas', datos: 'Datos', consejos: 'Consejos', todo: 'Metas', ajustes: 'Ajustes', auto: 'Automatizaciones', nueva: 'Nueva categoría' };

// Paleta: los colores escritos en mayúscula pasan a las variables de estilos.css (cambian con el tema)
const COLOR = {
  '#6B46B5': '--c1', '#3FA7C4': '--c2', '#D9A21B': '--c3', '#2B6CB0': '--c4', '#E07B1A': '--c5', '#C73E3A': '--c6', '#2F8F55': '--c7',
  '#B0357A': '--c8', '#8A6A2F': '--c9', '#F7A03C': '--n', '#B79BE8': '--h1', '#65459F': '--h2', '#A3261F': '--rojo'
};
const pintarColor = t => t.replace(/#[0-9A-F]{6}/g, x => COLOR[x] ? `var(${COLOR[x]})` : x);
// Si tienes "Ocultar montos" encendido, tapa los valores
const tapar = t => oculto() ? t.replace(/\$\d[\d.]*/g, () => '$•••') : t;

// Dibuja la pantalla completa. Se llama después de cada cambio.
function pintar() {
  // Recuerda qué secciones plegables estaban abiertas para no cerrarlas al actualizar
  const abiertas = [...document.querySelectorAll('details[id][open]')].map(d => d.id);
  cargarCats();
  if (vista === 'nueva' && !NC) vista = 'hoy';

  // Pantalla principal
  let t = pintarColor(W ? vGuia() : VISTAS[vista][1]());
  if (!W && vista !== 'ajustes') t = tapar(t);
  // Estilo B: emojis en el contenido; íconos de línea solo en el menú, el encabezado y las filas de Ajustes
  pintarEn($('app'), (PRUEBA ? vPrueba() : '') + t, true);
  abiertas.forEach(id => { const d = $(id); if (d) d.open = true; });

  // Encabezado y menú
  document.body.classList.toggle('en-prueba', PRUEBA);
  $('ojo').textContent = oculto() ? '🙈' : '👁️';
  iconizar($('cabeza'));
  $('tit').textContent = W ? '' : NOMBRE_VISTA[vista] || '';
  $('nav').innerHTML = W ? '' : Object.entries(VISTAS).filter(([, v]) => v[0]).map(([k, v]) => `<button data-a="ver" data-v="${k}" aria-pressed="${k === vista}">${v[0]}</button>`).join('');
  $('nav').hidden = !!W;
  iconizar($('nav'));

  // Hoja que sube desde abajo (anotar, editar o pegar respaldo)
  const cont = !hoja ? '' : hoja.tipo === 'registro' ? vRegistro() : hoja.tipo === 'editar' ? vEditar() : hoja.tipo === 'empezar' ? vEmpezar() : hoja.tipo === 'consejo' ? vConsejoHoy() : hoja.tipo === 'avisos' ? vAvisosHoja() : vRestaurarHoja();
  if (hoja && !cont) hoja = null;
  const h = hoja?.tipo === 'restaurar' ? pintarColor(cont) : tapar(pintarColor(cont));
  pintarEn($('hoja'), hoja ? `<div class="fondo ${hoja.anim ? 'entra' : ''}" data-a="cerrarHoja"></div><div class="panel ${hoja.anim ? 'entra' : ''}" role="dialog" aria-modal="true" aria-label="${{ empezar: 'Para empezar bien', consejo: 'Tu consejo de hoy', avisos: 'Avisos' }[hoja.tipo] || 'Anotar'}"><div class="asa" aria-hidden="true"></div>${h}</div>` : '', false);
  if (hoja) hoja.anim = false;
  document.body.classList.toggle('con-hoja', !!hoja);

  // Botón ＋ (no sale en las preguntas, en la hoja ni en Ajustes)
  $('fab').hidden = !!W || !!hoja || ['nueva', 'auto', 'ajustes'].includes(vista) || !S.mes;

  // Confeti y logros nuevos
  celebrar();
  // Botón atrás de Android y la lista para empezar
  sincronizarAtras();
  marcarEmpezar();
}

// Cambia solo lo que cambió en la pantalla, en vez de borrarla y dibujarla de nuevo.
// Así no titila al tocar algo (los emojis y las barras se quedan quietos).
function morfar(viejo, nuevo) {
  const b = [...nuevo.childNodes], ids = new Set(b.filter(n => n.nodeType === 1 && n.id).map(n => n.id));
  b.forEach((n, i) => {
    let o = viejo.childNodes[i];
    // Las tarjetas con nombre (id) se buscan por su nombre aunque hayan cambiado de lugar
    if (n.nodeType === 1 && n.id) {
      const igual = [...viejo.children].find(c => c.id === n.id);
      if (!igual) return viejo.insertBefore(n, o || null);
      if (igual !== o) { viejo.insertBefore(igual, o || null); o = igual; }
    } else if (o && o.nodeType === 1 && o.id && ids.has(o.id)) return viejo.insertBefore(n, o);
    if (!o) return viejo.appendChild(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && o.id !== n.id)) return viejo.replaceChild(n, o);
    if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
    // Atributos (las secciones plegables recuerdan si estaban abiertas)
    for (const at of [...o.attributes]) if (!n.hasAttribute(at.name) && !(at.name === 'open' && o.nodeName === 'DETAILS')) o.removeAttribute(at.name);
    for (const at of [...n.attributes]) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
    // Campos: quedan como los pide la pantalla nueva (igual que antes)
    if (o.nodeName === 'INPUT') { if (/^(checkbox|radio)$/.test(o.type)) o.checked = n.hasAttribute('checked'); else { const v = n.getAttribute('value') || ''; if (o.value !== v) o.value = v; } }
    if (o.nodeName === 'TEXTAREA') { if (o.value !== n.textContent) o.value = n.textContent; return; }
    const sel = o.nodeName === 'SELECT' ? (n.querySelector('option[selected]') || n.querySelector('option'))?.getAttribute('value') : null;
    morfar(o, n);
    if (sel !== null && sel !== undefined && o.value !== sel) o.value = sel;
  });
  while (viejo.childNodes.length > b.length) viejo.removeChild(viejo.lastChild);
}
function pintarEn(el, html, ios) {
  const t = document.createElement('template'); t.innerHTML = html;
  if (ios) t.content.querySelectorAll('.ico.ios').forEach(iconizar);
  dibujarEmojis(t.content);
  morfar(el, t.content);
}

// ---------- Lo primero que hace la app al abrir ----------
addEventListener('scroll', () => $('cabeza').classList.toggle('scroll', scrollY > 70), { passive: true });
addEventListener('hashchange', leerEnlace);
if (!S.mes) abrirGuia();
if (aplicarRecurrentes()) guardar();
// Si ya tenías quincena registrada, le meto lo de las metas con fecha
if (S.q[actual()] && !S.q[actual()].plan.metas && Object.keys(metasDe(actual())).length) { recalcular(true); guardar(); }
// La meta que tenías antes (una sola) pasa a la lista de metas con lo que ya llevabas ahorrado
if (S.metas.some(m => m.mig)) {
  S.metas.forEach(m => { if (m.mig) { m.ap = Math.min(Math.max(0, Math.floor(ahorrado())), m.total); m.e = m.e || emo(m.n, '🎯'); delete m.mig; } });
  guardar();
}
if (leerPref('pin', '')) { pinModo = 'abrir'; pintarCandado(); }
pintar();
leerEnlace();
// Pantalla de carga: dura unos 2 segundos para que se alcance a ver la animación.
// Si la app se abrió desde un atajo (gasto, sueldo, tarjeta) es más corta, para que anotar sea rápido.
(() => {
  const c = $('carga'); if (!c) return;
  const rapido = matchMedia('(prefers-reduced-motion: reduce)').matches || /^#(pago|sueldo|tarjeta|ingreso|puedo|abrir)=/.test(location.hash) || pendiente;
  setTimeout(() => {
    c.classList.add('fuera'); setTimeout(() => c.remove(), 450);
    // Si no se abrió desde un atajo, sale el consejo del día
    if (!rapido) setTimeout(consejoInicial, 700);
  }, Math.max(0, (rapido ? 900 : 2100) - performance.now()));
})();
// Pide "guardado permanente" para que el navegador no borre tus datos por su cuenta.
// Se pide al abrir y otra vez con tu primer toque (algunos navegadores solo lo dan así).
let permanente = false;
const pedirPermanente = () => navigator.storage?.persist?.().then(ok => { if (ok !== permanente) { permanente = ok; if (vista === 'ajustes') pintar(); } }).catch(() => {});
navigator.storage?.persisted?.().then(ok => { permanente = ok; if (!ok) pedirPermanente(); }).catch(() => {});
document.addEventListener('click', () => { if (!permanente) pedirPermanente(); }, { once: true });
// Guarda los archivos de la app en el celular para que abra sin internet (ver sw.js)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

// ===== Para empezar bien, recordatorios, respaldo en archivo y cosas de Android =====
// Aquí está: la lista "Para empezar bien", el archivo de recordatorios para el calendario,
// el respaldo de un toque (guardar y recuperar un archivo), el aviso cada 15 días,
// el botón "atrás" de Android y los accesos rápidos del ícono.

const ANDROID = /Android/i.test(navigator.userAgent);
const INSTALADA = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const diasDesde = f => f ? Math.round((enFecha(hoyF()) - enFecha(f)) / 864e5) : null;

// Android deja instalar la app con un botón propio (en iPhone se hace desde Compartir)
let pedirInstalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedirInstalar = e; if (vista === 'hoy' && !hoja) pintar(); });
addEventListener('appinstalled', () => { pedirInstalar = null; guardarPref('instalada', hoyF()); pintar(); });

// ---------- Entregar un archivo: compartir (guardar en Archivos, Drive, WhatsApp...) o descargar ----------
async function entregar(nombre, tipo, texto, compartir) {
  const archivo = new File([texto], nombre, { type: tipo });
  if (compartir && navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: nombre }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(archivo), a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

// ---------- 💾 Respaldo de un toque ----------
const nombreRespaldo = () => `Rinde respaldo ${hoyF()}.json`;
async function guardarRespaldo() {
  if (PRUEBA) return toast('🧪 En modo prueba no se hacen respaldos');
  const ok = await entregar(nombreRespaldo(), 'application/json', JSON.stringify(S), true);
  if (!ok) return;
  guardarPref('respaldo', hoyF());
  toast(ANDROID ? '💾 Respaldo listo. Guárdalo en Drive o en tu correo' : '💾 Respaldo listo. Guárdalo en Archivos → iCloud Drive');
  pintar();
}
// Recuperar: abre el selector de archivos del celular
function abrirRespaldo() {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = '.json,application/json,text/plain';
  i.onchange = () => { const f = i.files[0]; if (!f) return; f.text().then(restaurarDesde).catch(() => toast('No pude leer ese archivo')); };
  i.click();
}

// Aviso en Hoy cuando pasan 15 días sin respaldo
function vAvisoRespaldo() {
  if (PRUEBA || W || !S.mes) return '';
  const hace = diasDesde(leerPref('respaldo', '')), luego = diasDesde(leerPref('resp-luego', ''));
  if (luego !== null && luego < 3) return '';
  const tieneDatos = S.pagos.length >= 3 || Object.keys(S.q).length > 0;
  if (hace === null ? !tieneDatos || !leerPref('empezar', '') : hace < 15) return '';
  return `<div class="k g aviso-resp" id="aviso-resp"><div class="f">${ico('💾')}<span style="flex:1"><b>${hace === null ? 'Aún no tienes respaldo' : `Hace ${hace} días no haces respaldo`}</b><br><span class="m">Si pierdes o cambias el celular, con el respaldo recuperas todo.</span></span></div>
    <div class="d"><button class="p" data-a="respaldoArchivo">💾 Hacerlo ahora</button><button data-a="respaldoLuego">Más tarde</button></div></div>`;
}

// ---------- 🔔 Recordatorios en el calendario (archivo .ics) ----------
// Se agregan al calendario del celular y suenan aunque no abras Rinde.
const CAL_OPC = [['pago', '💵', 'Días de pago', 'Registrar el sueldo y separar', true], ['fijos', '🧾', 'Pagos fijos', 'Te avisa 2 días antes y el mismo día', true],
  ['cred', '💳', 'Cuotas de créditos', 'Solo las que te faltan', true], ['metas', '🎯', 'Metas y apartados', 'Una semana antes de la fecha (SOAT, impuestos...)', true],
  ['resp', '💾', 'Respaldo', 'Un domingo sí y otro no, 7 p.m.', true], ['noche', '📝', 'Anotar gastos', 'Todas las noches a las 9 p.m.', false]];
const calOn = k => { const v = leerPref('cal-' + k, ''); return v ? v === 'si' : CAL_OPC.find(o => o[0] === k)[4]; };
const icsTxt = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, '\\n');
const plano = f => f.replace(/-/g, '');
// Primer día desde hoy que cae en ese día del mes
function proximoDia(d) {
  const h = hoyF();
  for (let i = 0; i < 3; i++) {
    const [a, m] = h.split('-').map(Number), mm = m + i, mes = `${a + Math.floor((mm - 1) / 12)}-${dd((mm - 1) % 12 + 1)}`;
    const dia = Math.min(d, ultimo(mes)), f = `${mes}-${dd(dia)}`;
    if (f >= h) return f;
  }
  return h;
}
// Día 29, 30 o 31: en meses más cortos cae el último día (ej. el 30 cae el 28 en febrero)
const diaRegla = d => d >= 29 ? Array.from({ length: d - 27 }, (_, i) => 28 + i).join(',') + ';BYSETPOS=-1' : d;
function evento(uid, f, hora, titulo, desc, regla, alarmas) {
  const [hh, mi] = hora.split(':').map(Number), fin = `${dd(hh + Math.floor((mi + 15) / 60))}${dd((mi + 15) % 60)}00`;
  return ['BEGIN:VEVENT', `UID:${uid}@rinde`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${plano(f)}T${dd(hh)}${dd(mi)}00`, `DTEND:${plano(f)}T${fin}`, ...(regla ? [`RRULE:${regla}`] : []),
    `SUMMARY:${icsTxt(titulo)}`, `DESCRIPTION:${icsTxt(desc)}`, `URL:${location.origin + location.pathname}`,
    ...alarmas.flatMap(t => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTxt(titulo)}`, `TRIGGER:${t}`, 'END:VALARM']), 'END:VEVENT'];
}
function textoCalendario() {
  const ev = [], conM = m => oculto() ? '' : `: ${pesos(m)}`, app = 'Abre Rinde: ' + location.origin + location.pathname;
  if (calOn('pago')) diasPago().forEach((d, i) => { const r = diaRegla(d);
    ev.push(...evento(`pago${i}`, proximoDia(d), '08:00', '💵 Hoy te pagan: registra tu sueldo en Rinde', `Registra lo que llegó y separa tu plata (arriendo, ahorro, imprevistos y metas).\n${app}`, `FREQ=MONTHLY;BYMONTHDAY=${r}`, ['PT0M'])); });
  S.cuentas.filter(activa).forEach(c => {
    if (!c.d || (c.t === 'r' ? !calOn('fijos') : !calOn('cred'))) return;
    const r = diaRegla(c.d), cred = c.t === 'c';
    ev.push(...evento(`cuenta-${c.id}`, vence(c).f, '09:00', `${emo(c.n, cred ? '💳' : '🧾')} ${cred ? 'Cuota' : 'Pagar'} ${c.n}${conM(c.m)}`,
      `Cuando lo pagues, márcalo en Rinde con "Ya pagué".\n${app}`, `FREQ=MONTHLY;BYMONTHDAY=${r}${cred ? `;COUNT=${Math.max(1, c.faltan)}` : ''}`, ['-P2D', 'PT0M']));
  });
  if (calOn('metas')) S.metas.filter(m => m.f && !m.hecha && m.f >= hoyF()).forEach(m =>
    ev.push(...evento(`meta-${m.id}`, m.f, '09:00', m.pago ? `${m.e || '🛡️'} Pagar ${m.n}` : `${m.e || '🎯'} Meta ${m.n}: hoy es la fecha`,
      m.pago ? `Ya lo tienes apartado en Rinde. Cuando lo pagues, toca "Ya lo pagué".\n${app}` : `Revisa en Rinde cuánto llevas de tu meta.\n${app}`, m.cada ? `FREQ=MONTHLY;INTERVAL=${m.cada}` : null, ['-P7D', 'PT0M'])));
  if (calOn('fijos')) S.prest.filter(p => !p.hecho && p.cobrar && p.cobrar >= hoyF()).forEach(p =>
    ev.push(...evento(`prest-${p.id}`, p.cobrar, '10:00', p.tipo === 'me' ? `💸 Cobrarle a ${p.quien}${conM(p.m - p.ab)}` : `🧾 Pagarle a ${p.quien}${conM(p.m - p.ab)}`, `En Rinde: Créditos → Plata prestada.\n${app}`, null, ['PT0M'])));
  if (calOn('resp')) { const d = new Date(hoyF() + 'T12:00'); d.setDate(d.getDate() + (7 - d.getDay()) % 7);
    ev.push(...evento('respaldo', fecha(d), '19:00', '💾 Haz tu respaldo de Rinde', `En Rinde: Ajustes → Respaldo → Guardar respaldo.\n${app}`, 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU', ['PT0M'])); }
  if (calOn('noche')) ev.push(...evento('noche', hoyF(), '21:00', '📝 ¿Qué gastaste hoy? Anótalo en Rinde', app, 'FREQ=DAILY', ['PT0M']));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rinde//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Rinde', ...ev, 'END:VCALENDAR'].join('\r\n');
}
const cuantosRecordatorios = () => (textoCalendario().match(/BEGIN:VEVENT/g) || []).length;
async function bajarCalendario(compartir) {
  if (!cuantosRecordatorios()) return toast('Marca al menos un tipo de recordatorio');
  const ok = await entregar('Rinde recordatorios.ics', 'text/calendar', textoCalendario(), compartir);
  if (!ok) return;
  if (!PRUEBA) guardarPref('cal', hoyF());
  toast(ANDROID ? '🔔 Abre el archivo descargado y elige tu calendario' : '🔔 Toca "Agregar todo" para ponerlos en tu calendario');
  if (vista === 'ajustes' || vista === 'hoy') setTimeout(pintar, 400);
}
function vCalendarioRec() {
  const hecho = leerPref('cal', '');
  return `<p class="m">Se guardan en el calendario de tu celular y <b>suenan aunque no abras Rinde</b>. Elige cuáles:</p>
    ${CAL_OPC.map(([k, e, t, s]) => `<label class="switch"><span><b>${e} ${t}</b><br><span class="m">${s}</span></span><input type="checkbox" data-cal="${k}" ${calOn(k) ? 'checked' : ''}></label>`).join('')}
    <button class="p" data-a="calendarioRec">🔔 Agregar a mi calendario</button>
    <button data-a="calendarioRec" data-v="compartir">📤 Compartir el archivo</button>
    <p class="m">${hecho ? `✅ Los agregaste ${diasDesde(hecho) === 0 ? 'hoy' : `hace ${diasDesde(hecho)} días`}. ` : ''}Si cambias tus pagos o días, borra los recordatorios viejos de Rinde en tu calendario y vuelve a agregarlos.</p>`;
}
document.addEventListener('change', e => { const k = e.target.dataset?.cal; if (k) guardarPref('cal-' + k, e.target.checked ? 'si' : 'no'); });

// ---------- 🔔 Avisos: en Hoy un solo renglón con el más importante; al tocarlo salen todos ----------
function listaAvisos(sinPerfil = '', c = consejos()[0]) {
  const urgente = c && /mal|ojo/.test(c[0]) ? `<div class="k ${c[0]}" id="consejo"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>` : '';
  // En orden de importancia
  return [vCobrosHoy(), urgente, vAvisoRespaldo(), avisoResumenMes(), vAvisoEmpezar(), sinPerfil].filter(Boolean);
}
// Título corto de un aviso: lo primero en negrita
const tituloAviso = h => { const b = (h.match(/<b>([\s\S]*?)<\/b>/) || [, ''])[1].replace(/<[^>]+>/g, '').trim(); return b; };
function vAvisoUno(sinPerfil, c) {
  if (W || PRUEBA) return '';
  const l = listaAvisos(sinPerfil, c); if (!l.length) return '';
  const t = tituloAviso(l[0]), m = t.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u);
  return `<button class="k aviso-uno" id="avisos" data-a="abrirHoja" data-v="avisos"><span class="ae-e">${m ? m[1] : '🔔'}</span><span class="ae-t"><b>${html(m ? m[2] : t)}</b>${l.length > 1 ? `<span class="m"> y ${l.length - 1} ${l.length === 2 ? 'aviso más' : 'avisos más'}</span>` : ''}</span><span class="flecha">›</span></button>`;
}
function vAvisosHoja() {
  const sinPerfil = S.mes && !S.perfil.foco ? `<div class="k g info" id="perfil-k"><b>✨ Personaliza Rinde</b><span>Contesta 3 preguntas rápidas y te creo las categorías de lo que más se te va.</span><button class="p" data-a="perfil">Empezar</button></div>` : '';
  const l = listaAvisos(sinPerfil);
  return `<div class="g avisos-hoja"><div class="f"><h2 style="flex:1">🔔 Avisos</h2><button class="redondo gris" data-a="cerrarHoja" aria-label="Cerrar">✕</button></div>
    ${l.join('') || '<p class="m">✨ Todo al día. No tienes avisos.</p>'}</div>`;
}

// ---------- 🚀 Lista "Para empezar bien" ----------
function pasosEmpezar() {
  const k = actual(), x = quincena(k), hay = !!S.q[k], sep = separado(x);
  const separo = hay && listaSeparar(x, k).every(f => sep[f[0]] || !Math.round(f[2]));
  const auto = ANDROID ? ['pago', 'sueldo', 'tarjeta', 'ingreso', 'puedo'].some(a => leerPref('auto-' + a, '')) : !!leerPref('auto-pago', '');
  const instalar = INSTALADA() || !!leerPref('instalada', '');
  return [
    ['instalar', '📲', 'Instala Rinde en tu pantalla de inicio', instalar,
      ANDROID ? 'Se abre como una app y funciona sin internet.' : 'Hazlo primero: en iPhone la app instalada guarda sus datos aparte de Safari.',
      pedirInstalar ? `<button class="chico p" data-a="instalarApp">Instalar</button>` : `<button class="chico" data-a="comoInstalar">Cómo</button>`],
    ['prueba', '🧹', 'Borra lo que anotaste de prueba', !!leerPref('emp-prueba', ''), 'Si probaste con datos de mentira, empieza de cero.',
      `<button class="chico" data-a="irAjuste" data-v="borrar">Borrar</button><button class="chico" data-a="empMarcar" data-v="prueba">No probé</button>`],
    ['sueldo', '💵', 'Registra tu sueldo', hay, 'Cuando te paguen, escribe cuánto llegó.', `<button class="chico" data-a="irSeccion" data-v="sueldo">Ir</button>`],
    ['separar', '✂️', 'Separa tu plata', separo, 'Marca cada parte cuando la pases a su cuenta o bolsillo.', `<button class="chico" data-a="irSeccion" data-v="separar">Ir</button>`],
    ['auto', ANDROID ? '🤖' : '🗣️', ANDROID ? 'Activa el anotado automático' : 'Arma "Oye Siri, pago"', auto,
      ANDROID ? 'Con MacroDroid, las compras con tarjeta se anotan solas.' : 'Dices el gasto y queda anotado.', `<button class="chico" data-a="ver" data-v="auto">Armar</button>`],
    ['cal', '🔔', 'Agrega los recordatorios al calendario', !!leerPref('cal', ''), 'Días de pago, pagos fijos, cuotas y metas.', `<button class="chico" data-a="irAjuste" data-v="cal">Agregar</button>`],
    ['pin', '🔒', 'Ponle PIN (opcional)', !!leerPref('pin', '') || !!leerPref('emp-pin', ''), 'Pide 4 números al abrir Rinde.',
      `<button class="chico" data-a="pinCrear">Poner</button><button class="chico" data-a="empMarcar" data-v="pin">No quiero</button>`],
    ['resp', '💾', 'Haz tu primer respaldo', !!leerPref('respaldo', ''), 'Un archivo con tus datos, por si cambias de celular.', `<button class="chico" data-a="respaldoArchivo">Hacer</button>`]
  ];
}
// En Hoy solo sale un aviso corto con el siguiente paso; la lista completa se abre al tocarlo
function vAvisoEmpezar() {
  if (W || !S.mes || PRUEBA || leerPref('empezar', '') === 'listo') return '';
  const p = pasosEmpezar(), n = p.filter(x => x[3]).length, sig = p.find(x => !x[3]);
  if (!sig) return `<div class="k aviso-emp" id="aviso-emp"><span class="ae-t">🎉 <b>¡Rinde quedó armado!</b></span><button class="chico" data-a="empezarListo">Listo</button></div>`;
  return `<div class="k aviso-emp" id="aviso-emp"><button class="ae-abrir" data-a="abrirHoja" data-v="empezar"><span class="ae-t">🚀 <b>Deja Rinde listo</b> <span class="m">· ${n} de ${p.length}</span><br><span class="m">Sigue: ${sig[2]}</span></span><span class="flecha">›</span></button>
    <button class="ae-x" data-a="empezarListo" aria-label="Ocultar">✕</button></div>`;
}
function vEmpezar() {
  if (W || !S.mes || PRUEBA) return '';
  const p = pasosEmpezar(), n = p.filter(x => x[3]).length;
  if (n === p.length) return `<div class="k g bien"><b>🎉 ¡Rinde quedó armado!</b><span class="m">Hiciste todos los pasos. Ahora solo anota y separa cada quincena.</span><button class="p" data-a="empezarListo">Quitar esta lista</button></div>`;
  return `<div class="g empezar" id="empezar"><div class="f"><h2>🚀 Para empezar bien</h2><span class="pill">${n} de ${p.length}</span><button class="redondo gris" data-a="cerrarHoja" aria-label="Cerrar">✕</button></div>
    <div class="barra-emp"><i style="width:${Math.round(n / p.length * 100)}%"></i></div>
    ${p.filter(x => !x[3]).map(([k, e, t, ok, nota, btn], i) => `<div class="f it paso ${i ? '' : 'sigue'}">${ico(e)}<span style="flex:1"><b>${t}</b>${i ? '' : `<br><span class="m">${nota}</span>`}</span><span class="acc">${btn}</span></div>`).join('')}
    ${n ? `<p class="m hechos">✅ Ya hiciste: ${p.filter(x => x[3]).map(x => x[2].replace(/ \(opcional\)/, '')).join(' · ')}</p>` : ''}
    <button class="enlace-h" data-a="empezarListo">No mostrar más el aviso</button></div>`;
}

Object.assign(ACC, {
  respaldoArchivo: guardarRespaldo,
  respaldoAbrir: abrirRespaldo,
  respaldoLuego() { guardarPref('resp-luego', hoyF()); pintar(); },
  calendarioRec(v) { bajarCalendario(v === 'compartir'); },
  empMarcar(v) { guardarPref('emp-' + v, hoyF()); pintar(); },
  empezarListo() { guardarPref('empezar', 'listo'); if (hoja?.tipo === 'empezar') hoja = null; pintar(); },
  instalarApp() { if (!pedirInstalar) return ACC.comoInstalar(); pedirInstalar.prompt(); pedirInstalar.userChoice.finally(() => { pedirInstalar = null; pintar(); }); },
  comoInstalar() {
    alert(ANDROID ? '📲 En Chrome toca el menú ⋮ (arriba a la derecha) → "Instalar app" o "Agregar a la pantalla principal".'
      : '📲 En Safari toca Compartir (el cuadro con la flecha) → "Agregar a inicio".\n\nOjo: la app instalada empieza vacía. Antes haz un respaldo aquí y luego recupéralo allá.');
  },
  irAjuste(v) { hoja = null; vista = 'ajustes'; pintar(); const d = $('aj-' + v); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); } },
  irSeccion(v) { if (hoja) { hoja = null; pintar(); } const el = $(v); if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (el.focus && el.tagName === 'INPUT') setTimeout(() => el.focus({ preventScroll: true }), 400); }
});
// La primera vez que se ve la lista queda anotado (el aviso de respaldo espera a que exista la lista)
const marcarEmpezar = () => { if (S.mes && !PRUEBA && !leerPref('empezar', '')) guardarPref('empezar', 'visto'); };

// ---------- Botón "atrás" de Android ----------
// Si hay una hoja abierta la cierra; si estás en otra pestaña vuelve a Hoy (o a Ajustes desde Automatizaciones).
let ignorarAtras = false;
function sincronizarAtras() {
  if (ignorarAtras) return;   // ya hay un "atrás" en camino: no se pide otro (se saldría de la app)
  const fuera = !W && (!!hoja || vista !== 'hoy');
  const marcado = history.state?.rinde;
  if (fuera && !marcado) history.pushState({ rinde: 1 }, '');
  else if (!fuera && marcado) { ignorarAtras = true; history.back(); }
}
addEventListener('popstate', () => {
  if (ignorarAtras) { ignorarAtras = false; sincronizarAtras(); return; }
  if (hoja) return ACC.cerrarHoja();
  if (!W && vista !== 'hoy') { vista = vista === 'auto' ? 'ajustes' : vista === 'consejos' ? 'todo' : 'hoy'; pintar(); scrollTo(0, 0); }
});

// ---------- Accesos rápidos del ícono (Android: dejar presionado el ícono) ----------
function abrirAcceso(que) {
  vista = 'hoy';
  if (que === 'calendario') { vista = 'calendario'; return pintar(); }
  R = { ...R, tipo: que === 'ingreso' ? 'ingreso' : 'gasto', n: '', m: '', cat: null };
  ACC.abrirHoja();
  if (que === 'puedo') toast('🤔 Escribe qué quieres y el precio, y toca ¿Puedo?');
}

// ---------- 🤖 Automatizaciones en Android ----------
// Android no tiene la app Atajos. Lo mismo se hace con MacroDroid (gratis en Play Store) y los mismos enlaces de Rinde.
function vAutoAndroid() {
  const url = RINDE_URL(), corto = url.replace(/^https?:\/\//, '');
  const macro = (palabra, ejemplo, enlace) => [
    `Toca este botón: ${copiarEnlace(enlace)}`,
    'Instala <b>MacroDroid</b> desde Play Store (es gratis) y ábrelo. Cuando te pida permiso para <b>leer notificaciones</b>, dáselo.',
    'Toca <b>Agregar macro</b> (el ＋). Ponle de nombre: <b>Rinde ' + palabra + '</b>.',
    `En <b>Disparadores</b> toca <b>＋</b> → <b>Eventos del dispositivo</b> → <b>Notificación</b> → <b>Notificación recibida</b>. Elige la app de tu banco y en el texto pon <b>Contiene</b>: <b>${palabra}</b>.`,
    'En <b>Acciones</b> toca <b>＋</b> → <b>Aplicaciones</b> → <b>Abrir sitio web / HTTP GET</b>. Elige <b>Abrir sitio web</b>.',
    'En la dirección <b>pega</b> el enlace. Justo después, sin espacio, toca <b>…</b> (texto mágico) y elige el <b>texto de la notificación</b>.',
    `Guarda con el ✓. Desde ahora, cuando llegue un aviso como "${ejemplo}", Rinde se abre y lo anota.`];
  const queda = (h, palabra) => asiQueda('Así debe quedar la macro:', [['🔔', 'Notificación recibida', `De tu banco · contiene "${palabra}"`], ['🌐', 'Abrir sitio web', `${corto}#${h}= + texto de la notificación`]]);
  const falla = ['Mira un aviso real de tu banco y usa una palabra que siempre traiga (<b>compra</b>, <b>pago</b>, <b>nómina</b>).', 'En Ajustes del celular → Notificaciones, revisa que MacroDroid tenga acceso a las notificaciones.',
    'Si el celular "duerme" MacroDroid, ve a Ajustes → Batería → MacroDroid → <b>Sin restricciones</b>.', 'Si una compra no quedó, anótala a mano con ＋.'];
  return `<div class="h"><div class="f"><button class="redondo" data-a="ver" data-v="ajustes" aria-label="Volver">‹</button><b style="font-size:22px;flex:1">⚡ Automatizaciones</b></div><p class="m" style="margin-top:8px">En Android se arman con la app gratis <b>MacroDroid</b>. Se hacen <b>una sola vez</b>: abre una, sigue los pasos en orden y al final pruébala.</p></div>
  ${tarjetaAuto({ e: '🎤', t: 'Anotar con la voz', clave: null,
    hace: 'Abre Rinde, toca <b>＋</b> y luego <b>🎤</b>. Di "almuerzo quince mil" o "arriendo un millón doscientos mil": Rinde entiende el valor y lo pone en su categoría.',
    pasos: ['Deja presionado el ícono de Rinde en tu pantalla: salen <b>Anotar gasto</b>, <b>¿Puedo?</b>, <b>Anotar ingreso</b> y <b>Calendario</b>.', 'Arrastra el que más uses a tu pantalla: queda como un botón directo.', 'También puedes decir <b>"Ok Google, abre Rinde"</b> y tocar ＋.'] })}
  ${(() => { const b = buzon(); return tarjetaAuto({ e: '📥', t: 'Avisos del banco sin abrir Rinde (buzón)', clave: 'auto-buzon',
    hace: 'Con el buzón, MacroDroid deja la compra o el sueldo en tu buzón y Rinde lo registra la próxima vez que lo abras. No se abre nada al llegar el aviso.',
    antes: b?.token ? '' : '<p class="m">⚠️ Primero conecta tu buzón: <button class="chico" data-a="irAjuste" data-v="buzon">Ir a Ajustes → Buzón de Siri</button></p>',
    pasos: b?.token ? [`Copia la dirección: ${copiarEnlace(buzonURL(b), 'Copiar dirección del buzón')}`,
      'Arma la macro como en "Compras con tarjeta" (disparador <b>Notificación recibida</b>), pero en <b>Acciones</b> busca con la lupa <b>HTTP</b> → <b>Solicitud HTTP</b>.',
      'Método <b>POST</b>. URL: pega la dirección del buzón.',
      `Encabezados: <b>Authorization</b> = ${copiarEnlace('Bearer ' + b.token, 'Copiar clave')} y <b>Accept</b> = <b>application/vnd.github+json</b>.`,
      'Cuerpo (tipo <b>application/json</b>): <b>{"body":"tarjeta: </b> + texto mágico <b>texto de la notificación</b> + <b>"}</b>. Para el sueldo usa <b>sueldo:</b> en vez de tarjeta:.', 'Guarda con el ✓.'] : ['Conecta tu buzón en Ajustes y vuelve aquí.'] }); })()}
  ${tarjetaAuto({ e: '💳', t: 'Compras con tarjeta (automático)', clave: 'auto-pago', hace: 'Cuando tu banco te avisa una compra, Rinde se abre y la anota sola.',
    pasos: macro('compra', 'Compraste $25.000 en Éxito', url + '#pago='), queda: queda('pago', 'compra'), prueba: 'haz una compra pequeña con la tarjeta y mira si Rinde la anotó.', falla })}
  ${tarjetaAuto({ e: '💵', t: 'Sueldo automático', clave: 'auto-sueldo', hace: 'Cuando tu banco te avisa que llegó la nómina, Rinde registra el sueldo solo.',
    pasos: macro('nómina', 'Recibiste un pago de nómina', url + '#sueldo='), queda: queda('sueldo', 'nómina'), prueba: 'el día de pago, revisa en Rinde que apareció el sueldo.', falla })}
  ${tarjetaAuto({ e: '⏰', t: 'Recordatorio de cada noche', clave: null, hace: 'Todas las noches a las 9 te sale un aviso para anotar lo que gastaste. Al tocarlo se abre Rinde.',
    antes: '<p class="m"><b>Lo más fácil:</b> en Ajustes → <b>Recordatorios</b> activa "Anotar gastos" y agrégalo al calendario. Si prefieres MacroDroid:</p>',
    pasos: ['En MacroDroid toca <b>Agregar macro</b>.', 'Disparador: <b>＋</b> → <b>Fecha y hora</b> → <b>Hora del día</b> → <b>9:00 p. m.</b>, todos los días.',
      'Acción: <b>＋</b> → <b>Notificación</b> → <b>Mostrar notificación</b>. Título: <b>📝 ¿Qué gastaste hoy?</b>',
      `Acción 2: <b>＋</b> → <b>Aplicaciones</b> → <b>Abrir sitio web</b> y pega: ${copiarEnlace(url + '#abrir=gasto')}`, 'Guarda con el ✓.'] })}
  <div class="k g"><div class="f">${ico('💾', leerPref('respaldo', '') ? 'ok' : '')}<span style="flex:1"><b>Respaldo de un toque</b><br><span class="m">Guarda un archivo con tus datos en Drive o en tu correo.</span></span></div><button data-a="respaldoArchivo">💾 Guardar respaldo ahora</button></div>
  ${INSTALADA() ? '' : `<div class="k g">${ico('📲')}<b>Instala Rinde en tu pantalla</b><p class="m">En Chrome toca el menú <b>⋮</b> → <b>Instalar app</b>. Se abre como una app, funciona sin internet y usa los mismos datos de Chrome.</p>${pedirInstalar ? '<button class="p" data-a="instalarApp">📲 Instalar ahora</button>' : ''}</div>`}`;
}

// ---------- 💡 Consejo al abrir la app (una vez al día) ----------
// Reemplaza la pestaña Consejos del menú: al abrir Rinde por primera vez en el día sale tu consejo y el dato de hoy.
function vConsejoHoy() {
  const c = consejos()[0], dato = DATOS[enFecha(hoyF()).getDate() % DATOS.length];
  return `<div class="g consejo-hoy"><div class="f"><h2>💡 Tu consejo de hoy</h2><button class="redondo gris" data-a="cerrarHoja" aria-label="Cerrar">✕</button></div>
    ${c ? `<div class="burbuja"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>` : ''}
    <div class="burbuja dato"><b>🧠 Dato de hoy</b><br>${dato}</div>
    <div class="d"><button class="p" data-a="cerrarHoja">Entendido</button><button data-a="verConsejos">Ver todos</button></div></div>`;
}
function consejoInicial() {
  if (!S.mes || W || PRUEBA || hoja || leerPref('consejo-dia', '') === hoyF()) return;
  if (pinModo) return setTimeout(consejoInicial, 1500);   // espera a que escribas el PIN
  guardarPref('consejo-dia', hoyF());
  hoja = { tipo: 'consejo', anim: true }; pintar();
}
ACC.verConsejos = () => { hoja = null; vista = 'consejos'; pintar(); scrollTo(0, 0); };

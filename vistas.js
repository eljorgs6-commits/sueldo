let vista = 'hoy', W = null, cubrir = null, destIng = 'repartir';
// Lo que vas escribiendo en el cuadro de registro (para no perderlo al cambiar de pestaña)
// hoja = la ventana que sube desde abajo (registrar o editar). ED = el gasto que estás editando.
let hoja = null, ED = null, busqueda = '';
let R = { tipo: 'gasto', n: '', m: '', cat: null, fuente: 'f_otro', mp: undefined, tr: false, rep: false, fr: 'mes', dia: '', div: false, entre: 2, quien: 'yo', nombres: '' }, NC = null;

const EMOJIS = [
  [/soat|seguro/, '🛡️'], [/tecno|revision/, '🔧'], [/impuesto|predial|dian|renta/, '🧾'], [/matricula|semestre|pension/, '🎓'], [/administracion/, '🔑'],
  [/arriendo|alquiler/, '🏠'], [/servicio|\bluz\b/, '💡'], [/comida|mercado/, '🍽️'], [/pasaje/, '🚌'], [/gusto|ocio/, '🎉'],
  [/ropa/, '👕'], [/ahorro/, '🐷'], [/imprevisto/, '🚨'], [/telefono|celular|iphone/, '📱'], [/viaje|vacaciones/, '✈️'],
  [/\bmoto\b/, '🏍️'], [/carro/, '🚗'], [/casa|apartamento/, '🏡'], [/estudio|universidad/, '📚'], [/computador|\bpc\b/, '💻'],
  [/recibo/, '🧾'], [/tarjeta|credito|prestamo/, '💳'], [/anterior/, '⏪'], [/dia a dia/, '🛍️'], [/otros/, '📦'],
  [/venta|vendi/, '🛍️'], [/ingreso|extra|bono|prima/, '💰'], [/regalo/, '🎁']
];
const emo = (n, otro = '💸') => (EMOJIS.find(e => e[0].test(simple(n))) || [0, otro])[1];
// Cuadrito redondeado con el emoji, como en las apps de bancos
// Cuadrito de color con el ícono (el emoji se cambia por ícono al dibujar)
const ico = (e, tono = '', col = '') => `<span class="ico ${tono}" style="--cc:${col || colorDe(e)}" aria-hidden="true">${e}</span>`;
const ecat = c => CATS[c]?.[2] || emo(CATS[c]?.[0] || '', '💸');
const fecha2 = f => { const d = enFechaV(f); return `${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`; };
const enFechaV = f => new Date(f + 'T12:00');
// Cómo se aparta cada recibo o crédito
const MODOPAGO = [[0, '➗ Mitad en cada quincena'], [1, '1️⃣ Todo en la 1ra quincena (1 al 15)'], [2, '2️⃣ Todo en la 2da quincena (16 a fin de mes)']];
const selPago = (id, v, extra = '') => `<select id="${id}" ${extra} style="width:100%">${MODOPAGO.map(([k, t]) => `<option value="${k}" ${k === (v || 0) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const textoModo = c => !c.q ? `Mitad en cada quincena (${pesos(c.m / 2)})` : `Todo en la ${c.q === 1 ? '1ra' : '2da'} quincena`;
const TONO = { mal: '🔴', ojo: '⚠️', bien: '✅', info: '💡' };

// Preguntas iniciales: [dato, emoji, título (lo que va en <em> sale en naranja), explicación, tipo]
const PASOS = [
  ['foco', '👛', '¿Qué cambiaría <em>más</em> tus finanzas?', 'Elige una.', 'una'],
  ['fugas', '🔥', '¿En qué se te va <em>más</em> la plata?', 'Elige hasta 3. Te creo esas categorías para que las vigiles.', 'varias'],
  ['registro', '📝', '¿Cómo prefieres <em>anotar</em> tus gastos?', 'Elige una. Te muestro la forma más cómoda.', 'una'],
  ['mes', '💵', '¿Cuánto <em>ganas</em> al mes?', 'Lo que te llega de verdad, ya con descuentos. Yo lo divido en dos quincenas.', 'm'],
  ['arriendo', '🏠', '¿Cuánto pagas de <em>arriendo</em>?', 'Si no pagas, déjalo vacío.', 'md'],
  ['servicios', '💡', '¿Cuánto pagas de <em>servicios</em> al mes?', 'Luz, agua, gas, internet y celular.', 'md'],
  ['comida', '🍽️', '¿Cuánto gastas en <em>comida</em> al mes?', 'Mercado, almuerzos y domicilios. Un aproximado sirve.', 'm'],
  ['pasajes', '🚌', '¿Cuánto gastas en <em>pasajes</em> al mes?', 'Bus, taxi, aplicaciones o gasolina.', 'm'],
  ['otros', '📦', '¿<em>Otros</em> pagos fijos al mes?', 'Estudio, salud o ayuda a la familia. Después puedes agregar más en Ajustes, y los créditos van en su pestaña.', 'md'],
  ['modo', '🐷', '¿Qué tan <em>fuerte</em> quieres ahorrar?', 'Con esto calculo los porcentajes por ti.', 'modo'],
  ['meta', '🎯', '¿Para qué quieres <em>ahorrar</em>?', 'Dime qué, cuánto y para cuándo, y te digo cuánto apartar cada quincena. Si todavía no tienes una meta, déjalo vacío.', 'meta']
];
const OPCIONES = {
  foco: [['saber', '🧠', 'Saber exactamente a dónde va mi plata'], ['menos', '🙅', 'Gastar menos en cosas que no necesito'], ['calma', '😌', 'Dejar de estresarme por la plata'], ['meta', '💰', 'Empezar a ahorrar para algo específico']],
  fugas: [['comer', '🍔', 'Comer afuera'], ['antojos', '☕', 'Antojos'], ['subs', '📱', 'Suscripciones'], ['salidas', '🕺', 'Salidas'], ['compras', '👖', 'Compras'], ['domis', '🛵', 'Domicilios']],
  registro: [['voz', '🎤', 'Diciéndolo en voz alta'], ['auto', '💳', 'Que se anote solo al pagar'], ['escribir', '⌨️', 'Escribiéndolo rápido'], ['facil', '🤷', 'Lo que sea más fácil en el momento']]
};
// Categorías que se crean según lo que elijas en "¿En qué se te va la plata?": [nombre, emoji, parte, color, palabras]
const FUGAS = {
  comer: ['Comer afuera', '🍔', 'gustos', '#e07b1a', 'restaurante|corrientazo|hamburguesa|pizza|sushi|asadero|comer afuera'],
  antojos: ['Antojos', '☕', 'gustos', '#8a6a2f', 'cafe|helado|postre|dulce|snack|antojo|galleta|chocolate|juan valdez|tostao'],
  subs: ['Suscripciones', '📱', 'gustos', '#5b6bc0', 'netflix|spotify|disney|hbo|max|prime|youtube|apple|icloud|suscripcion|crunchyroll'],
  salidas: ['Salidas', '🕺', 'gustos', '#b0357a', 'bar|cerveza|rumba|fiesta|discoteca|salida|cine|trago|concierto'],
  compras: ['Compras', '🛍️', 'gustos', '#d9584f', 'zara|koaj|amazon|temu|shein|falabella|mercadolibre|compra|tenis|ropa'],
  domis: ['Domicilios', '🛵', 'comida', '#f7a03c', 'rappi|domicilio|ifood|didi food|picap']
};
const NOMBRES = { arriendo: 'Arriendo', servicios: 'Servicios', otros: 'Otros fijos' };
const ICONO_MODO = { suave: '🌱', normal: '⚖️', fuerte: '💪' };
const dinero = (id, v, ph = '0') => `<input id="${id}" class="din" inputmode="numeric" placeholder="${ph}" value="${v ? miles(v) : ''}">`;

// Botones de plazo (meses) + "No sé, calcúlalo"
const chipsPlazo = (a, nose, conSin) => `<div class="chips plazos">${MESES_PLAZO.map(([n, t]) => `<button data-a="${a}" data-v="${n}">${t}</button>`).join('')}${conSin ? `<button data-a="${a}" data-v="0">Sin fecha</button>` : ''}<button data-a="${nose}" class="nose">🤷 No sé, calcúlalo</button></div>`;
// "No sé la fecha": cuánto puedes apartar y Rinde calcula cuándo lo tendrías
const bloqueCuota = (id, sug, q) => `<div class="caja cuota" id="${id}_b" hidden><b>🤷 No hay problema</b><span class="m">Dime cuánto puedes apartar y te digo cuándo lo tendrías.</span>
  <label class="plata"><span>$</span><input id="${id}" class="din" inputmode="numeric" placeholder="50.000" aria-label="Cuánto puedes apartar"></label>
  ${q ? `<div class="chips">${sugerirCuotas(q).map(v => `<button data-a="${sug}" data-v="${v}">${pesos(v)}</button>`).join('')}</div>` : ''}</div>`;
// En la pregunta de la meta: cuánto apartarías cada quincena mientras escribes
function previaGuia() {
  const d = W?.d || {}, total = $('gm') ? num($('gm').value) : d.meta?.total || 0, f = $('gf')?.value ?? d.meta?.f ?? '';
  if (!total) return '💡 Escribe cuánto necesitas y para cuándo, y te digo cuánto apartar.';
  const cu = $('gc_b') && !$('gc_b').hidden ? num($('gc').value) : 0;
  if (cu) { const r = fechaPorCuota(total, cu); return `📅 Apartando <b>${pesos(cu)}</b> cada quincena, lo tendrías el <b>${fecha2(r[0])}</b> (${r[1]} ${r[1] === 1 ? 'quincena' : 'quincenas'}). Ya te puse esa fecha.`; }
  if (!f) return '💡 Elige para cuándo lo quieres y te digo cuánto apartar cada quincena. Si no sabes, toca "No sé, calcúlalo".';
  if (f <= hoyF()) return '⚠️ La fecha tiene que ser después de hoy.';
  const n = Math.max(1, turnosMeta({ total, f, ritmo: 'q' }, actual())), c = Math.ceil(total / n);
  // Lo que te queda libre en la quincena después de lo fijo, la comida y los pasajes
  const libre = ((d.mes || 0) - ['arriendo', 'servicios', 'otros'].reduce((s, k) => s + (d[k]?.m || 0), 0) - (d.comida || 0) - (d.pasajes || 0)) / 2;
  const mucho = d.mes && c > Math.max(0, libre) * 0.45;
  return `⚙️ Apartarías <b>${pesos(c)}</b> cada quincena (${n} ${n === 1 ? 'quincena' : 'quincenas'}) hasta el ${fecha2(f)}. Rinde lo separa solo.${mucho ? '<br>⚠️ Es bastante para tu sueldo. Si le das más tiempo, apartas menos cada vez.' : ''}`;
}
document.addEventListener('input', e => {
  // Si escribes cuánto puedes apartar, Rinde pone la fecha solo
  if (e.target.id === 'gc' && $('gf')) { const r = fechaPorCuota($('gm') ? num($('gm').value) : 0, num(e.target.value)); if (r) $('gf').value = r[0]; }
  if (/^(gm|gf|gc)$/.test(e.target.id) && $('gprev')) $('gprev').innerHTML = previaGuia();
});
document.addEventListener('change', e => { if (e.target.id === 'gf' && $('gprev')) $('gprev').innerHTML = previaGuia(); });
function vGuia() {
  const [c, e, t, sub, tipo] = PASOS[W.i], d = W.d;
  let campo = '';
  const grande = (v, ph = '0') => `<label class="plata"><span>$</span><input id="gm" class="din" inputmode="numeric" placeholder="${ph}" value="${v ? miles(v) : ''}" aria-label="Valor"></label>`;
  if (tipo === 'una' || tipo === 'varias') campo = `<div class="opciones">${OPCIONES[c].map(([v, em, txt]) => {
    const on = tipo === 'una' ? d[c] === v : d[c].includes(v);
    return `<button class="opc" data-a="gop" data-v="${v}" aria-pressed="${on}"><span class="em">${em}</span><span>${txt}</span></button>`;
  }).join('')}</div>${tipo === 'varias' ? `<p class="m">${d[c].length} de 3 seleccionadas</p>` : ''}`;
  if (tipo === 'm') campo = `<span class="m">Valor al mes</span>${grande(d[c])}`;
  if (tipo === 'md') campo = `<span class="m">Valor al mes</span>${grande(d[c].m)}<label class="m" for="gd">📅 ¿Qué día se paga? (1 a 31)</label><input id="gd" inputmode="numeric" placeholder="5" value="${d[c].d || ''}">
    <label class="m" for="gq">✂️ ¿Cómo quieres apartarlo?</label>${selPago('gq', d[c].q)}<p class="m">Si lo pagas de una, escoge la quincena del sueldo con el que lo vas a pagar.</p>`;
  if (tipo === 'modo') campo = Object.entries(MODOS).map(([k, m]) => `<button class="op" data-a="modo" data-v="${k}" aria-pressed="${d.modo === k}">${ico(ICONO_MODO[k])}<span><b>${m[0]}</b><br>${m[1]}<br><span class="m">De lo que sobra: ${m[2]}% ahorro, ${m[3]}% imprevistos, ${100 - m[2] - m[3]}% gustos</span></span></button>`).join('');
  if (tipo === 'meta') campo = `<label class="m" for="gn">Tu meta</label><input id="gn" placeholder="Viaje" value="${html(d.meta.n)}"><span class="m">¿Cuánto necesitas?</span>${grande(d.meta.total)}
    <span class="m">¿Para cuándo lo quieres?</span>${chipsPlazo('gplazo', 'gnose')}
    <input type="date" id="gf" value="${d.meta.f || ''}" aria-label="Fecha de la meta">
    ${bloqueCuota('gc', 'gsug', (d.mes || S.mes || 0) / 2)}<p class="previa" id="gprev">${previaGuia()}</p>`;
  const n = W.i + 1, tot = W.solo || PASOS.length;
  return `<div class="guia">
    <div class="f"><button class="redondo gris" data-a="atras" aria-label="${W.i ? 'Atrás' : 'Cancelar'}" ${W.i || S.mes ? '' : 'hidden'}>‹</button><span class="progreso" style="--p:${n / tot * 100}%"><i></i>${n}/${tot}</span></div>
    <span class="emo">${e}</span><h1>${t}</h1><p class="m">${sub}</p>
    <div class="g">${campo}</div></div>
    ${W.i === 0 && !S.mes ? `<div class="pie" style="position:static;padding-bottom:0"><button data-a="abrirHoja" data-v="restaurar">📥 Ya usaba Rinde: pegar mi respaldo</button></div>` : ''}
    <div class="pie"><button class="p" data-a="sigue">${W.i === tot - 1 ? '¡Crear mi plan! 🚀' : '→ Siguiente'}</button></div>`;
}

// Las cinco partes que se pueden gastar o mover
const PARTE = {
  comida: ['Comida', true], pasajes: ['Pasajes', true], gustos: ['Gustos', true],
  ahorro: ['Ahorro'], imprev: ['Imprevistos']
};
function dividir(x) {
  const p = x.plan, basico = (S.comida + S.pasajes) / 2, parte = basico ? Math.min(1, p.dia / basico) : 0;
  const comida = x.mov ? x.mov.comida : S.comida / 2 * parte, pasajes = x.mov ? x.mov.pasajes : S.pasajes / 2 * parte;
  return { comida, pasajes, gustos: p.dia - comida - pasajes, ahorro: p.ahorro, imprev: p.imprev };
}
function queda(k, id) {
  const v = dividir(quincena(k))[id];
  return PARTE[id][1] ? v - gasto(k, catsDe(id)) : v;
}

function listaSeparar(x, k) {
  const d = dividir(x);
  return [
    ...S.cuentas.filter(activa).map(c => [c.id, c.n, cuota(c, k), `📅 Se paga el ${c.d}. ${c.q ? 'Aquí va completo' : `Es la mitad de ${pesos(c.m)}`}`]),
    ['comida', 'Comida', d.comida, '🛒 Mercado, almuerzos y domicilios'],
    ['pasajes', 'Pasajes', d.pasajes, '🚕 Para moverte toda la quincena'],
    ['gustos', 'Gustos', d.gustos, '🍿 Salidas, ropa y antojos'],
    ...metasActivas().filter(m => x.plan.metas?.[m.id]).map(m => ['meta_' + m.id, m.n, x.plan.metas[m.id], `🎯 Para tu meta${m.f ? `, que es para el ${fecha2(m.f)}` : ''}`, m.e]),
    ['ahorro', 'Ahorro', d.ahorro, '🏦 Pásalo a otra cuenta o bolsillo'],
    ['imprev', 'Imprevistos', d.imprev, '🩹 Guárdalo aparte, solo para urgencias']
  ].filter(f => Math.round(f[2]));
}
// Lo que ya marcaste queda guardado y bloqueado. Para desmarcarlo hay que tocar ✏️ y confirmar.
let sepCerrado = false;
document.addEventListener('toggle', e => { if (e.target.id === 'separar' && S.q[actual()]) sepCerrado = !e.target.open; }, true);
function vSeparar() {
  const k = S.q[actual()] ? actual() : quinPago(), x = quincena(k), hay = !!S.q[k], l = listaSeparar(x, k), sep = separado(x);
  const falta = suma(l.filter(f => !sep[f[0]]), f => f[2]), listos = l.filter(f => sep[f[0]]).length;
  const filas = l.map(([id, n, m, nota, e]) => hay && sep[id]
    ? `<div class="f it hecho">${ico('✅', 'ok')}<span style="flex:1"><b>${html(n)}</b><br><span class="m">Separado y guardado</span></span><b class="monto">${pesos(m)}</b>
      <button class="chico" data-a="desmarcar" data-v="${html(id)}" aria-label="Desmarcar ${html(n)}">✏️</button></div>`
    : `<label class="f it">${hay ? `<input type="checkbox" data-sep="${html(id)}">` : ico(e || emo(n))}
      <span style="flex:1"><b>${hay ? (e || emo(n)) + ' ' : ''}${html(n)}</b><br><span class="m">${html(nota)}</span></span><b class="monto">${pesos(m)}</b></label>`).join('');
  if (hay && !Math.round(falta)) return `<details class="k bien" id="separar"><summary><b>🎉 Ya separaste todo. ¡Bien hecho!</b></summary>${filas}</details>`;
  // Plegable: cerrado hasta que te paguen; abierto mientras falte separar (si lo cierras, se queda cerrado)
  const abrir = hay && !sepCerrado;
  return `<details class="k plegable" id="separar" ${abrir ? 'open' : ''}><summary><div class="f"><h2>✂️ ${hay ? 'Separa así tu plata' : 'Cuando te paguen, separa así'}</h2>${hay ? `<span class="pill">${listos} de ${l.length}</span>` : `<span class="pill">${l.length} partes</span>`}</div>
    <p class="m">${hay ? `Te falta separar <b>${pesos(falta)}</b>. Marca cada parte cuando la separes.` : `Toca para ver cómo repartir ${pesos(S.mes / 2)}.`}</p></summary>${filas}</details>`;
}
const marcarSep = (id, v) => {
  const x = S.q[actual()]; if (!x) return;
  x.sep = { ...separado(x), [id]: v };
  x.ok = ['ahorro', 'imprev'].every(a => !x.plan[a] || x.sep[a]);
  listo();
};
document.addEventListener('change', e => {
  const id = e.target.dataset.sep; if (!id || !e.target.checked) return;
  marcarSep(id, true);
  const x = S.q[actual()], mt = id.startsWith('meta_') && S.metas.find(m => 'meta_' + m.id === id);
  toast(id === 'ahorro' ? `🐷 Listo, ${pesos(x.plan.ahorro)} ya cuentan en tu ahorro` : mt ? `🎯 Listo, ${pesos(x.plan.metas[mt.id])} sumados a ${mt.n}` : '✅ Marcado y guardado');
});

function porCerrar() {
  const k = actual(); if (!S.q[k]) return null;
  return Object.keys(S.q).filter(j => j < k && !S.q[j].fin).sort().pop() || null;
}
function vCierre() {
  const k = porCerrar(); if (!k) return '';
  const [a, m, q] = k.split('-').map(Number), d = dividir(S.q[k]), sobra = Math.round(S.q[k].plan.dia - gasto(k, DIA));
  return `<div class="k g ${sobra < 0 ? 'ojo' : 'bien'}" id="cierre"><h2>🎁 Así cerró la ${q === 1 ? '1ra' : '2da'} quincena de ${MESES[m - 1]} ${a}</h2>
    ${['comida', 'pasajes', 'gustos'].filter(id => d[id] || queda(k, id)).map(id => { const v = queda(k, id); return `<div class="f"><span>${emo(PARTE[id][0])} ${PARTE[id][0]}</span><b>${v < 0 ? 'Te pasaste ' + pesos(-v) : 'Sobró ' + pesos(v)}</b></div>`; }).join('')}
    <p><b>${sobra > 0 ? `En total te sobraron ${pesos(sobra)}. ¿Qué hacemos con eso?` : sobra < 0 ? `En total te pasaste por ${pesos(-sobra)}. Esta quincena arrancas con eso menos.` : 'Cerraste justo, sin que sobre ni falte.'}</b></p>
    ${sobra > 0 ? '<button class="p" data-a="cerrar" data-v="ahorro">🐷 Mandarlo al ahorro</button><button data-a="cerrar" data-v="gustos">🎉 Sumarlo a mis gustos</button>' : '<button data-a="cerrar" data-v="nada">Entendido</button>'}</div>`;
}
// Plata que se puede sacar de una parte en esta quincena
function libreDe(id) {
  const k = actual();
  return Math.max(0, Math.floor(PARTE[id][1] ? queda(k, id) : Math.min(queda(k, id), tengo()[id])));
}
// Cuando un pago deja una parte en negativo, pregunta de dónde sacar lo que falta
function vCubrir() {
  if (!cubrir || !S.q[actual()]) return '';
  const { p, falta, n } = cubrir, ops = Object.keys(PARTE).filter(id => id !== p).map(id => [id, libreDe(id)]).filter(o => o[1] >= 1);
  return `<div class="k g ojo" id="cubrir"><h2>⚠️ En ${PARTE[p][0]} no alcanzaba</h2>
    <p>Anoté <b>${html(n)}</b>, pero en ${emo(PARTE[p][0])} ${PARTE[p][0]} faltan <b>${pesos(falta)}</b>. ¿De dónde los saco para que cuadre con tu plata real?</p>
    ${ops.map(([id, v]) => `<button class="op" data-a="cubrir" data-v="${id}">${ico(emo(PARTE[id][0]))}<span><b>Sacar de ${PARTE[id][0]}</b><br><span class="m">Hay ${pesos(v)}${v < falta ? `, cubre solo una parte` : ''}</span></span></button>`).join('')
    || '<p class="m">No queda plata libre en otras partes esta quincena.</p>'}
    <button data-a="cubrir" data-v="">Dejarlo en negativo por ahora</button></div>`;
}
// ===== Cuadro para registrar un gasto o un ingreso =====
const PICKABLE = ['comida', 'pasajes', 'ocio', 'ropa', 'otros', 'imprevistos'];
const NOMBRE_PARTE = { comida: '🍽️ Comida', pasajes: '🚌 Pasajes', gustos: '🎉 Gustos', imprev: '🩹 Imprevistos' };
const tile = (a, id, n, e, col, on) => `<button class="tile" data-a="${a}" data-v="${html(id)}" aria-pressed="${on}" style="--cc:${col || '#7B55C9'}"><span class="ico">${e}</span><span>${html(n)}</span></button>`;
function vRegistro() {
  const g = R.tipo === 'gasto', k = actual(), l = ingresosDe(k), [ah, im] = MODOS[S.modo].slice(2);
  if (R.mp === undefined) R.mp = leerPref('mp', '');
  const dia = R.dia || Number(hoyF().slice(8));
  const OPS = [['repartir', '⚖️ Repartir', `${ah}% ahorro, ${im}% imprevistos y el resto a gustos`], ['ahorro', '🐷 Ahorro', ''], ['gustos', '🎉 Gustos', ''], ['imprev', '🩹 Imprevistos', '']];
  const tiles = g ? [...PICKABLE, ...S.cats.map(c => c.id)].map(c => tile('rcat', c, CATS[c][0], ecat(c), CATS[c][1], c === R.cat))
    : Object.entries(FUENTES).map(([id, f]) => tile('rfuente', id, f[0], f[1], f[2] || '#2F8F55', id === R.fuente));
  return `<div class="k g" id="registro">
    <div class="f reg-top"><div class="seg" style="flex:1"><button data-a="rtipo" data-v="gasto" aria-pressed="${g}">💸 Gasto</button><button data-a="rtipo" data-v="ingreso" aria-pressed="${!g}">💰 Ingreso</button></div><button class="redondo gris" data-a="cancelarReg" aria-label="Cerrar sin guardar">✕</button></div>
    <div class="f"><input id="${g ? 'pago' : 'ing'}" class="grande" value="${html(R.n)}" placeholder="${g ? '¿En qué fue? Ej: tenis 180 mil' : '¿De dónde vino? Ej: venta 80 mil'}" aria-label="${g ? 'En qué fue' : 'De dónde vino'}">
      <button class="mic" data-a="dictar" aria-label="Dictar con la voz">🎤</button></div>
    <label class="plata"><span>$</span><input id="rm" class="din" inputmode="numeric" placeholder="0" value="${html(R.m)}" aria-label="Valor"></label>
    ${g && R.tr ? '' : `<span class="m">${g ? 'Selecciona una categoría (o la adivino por el nombre)' : '¿De dónde viene esa plata?'}</span>
    <div class="tiles">${tiles.join('')}<button class="tile mas" data-a="nuevaCat" data-v="${R.tipo}"><span class="ico">＋</span><span>Agregar</span></button></div>`}
    ${g ? `${R.tr ? '' : `<span class="m">¿Cómo pagaste?</span><div class="chips">${Object.entries(METODOS).map(([v, [t, e]]) => `<button data-a="rmp" data-v="${v}" aria-pressed="${v === R.mp}">${e} ${t}</button>`).join('')}</div>`}
    ${R.tr ? '' : vCompartir()}
    <label class="switch"><span><b>↔️ Va para otra cuenta mía</b><br><span class="m">Pasar plata entre tus cuentas no es un gasto</span></span><input type="checkbox" id="rtr" ${R.tr ? 'checked' : ''}></label>
    ${R.tr ? '<button class="p" data-a="transferir">↔️ Guardar movimiento</button>' : '<div class="d"><button class="p" data-a="puedo">🤔 ¿Puedo?</button><button data-a="pago">✅ Ya lo pagué</button></div><div id="resp" aria-live="polite"></div>'}`
    : `<span class="m">¿A dónde lo mando?</span><div class="chips">${OPS.map(([v, t]) => `<button data-a="inga" data-v="${v}" aria-pressed="${v === destIng}">${t}</button>`).join('')}</div>
    <p class="m" id="ingnota">${OPS.find(o => o[0] === destIng)[2] || 'Todo va a esa parte.'}</p>
    <div class="caja"><label class="switch"><span><b>🔁 Este ingreso se repite</b><br><span class="m">${R.rep ? `Lo anoto solo ${R.fr === 'mes' ? `el día ${dia} de cada mes` : `los días ${dia <= 15 ? `${dia} y ${dia + 15}` : `${dia - 15} y ${dia}`} de cada mes`}` : 'Como un arriendo que te pagan o un sueldo extra'}</span></span><input type="checkbox" id="rrep" ${R.rep ? 'checked' : ''}></label>
    ${R.rep ? `<div class="seg"><button data-a="rfr" data-v="mes" aria-pressed="${R.fr === 'mes'}">Mensual</button><button data-a="rfr" data-v="quin" aria-pressed="${R.fr === 'quin'}">Quincenal</button></div>
      <label class="m">📅 Día en que te llega<input id="rdia" inputmode="numeric" value="${dia}"></label>` : ''}</div>
    <button class="p" data-a="ingreso">💰 Guardar ingreso</button>
    ${S.q[k] ? '' : '<p class="m">Todavía no registras el sueldo de esta quincena. El ingreso queda guardado y se suma apenas lo registres.</p>'}
    ${l.length ? `<b style="margin-top:6px">Ingresos de esta quincena · ${pesos(suma(l, i => i.m))}</b>` : ''}
    ${l.map(i => `<div class="f it">${ico((FUENTES[i.t] || FUENTES.f_otro)[1], 'ok')}<span style="flex:1"><b>${html(i.n)}</b><br><span class="m">${fecha2(i.f)} · ${[i.r.ahorro && 'Ahorro', i.r.imprev && 'Imprevistos', i.r.gustos && 'Gustos'].filter(Boolean).join(', ')}</span></span><b class="monto">+${pesos(i.m)}</b><button class="chico" data-a="quitaIngreso" data-v="${html(i.id)}" aria-label="Borrar">🗑️</button></div>`).join('')}`}
  </div>`;
}

// ===== Pantalla para crear una categoría propia =====
const ICONOS = {
  Comida: '🍔 hamburguesa comida rapida|🍕 pizza|🌮 taco mexicana|🍣 sushi|🍝 pasta|🥗 ensalada saludable|🍗 pollo|🍰 postre torta|🍜 sopa|🥘 almuerzo corrientazo|🍟 papas|🍩 dona|🥐 pan panaderia|🍎 fruta|🧁 ponque|☕ cafe tinto|🧃 jugo|🍺 cerveza|🍷 vino trago|🛒 mercado supermercado|🍽️ restaurante comida|🥩 carne|🍳 desayuno|🍦 helado|🍞 pan|🥤 gaseosa bebida|🧋 te bubble|🍫 chocolate dulces|🍪 galletas mecato|🥑 aguacate verduras|🍌 banano|🥛 leche|🧀 queso|🍲 sopa casera',
  Transporte: '🚗 carro|🚌 bus|🚇 metro transmilenio|🚕 taxi uber didi|🛵 domicilio moto|🏍️ moto|🚲 bicicleta cicla|✈️ avion vuelo viaje|🚆 tren|⛽ gasolina tanqueo|🅿️ parqueadero|🛣️ peaje|🔧 taller mecanico|🛞 llanta',
  Hogar: '🏠 casa arriendo|💡 luz energia|💧 agua|🔥 gas|📶 internet wifi|📱 celular plan|🧹 aseo limpieza|🛋️ muebles|🧺 lavanderia ropa|🔨 arreglos herramienta|🪴 plantas|🐶 perro mascota|🐱 gato mascota|👶 bebe pañales|🧒 niños hijos colegio|🔑 administracion|🚿 ducha agua caliente|🔌 energia enchufe|📞 telefono fijo|🌐 internet hogar|🔋 bateria cargador|🛠️ mantenimiento reparacion|🍼 tetero bebe|🐾 mascota veterinario|🐟 pecera peces',
  Salud: '💊 drogueria medicina farmacia|🏥 medico hospital eps|🦷 odontologo dientes|👓 gafas optica|💪 gimnasio gym|🧴 cuidado personal crema|💇 peluqueria barberia corte|💅 uñas belleza|🧘 yoga bienestar|🩺 cita medica|🧠 terapia psicologo|🏋️ pesas gimnasio|🏊 natacion piscina|💉 vacuna examen',
  Ocio: '🎬 cine pelicula|📺 netflix streaming television|🎵 musica spotify|🎮 videojuegos juegos|🎉 fiesta rumba|🍻 salida bar amigos|⚽ futbol deporte|🎟️ concierto evento boleta|📚 libros|🎨 arte|🏖️ playa vacaciones paseo|🎁 regalo|❤️ pareja novia novio cita|🎂 cumpleaños|🎲 apuestas loteria|🎸 guitarra clases musica|🎳 bolos|🎈 cumpleanos fiesta niños|💐 flores detalle|💍 aniversario joya|🏨 hotel hospedaje|🧳 maleta viaje|🗺️ turismo tour|🥂 celebracion brindis|🍸 coctel discoteca|🎾 raqueta',
  Compras: '👕 ropa camiseta|👟 tenis zapatos|👜 bolso cartera|⌚ reloj|💻 computador portatil|🎧 audifonos tecnologia|🛍️ compras tienda|💄 maquillaje|🕶️ gafas accesorios|📦 pedido paquete envio|🧸 juguetes|🏷️ etiqueta otro',
  Plata: '💼 trabajo salario sueldo|💰 plata ingreso|💵 efectivo|💳 tarjeta credito|🏦 banco|🐷 ahorro alcancia|📈 inversion|🧾 recibo factura|🎓 estudio universidad curso|🤝 prestamo deuda|↩️ devolucion reembolso|⭐ favorito|📌 pendiente|🏪 negocio emprendimiento|🚚 importacion proveedor|🏧 cajero retiro|🪙 monedas sencillo|🧮 cuentas contabilidad|📉 perdida baja',
  Estudio: '🏫 colegio pension|🎒 utiles escolares|📖 libros cursos|🎓 universidad matricula|✏️ papeleria'
};
const LISTA_ICONOS = Object.entries(ICONOS).flatMap(([g, t]) => t.split('|').map(x => { const [e, ...k] = x.split(' '); return [e, g, k.join(' ')]; }));
// En minúscula para que la paleta de estilos.css no los cambie
const COLORES = ['#7b55c9', '#5b6bc0', '#2b6cb0', '#3fa7c4', '#2f8f55', '#7cb342', '#d9a21b', '#f7a03c', '#e07b1a', '#d9584f', '#b0357a', '#8a6a2f', '#607d8b'];
const sugerir = n => { const t = simple(n).split(/\s+/).filter(w => w.length > 2); return t.length ? LISTA_ICONOS.filter(x => t.some(w => x[2].includes(w) || w.includes(x[2].split(' ')[0]))).slice(0, 6).map(x => x[0]) : []; };
function vNueva() {
  const g = NC.tipo === 'gasto', sug = sugerir(NC.n);
  return `<div class="h"><div class="f"><button class="redondo" data-a="volverReg" aria-label="Volver">‹</button><b style="font-size:20px;flex:1">Nueva categoría</b><span class="pill">${g ? 'Gasto' : 'Ingreso'}</span></div></div>
  <div class="k g">
    <div class="vista" id="ncver" style="--cc:${NC.col}"><span class="ico">${NC.e}</span><b id="ncnom">${html(NC.n) || 'Tu categoría'}</b></div>
    <label class="m" for="ncn">Nombre de la categoría *</label><input id="ncn" value="${html(NC.n)}" placeholder="${g ? 'Ej. Gimnasio, Mascota, Netflix' : 'Ej. Freelance, Ventas de relojes'}" maxlength="30">
    <div class="sug" id="ncsug" ${sug.length ? '' : 'hidden'}><span class="m">✨ Sugerencias</span><div>${sug.map(e => `<button data-a="ncico" data-v="${e}">${e}</button>`).join('')}</div></div>
    <span class="m">Color</span><div class="colores">${COLORES.map(c => `<button data-a="nccol" data-v="${c}" style="background:${c}" aria-pressed="${c === NC.col}" aria-label="Color"></button>`).join('')}</div>
    ${g ? `<span class="m">¿De qué parte de tu plata sale?</span><div class="chips">${Object.entries(NOMBRE_PARTE).map(([p, t]) => `<button data-a="ncparte" data-v="${p}" aria-pressed="${p === NC.p}">${t}</button>`).join('')}</div>` : ''}
  </div>
  <div class="k g"><h2>Elige un ícono</h2><input id="ncb" placeholder="🔍 Buscar: taxi, perro, gimnasio…" aria-label="Buscar ícono">
    <div class="chips tabs">${['Todos', ...Object.keys(ICONOS)].map((t, i) => `<button data-a="nctab" data-v="${t}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
    <div class="iconos">${LISTA_ICONOS.map(([e, gr, kw]) => `<button data-a="ncico" data-v="${e}" data-g="${gr}" data-k="${kw}" aria-pressed="${e === NC.e}">${e}</button>`).join('')}</div></div>
  <div class="k g" style="background:none;border:0;box-shadow:none;padding:0 0 8px"><button class="p" data-a="crearCat">✅ Crear categoría</button></div>`;
}

function vMover() {
  const k = actual(), op = el => Object.keys(PARTE).map(id => `<option value="${id}" ${id === el ? 'selected' : ''}>${emo(PARTE[id][0])} ${PARTE[id][0]}: ${pesos(queda(k, id))}</option>`).join('');
  return `<details class="k" id="dMover"><summary><b>🎚️ Mover plata de una parte a otra</b></summary><div class="g" style="margin-top:12px">
    <p class="m">Solo cambia esta quincena.</p>
    <label class="m">Sacar de<br><select id="mde" style="width:100%">${op('gustos')}</select></label>
    <label class="m">Pasar a<br><select id="ma" style="width:100%">${op('ahorro')}</select></label>
    <label class="m" for="mm">¿Cuánto?</label>${dinero('mm', 0, '50.000')}<button class="p" data-a="pasar">🎚️ Mover</button></div></details>`;
}

function filasDia(t) {
  const k = actual();
  if (t.hay && !S.q[k]) return [];
  const d = dividir(quincena(k)), fila = (id, nota, color) => [PARTE[id][0], `De ${pesos(d[id])} ${nota}`, t.hay ? queda(k, id) : d[id], color, d[id]];
  return [fila('comida', 'para la quincena', '#6B46B5'), fila('pasajes', 'para la quincena', '#3FA7C4'), fila('gustos', 'para ocio, ropa y otros', '#D9A21B')];
}
function filasTengo(t) {
  const ok = S.q[actual()] && separado(S.q[actual()]).ahorro, nombres = l => l.map(c => c.n).join(', ');
  return [
    ...filasDia(t),
    ['Quincenas anteriores', 'Lo que sobró o faltó de comida, pasajes y gustos', t.antes, '#2B6CB0'],
    ['Recibos', nombres(S.cuentas.filter(c => c.t === 'r')), t.rec, '#E07B1A'],
    ['Créditos', nombres(creditos().filter(activa)), t.cred, '#C73E3A'],
    ['Metas', metasActivas().map(m => `${m.e} ${m.n}`).join(', ') || 'Lo separado para tus metas', t.meta || 0, '#D9A21B'],
    ['Ahorro', !t.hay || ok ? 'Tu colchón y lo que no tiene meta' : 'Falta marcar lo de esta quincena', t.ahorro, '#2F8F55'],
    ['Imprevistos', 'Para urgencias', t.imprev, '#B0357A']
  ].filter(f => Math.round(f[2]) || f[4]);
}
// "Hoy puedes gastar": lo que queda para el día a día, repartido en los días que faltan de la quincena
function hoyPuedes() {
  const r = resumen(); if (!S.q[r.k]) return null;
  const h = hoyF(), hoyG = suma(S.pagos.filter(p => p.f === h && DIA.includes(p.c) && quinDe(p.f) === r.k), p => p.m);
  const dias = Math.max(1, r.fin - Math.max(r.d, r.ini) + 1), antes = r.disp + hoyG, base = antes / dias;
  return { puedes: Math.max(0, Math.round(base - hoyG)), hoyG, disp: Math.round(r.disp), dias, fin: r.fin, base: Math.round(base), k: r.k };
}
function vTengo(t, filas, conSeparar = false) {
  const hoy = enFechaV(hoyF()), base = Math.max(1, suma(filas, f => Math.max(0, f[2])));
  const p = conSeparar && t.hay ? hoyPuedes() : null, mes = p ? MESES[Number(p.k.slice(5, 7)) - 1] : '';
  if (p) return `<div class="h" id="tengo"><span class="m">📍 Hoy ${hoy.getDate()} de ${MESES[hoy.getMonth()]} puedes gastar</span>
    <div class="num ${p.disp < 0 ? 'rojo' : ''}">${pesos(p.puedes)}</div>
    <p class="m">${p.disp < 0 ? `⚠️ Te pasaste ${pesos(-p.disp)} del día a día de la quincena` : p.hoyG > p.base ? `Hoy ya gastaste ${pesos(p.hoyG)}: mañana tendrás un poco menos` : `Te quedan ${pesos(p.disp)} para el día a día hasta el ${p.fin} de ${mes} (${p.dias} ${p.dias === 1 ? 'día' : 'días'})`}</p>
    <p class="m total-h">En total tienes <b>${pesos(t.total)}</b> · <button class="enlace-h" data-a="corregirSueldo">✏️ Corregir sueldo</button></p>
    ${vBarraSeparar()}</div>`;
  return `<div class="h" id="tengo"><span class="m">${t.hay ? `📍 Hoy ${hoy.getDate()} de ${MESES[hoy.getMonth()]} tienes` : '⏳ Cuando te paguen tendrás'}</span>
    <div class="num">${pesos(t.total)}</div>
    <p class="m">${t.hay ? `Según el sueldo y los pagos que has registrado${conSeparar ? ' · <button class="enlace-h" data-a="corregirSueldo">✏️ Corregir sueldo</button>' : ''}` : 'La mitad de lo que ganas al mes'}</p>
    ${conSeparar ? vBarraSeparar() : `<div class="stack">${filas.map(f => `<i style="width:${Math.max(0, f[2]) / base * 100}%;background:${f[3]}"></i>`).join('')}</div>`}</div>`;
}
// Barra que se arma al separar: cada parte se pinta cuando la pasas a su bolsillo. Tocar una parte gris la marca.
let sepInfo = '';
const COLOR_SEP = { comida: '#7b55c9', pasajes: '#2b6cb0', gustos: '#e07b1a', ahorro: '#2f8f55', imprev: '#b0357a' };
const colorSep = (id, k) => COLOR_SEP[id] || (id.startsWith('meta_') ? '#d9a21b' : cuentaDe(id)?.t === 'c' ? '#c73e3a' : '#c98a2e');
function vBarraSeparar() {
  const k = S.q[actual()] ? actual() : quinPago(), x = quincena(k), hay = !!S.q[k], l = listaSeparar(x, k), sep = separado(x), tot = Math.max(1, suma(l, f => f[2]));
  const hecho = suma(l.filter(f => sep[f[0]]), f => f[2]), todo = hay && l.every(f => sep[f[0]]);
  const info = sepInfo || (!hay ? 'Así se va a repartir tu quincena. Toca una parte para ver cuánto es.' : todo ? '🎉 Separaste toda tu quincena. Toca una parte para ver cuánto es.' : `Separado ${pesos(hecho)} de ${pesos(tot)}. Toca cada parte cuando la pases a su bolsillo.`);
  return `<div class="stack sep">${l.map(([id, n, m]) => `<button class="seg-s ${hay && !sep[id] ? 'gris' : ''}" data-a="tocaSep" data-v="${html(id)}" style="width:${m / tot * 100}%;background:${colorSep(id, k)}" aria-label="${html(n)}: ${pesos(m)}${sep[id] ? ', separado' : ''}"></button>`).join('')}</div>
    <div class="ley-s">${l.map(([id, n, m, , e]) => `<button class="chip-s ${hay && !sep[id] ? 'gris' : ''}" data-a="tocaSep" data-v="${html(id)}"><i style="background:${colorSep(id, k)}"></i>${e || emo(n)} ${html(n)}</button>`).join('')}</div>
    <div class="info-s" aria-live="polite">${info}</div>`;
}
function vSaldos(filas) {
  return `<div class="k" id="saldos"><h2>👛 Lo que te queda de cada cosa</h2>${filas.map(f => `<div class="it"><div class="f">${ico(emo(f[0]))}<span style="flex:1"><b>${f[0]}</b><br><span class="m">${html(f[1])}</span></span>
    <b class="monto" ${f[2] < 0 ? 'style="color:#A3261F"' : ''}>${pesos(f[2])}</b></div>
    ${f[4] ? `<div class="bar"><i style="width:${Math.min(100, Math.max(0, f[2] / f[4] * 100))}%;background:${f[3]}"></i></div>` : ''}</div>`).join('')}</div>`;
}

// "1 al 15 de enero" / "16 al 31 de diciembre"
const rangoQ = k => { const m = NOMBRE_MES[Number(k.slice(5, 7)) - 1].toLowerCase(); return k.endsWith('1') ? `1 al 15 de ${m}` : `16 al ${ultimo(k.slice(0, 7))} de ${m}`; };
function vHoy() {
  const r = resumen(), hay = !!S.q[r.k], c = consejos()[0], prox = !!S.q[mover(r.k, 1)], t = tengo(), filas = filasTengo(t);
  const viene = S.cuentas.filter(activa).map(x => ({ x, v: vence(x) })).filter(o => o.v.dias <= 20).sort((a, b) => a.v.dias - b.v.dias);
  // A qué quincena va el sueldo: el que llega el 30 (o el 15) es para la quincena que empieza
  const kS = hay ? mover(r.k, 1) : quinPago(), adelantado = !hay && kS !== r.k;
  const sueldo = hay && prox ? '' : `<div class="k g" id="q-sueldo"><b>💵 ${hay ? '¿Llegó tu próximo sueldo?' : adelantado ? '¿Ya te pagaron?' : '¿Ya te pagaron esta quincena?'}</b>
    ${adelantado ? `<span class="m">Ese sueldo es para la quincena del ${rangoQ(kS)}.</span>` : ''}<label class="m" for="sueldo">¿Cuánto llegó?</label>${dinero('sueldo', S.mes / 2)}
    ${hay || adelantado ? '' : `<label class="m" for="previo">¿Cuánto llevas gastado ya de esa plata? (sin arriendo, recibos ni créditos)</label>${dinero('previo', 0)}`}
    <button class="${hay ? '' : 'p'}" data-a="sueldo" data-v="${kS}">Registrar sueldo</button></div>`;
  const sinPerfil = S.mes && !S.perfil.foco ? `<div class="k g info" id="perfil-k"><b>✨ Personaliza Rinde</b><span>Contesta 3 preguntas rápidas y te creo las categorías de lo que más se te va.</span><button class="p" data-a="perfil">Empezar</button></div>` : '';
  return `${vTengo(t, filas, true)}
  ${vAvisoUno(sinPerfil, c)}
  ${extraHoy(true)}
  ${vCubrir()}
  ${vCierre()}
  ${vSeparar()}
  ${hay ? '' : sueldo}
  ${t.hay ? vSaldos(filas) : ''}
  ${hay ? vMover() : ''}
  <div class="k" id="viene"><h2>📅 Lo que viene</h2>${viene.map(({ x, v }) => `<div class="f it">${ico(emo(x.n, x.t === 'c' ? '💳' : '🧾'), v.dias < 0 ? 'rojo' : '')}<span style="flex:1"><b>${html(x.n)}</b><br><span class="m">${cuando(v.dias)} · ${pesos(x.m)}</span></span><button class="chico" data-a="cuenta" data-v="${html(x.id)}">Ya pagué</button></div>`).join('') || '<p class="m">No hay pagos en los próximos 20 días. 😌</p>'}</div>
  ${hay ? sueldo : ''}`;
}

// ===== Metas de ahorro (cortas y largas) y apartados para pagos (SOAT, impuestos...) =====
let abonando = null, metaEdit = null, MT = { pago: false };
// Vista previa mientras llenas: cuánto apartarías y cuántas veces
function previaMeta(e) {
  const v = id => $(id)?.value, total = num(v('mt_v') ?? String(e?.total || 0)), ya = num(v('mt_ya') ?? String(e?.ya || 0)), f = v('mt_f') ?? e?.f ?? '', ritmo = v('mt_ritmo') || e?.ritmo || 'q';
  if (!total) return '💡 Escribe el valor y la fecha y te digo cuánto apartar.';
  const cu = $('mt_c_b') && !$('mt_c_b').hidden ? num($('mt_c').value) : 0;
  if (cu) { const r = fechaPorCuota(Math.max(0, total - ya), cu, ritmo); if (r) return `📅 Apartando <b>${pesos(cu)}</b> ${ritmoCorto(ritmo)}, lo tendrías el <b>${fecha2(r[0])}</b> (${r[1]} ${r[1] === 1 ? 'vez' : 'veces'}). Ya te puse esa fecha.`; }
  if (!f || f <= hoyF()) return '💡 Ponle una fecha y te digo cuánto apartar para llegar a tiempo.';
  const m = { total, ya, ap: 0, f, ritmo, ini: actual() }, k = actual(), n = Math.max(1, turnosMeta(m, k)), falta = Math.max(0, total - ya - (e ? e.ap + sepMeta(e) : 0));
  if (!falta) return '✅ Ya tienes todo lo que necesitas.';
  const c = Math.ceil(falta / n), cuando = ritmoCorto(ritmo);
  return `⚙️ Apartarías <b>${pesos(c)}</b> ${cuando}, <b>${n} ${n === 1 ? 'vez' : 'veces'}</b> hasta el ${fecha2(f)}. Se aparta solo en "Separa así tu plata".`;
}
document.addEventListener('input', e => {
  if (e.target.id === 'mt_c' && $('mt_f')) { const r = fechaPorCuota(Math.max(0, num($('mt_v').value) - num($('mt_ya').value)), num(e.target.value), $('mt_ritmo')?.value || 'q'); if (r) $('mt_f').value = r[0]; }
  if (/^(mt_c)$/.test(e.target.id) && $('mt_prev')) $('mt_prev').innerHTML = previaMeta(metaEdit ? S.metas.find(m => m.id === metaEdit) : null);
});
document.addEventListener('input', e => { if (/^(mt_v|mt_ya|mt_f)$/.test(e.target.id) && $('mt_prev')) $('mt_prev').innerHTML = previaMeta(metaEdit ? S.metas.find(m => m.id === metaEdit) : null); });
document.addEventListener('change', e => { if (/^(mt_ritmo|mt_f|mt_cada)$/.test(e.target.id) && $('mt_prev')) $('mt_prev').innerHTML = previaMeta(metaEdit ? S.metas.find(m => m.id === metaEdit) : null); });
// Próximo apartado cuando en esta quincena no te toca
function proximoApartado(m) {
  if (!m.f) return null; let k = mover(actual(), 1);
  for (let i = 0; i < 48 && k <= quin(m.f); i++, k = mover(k, 1)) if (tocaRitmo(m, k)) { const falta = m.total - tieneMeta(m); return falta > 0 ? [k, Math.ceil(falta / Math.max(1, turnosMeta(m, k)))] : null; }
  return null;
}
const nombreQ = k => `el pago del ${fecha2(pagoDeQ(k))}`;
const PLAZOS = [[30, '1 mes'], [90, '3 meses'], [180, '6 meses'], [365, '1 año'], [0, 'Sin fecha']];
function filaMeta(m) {
  const tiene = tieneMeta(m), pct = Math.min(100, Math.floor(tiene / m.total * 100)), [pe, pt] = plazo(m), cuota = cuotaMeta(m), lista = tiene >= m.total;
  return `<div class="meta">
    <div class="f">${ico(m.e, lista ? 'ok' : '')}<span style="flex:1"><b>${html(m.n)}</b><br><span class="plazo ${pt === 'Corto plazo' ? 'corto' : pt === 'Ya pasó la fecha' ? 'tarde' : ''}">${pe} ${pt}</span>${m.f ? ` <span class="m">· ${fecha2(m.f)}</span>` : ''}</span><b class="monto">${pct}%</b></div>
    <div class="bar"><i style="width:${pct}%;background:#2F8F55"></i></div>
    <span class="m">${pesos(tiene)} de ${pesos(m.total)}${lista ? '' : ` · faltan ${pesos(m.total - tiene)}`}</span>
    ${lista ? '' : cuota ? `<span class="auto">⚙️ Se aparta solo: <b>${pesos(cuota)}</b> esta quincena, en "Separa así tu plata"</span>` : !m.f ? '<span class="m">💡 Ponle fecha (✏️) y se aparta sola cada quincena.</span>' : (p => p ? `<span class="auto">⚙️ Próximo apartado: <b>${pesos(p[1])}</b> en ${nombreQ(p[0])}</span>` : '')(proximoApartado(m))}
    ${m.pago ? `<span class="m">${m.cada ? `🔁 Se repite cada ${m.cada === 12 ? 'año' : '6 meses'}` : 'Pago de una sola vez'} · apartas ${ritmoCorto(m.ritmo)}</span>` : m.ritmo ? `<span class="m">Apartas ${ritmoCorto(m.ritmo)}</span>` : ''}
    ${m.pago && !lista ? `<button class="chico" data-a="metaPagada" data-v="${html(m.id)}">✅ Ya lo pagué</button>` : ''}
    ${lista ? `<div class="caja bien"><b>🎉 ${m.pago ? '¡Ya tienes la plata completa!' : '¡Lo lograste!'}</b><span>${m.pago ? 'Cuando lo pagues, márcalo y lo registro.' : 'Cuando la uses, márcala y la saco de tu ahorro.'}</span><button class="p" data-a="${m.pago ? 'metaPagada' : 'metaUsada'}" data-v="${html(m.id)}">✅ ${m.pago ? 'Ya lo pagué' : 'Ya la usé'}</button></div>`
    : abonando === m.id ? `<div class="f">${dinero('abm', 0, String(miles(Math.min(libreMetas(), m.total - tiene) || 50000)))}<button class="p chico" data-a="abonar" data-v="${html(m.id)}">Abonar</button><button class="chico" data-a="abrirAbono" data-v="">✕</button></div>
      <span class="m">Tienes ${pesos(libreMetas())} de ahorro sin asignar.</span>`
    : `<div class="f" style="justify-content:flex-start"><button class="chico" data-a="abrirAbono" data-v="${html(m.id)}">➕ Abonar</button><button class="chico" data-a="editMeta" data-v="${html(m.id)}" aria-label="Editar">✏️</button><button class="chico" data-a="quitaMeta" data-v="${html(m.id)}" aria-label="Borrar">🗑️</button></div>`}
  </div>`;
}
function vMetas() {
  const act = metasActivas().sort((a, b) => (a.f || '9') < (b.f || '9') ? -1 : 1), hechas = S.metas.filter(m => m.hecha), ah = Math.max(0, ahorrado()), libre = libreMetas();
  const e = metaEdit ? S.metas.find(m => m.id === metaEdit) : null, sobre = suma(act, m => m.ap) - ah;
  return `<div class="k g" id="metas"><div class="f"><h2>🎯 Metas y apartados</h2><span class="pill">🐷 ${pesos(ah)} ahorrado</span></div>
    ${act.length && libre >= 1000 ? `<div class="caja"><span>Tienes <b>${pesos(libre)}</b> de ahorro sin asignar a ninguna meta.</span><button class="p" data-a="repartirMetas">⚡ Repartir entre mis metas</button></div>` : ''}
    ${sobre > 1000 ? `<p class="m">⚠️ Tus metas tienen ${pesos(sobre)} más de lo que hay en tu ahorro (sacaste plata del ahorro). Revisa los abonos.</p>` : ''}
    ${act.map(filaMeta).join('') || '<p class="m">Ponte metas (un celular, un viaje) o crea apartados para gastos que llegan en una fecha (SOAT, impuestos, matrícula, regalos de diciembre). Te digo cuánto apartar y se separa solo.</p>'}
    <details id="dMeta" ${e ? 'open' : ''}><summary><b>${e ? '✏️ Editar meta' : '＋ Nueva meta'}</b></summary><div class="g" style="margin-top:12px">
      <div class="seg"><button data-a="mtipo" data-v="meta" aria-pressed="${!(e ? e.pago : MT.pago)}">🎯 Meta de ahorro</button><button data-a="mtipo" data-v="pago" aria-pressed="${!!(e ? e.pago : MT.pago)}">📆 Apartado para un gasto</button></div>
      <p class="m">${(e ? e.pago : MT.pago) ? 'Para cualquier gasto grande que llega en una fecha: SOAT, impuestos, matrícula, regalos de diciembre, vacaciones, la prima del seguro… Estimas el valor y la fecha, eliges cada cuánto apartar y Rinde lo separa solo.' : 'Algo que quieres comprar o lograr: un celular, un viaje, un regalo.'}</p>
      <label class="m">${(e ? e.pago : MT.pago) ? '¿Para qué gasto es?' : '¿Para qué?'}<input id="mt_n" placeholder="${(e ? e.pago : MT.pago) ? 'SOAT de la moto' : 'Celular nuevo'}" maxlength="40" value="${html(e?.n || '')}"></label>
      <label class="m">${(e ? e.pago : MT.pago) ? '¿Cuánto calculas que vale?' : '¿Cuánto cuesta?'}${dinero('mt_v', e?.total || 0, '1.200.000')}</label>
      <span class="m">${(e ? e.pago : MT.pago) ? '¿Cuándo hay que pagarlo?' : '¿Para cuándo la quieres?'}</span>${chipsPlazo('mplazo', 'mnose', !(e ? e.pago : MT.pago))}
      <input type="date" id="mt_f" value="${e?.f || ''}" aria-label="Fecha">
      ${(e ? e.pago : MT.pago) ? '' : bloqueCuota('mt_c', 'msug', S.mes / 2)}
      <label class="m">¿Cada cuánto quieres apartar?<select id="mt_ritmo" style="width:100%">${Object.entries(ritmos()).map(([k, t]) => `<option value="${k}" ${k === (e?.ritmo || 'q') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${(e ? e.pago : MT.pago) ? `<label class="m">¿Se repite?<select id="mt_cada" style="width:100%">${[[0, 'No, es una sola vez'], [12, 'Sí, cada año'], [6, 'Sí, cada 6 meses']].map(([k, t]) => `<option value="${k}" ${k === (e?.cada ?? 12) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
      <label class="m">¿Ya tienes algo guardado para esto por fuera? (opcional)${dinero('mt_ya', e?.ya || 0)}</label>
      <p class="previa" id="mt_prev">${previaMeta(e)}</p>
      <button class="p" data-a="guardarMeta">${e ? '💾 Guardar cambios' : (MT.pago ? '📆 Crear apartado' : '🎯 Crear meta')}</button>${e ? '<button data-a="editMeta" data-v="">Cancelar</button>' : ''}
    </div></details>
    ${hechas.length ? `<details id="dHechas"><summary><b>🏆 Metas cumplidas (${hechas.length})</b></summary>${hechas.map(m => `<div class="f it">${ico(m.e, 'ok')}<span style="flex:1"><b>${html(m.n)}</b><br><span class="m">${pesos(m.total)} · ${fecha2(m.hecha)}</span></span><button class="chico" data-a="quitaMeta" data-v="${html(m.id)}" aria-label="Borrar">🗑️</button></div>`).join('')}</details>` : ''}
  </div>`;
}

function textoSim(c, extra) {
  const a = simular(c, 0), b = simular(c, extra), n = a.n - b.n, i = a.total - b.total;
  return `Terminas en ${b.n} ${b.n === 1 ? 'mes' : 'meses'}${n ? `, ${n} antes` : ''}${i > 1000 ? `. Te ahorras unos ${pesos(i)} en intereses` : ''}.`;
}
function vCreditos() {
  const l = creditos();
  return `<div class="h"><span class="m">💳 Debes en créditos (estimado)</span><div class="num">${pesos(suma(l, saldo))}</div><span class="m">Cuotas al mes: ${pesos(suma(l.filter(activa), c => c.m))}</span></div>
  ${vPrestamos()}
  ${l.map(c => {
    const v = vence(c), hechas = c.total - c.faltan;
    return `<div class="k"><div class="f"><h2>${emo(c.n, '💳')} ${html(c.n)}</h2>${c.faltan ? `<span class="${v.dias < 0 ? 'mal' : v.dias <= 5 ? 'ojo' : 'info'}" style="border-radius:8px;padding:3px 8px;font-size:14px">${cuando(v.dias)}</span>` : '<b>¡Pagado! 🎉</b>'}</div>
    <div class="bar"><i style="width:${c.total ? hechas / c.total * 100 : 0}%;background:#E07B1A"></i></div><div class="f m"><span>${hechas} de ${c.total} cuotas</span><span>Cuota ${pesos(c.m)}</span></div>
    ${c.faltan ? `<div class="d" style="margin:12px 0"><button class="p" data-a="cuenta" data-v="${html(c.id)}">✅ Ya pagué</button><button data-a="recordar" data-v="${html(c.id)}">🔔 Recordarme</button></div>
    <label class="m">✂️ Cómo lo apartas${selPago('cq_' + c.id, c.q, `data-cq="${html(c.id)}"`)}</label>
    <label class="m">Si abonas extra al mes: <b>$0</b><input type="range" min="0" max="${Math.max(50000, Math.ceil(c.m / 10000) * 10000)}" step="10000" value="0" data-sim="${html(c.id)}"></label><p>${textoSim(c, 0)}</p>` : ''}
    <button data-a="quitaCredito" data-v="${html(c.id)}">Quitar</button></div>`;
  }).join('')}
  <div class="k g"><h2>➕ Agregar un crédito</h2><label class="m" for="cn">Nombre</label><input id="cn" placeholder="Tarjeta">
    <label class="m" for="cm">Valor de la cuota</label>${dinero('cm', 0)}
    <div class="d"><label class="m">Cuotas en total<input id="ct" inputmode="numeric" placeholder="12"></label><label class="m">Cuotas que faltan<input id="cf" inputmode="numeric" placeholder="7"></label></div>
    <div class="d"><label class="m">Día de pago<input id="cd" inputmode="numeric" placeholder="15"></label><label class="m">Tasa E.A. % (opcional)<input id="ci" inputmode="decimal" placeholder="25,5"></label></div>
    <label class="m" for="cq">✂️ ¿Cómo quieres apartar la cuota?</label>${selPago('cq', 0)}
    <button class="p" data-a="credito">Guardar crédito</button><p class="m">La tasa efectiva anual (E.A.) aparece en tu extracto. Los saldos son estimados; el exacto lo tiene tu banco.</p></div>`;
}

// Un gasto en lista: tocarlo lo abre para editar; deslizarlo a la izquierda muestra ✏️ y 🗑️
const filaPago = x => `<div class="desliza"><div class="acciones"><button data-a="editarPago" data-v="${html(x.id)}" aria-label="Editar">✏️</button><button class="rojo" data-a="quitaPago" data-v="${html(x.id)}" aria-label="Borrar">🗑️</button></div>
  <div class="frente f" data-a="editarPago" data-v="${html(x.id)}">${ico(ecat(x.c), '', S.cats.find(c => c.id === x.c)?.col)}<span style="flex:1;min-width:0"><b>${html(x.n)}</b><br><span class="m">${CATS[x.c][0]} · ${x.f.split('-').reverse().join('/')}${x.mp ? ` · ${METODOS[x.mp][1]}` : ''}</span></span><b class="monto">${pesos(x.m)}</b></div></div>`;
const barras = (l, alto, claro) => { const max = Math.max(1, ...l.map(x => x[1])); return `<div class="col">${l.map(([t, v]) => `<span>${v ? Math.round(v / 1000) + 'k' : ''}<i style="height:${Math.max(4, v / max * alto)}px;background:${v === max ? '#F7A03C' : claro ? '#B79BE8' : '#6B46B5'}"></i>${t}</span>`).join('')}</div>`; };
function vMetodos(k) {
  const l = S.pagos.filter(p => p.mp && quinDe(p.f) === k), tot = suma(l, p => p.m);
  if (!tot) return '';
  return `<div class="k"><h2>💳 Cómo pagaste esta quincena</h2>${Object.entries(METODOS).map(([v, [t, e]]) => [t, e, suma(l.filter(p => p.mp === v), p => p.m)]).filter(x => x[2]).map(([t, e, v]) => `<div class="f"><span>${e} ${t}</span><b>${pesos(v)}</b></div><div class="bar"><i style="width:${v / tot * 100}%"></i></div>`).join('')}</div>`;
}

// ===== Automatizaciones: atajos del iPhone =====
// Cada tarjeta trae: qué hace, el enlace para copiar, pasos de a uno con los nombres exactos del iPhone,
// un dibujo de cómo debe quedar el atajo, cómo probarlo y qué hacer si no funciona.
const RINDE_URL = () => location.origin + location.pathname;
const usadoHace = k => { const f = leerPref(k, ''); if (!f) return null; const n = Math.round((enFechaV(hoyF()) - enFechaV(f)) / 864e5); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`; };
// Botón para copiar el enlace, con el enlace a la vista para revisar que quedó bien pegado
const copiarEnlace = (u, txt = 'Copiar enlace') => `<span class="copia"><button class="chico p" data-a="copiarTxt" data-v="${html(u)}">📋 ${txt}</button><code>${html(u.replace(/^https?:\/\//, ''))}</code></span>`;
// Dibujo de cómo debe quedar el atajo (bloques como en la app Atajos)
const asiQueda = (titulo, bloques) => `<div class="asi"><span class="m"><b>${titulo}</b></span>${bloques.map(([e, n, det], i) => `${i ? '<i class="flecha-b">↓</i>' : ''}<div class="b">${ico(e)}<span><b>${n}</b>${det ? `<br><span class="m">${det}</span>` : ''}</span></div>`).join('')}</div>`;
function tarjetaAuto({ e, t, hace, clave, antes = '', pasos, queda, prueba, falla }) {
  const u = clave && usadoHace(clave);
  return `<div class="k g auto-t"><div class="f">${ico(e, u ? 'ok' : '')}<span style="flex:1"><b>${t}</b><br><span class="m">${!clave ? 'Se arma una sola vez' : u ? `✅ Funcionando · último uso ${u}` : '⚪ Sin activar'}</span></span></div>
    <p class="m">${hace}</p>
    <details id="d_${clave || t.length}"><summary><b>Cómo armarlo, paso a paso</b></summary>${antes}
      <ol class="pasos">${pasos.map(p => `<li>${p}</li>`).join('')}</ol>${queda || ''}
      ${prueba ? `<p class="m"><b>🧪 Pruébalo:</b> ${prueba}</p>` : ''}${falla ? `<details class="falla"><summary class="m">¿No funciona?</summary><ul class="pasos">${falla.map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}</details></div>`;
}
// Pasos comunes de "Oye Siri, ___": un atajo con nombre que pregunta y abre Rinde
function pasosSiri(nombre, pedir, enlace) {
  const dictar = pedir === 'dictar';
  return [
    `Toca este botón: ${copiarEnlace(enlace)} Queda copiado para pegarlo en el paso 6.`,
    `Abre la app <b>Atajos</b> (ícono de cuadritos de colores). Abajo toca <b>Atajos</b> y luego el <b>＋</b> de arriba a la derecha. Si te sale "Describe un atajo", elige crearlo en blanco.`,
    `Arriba toca el nombre ("Nuevo atajo") → <b>Renombrar</b> → escribe <b>${nombre}</b>. Ese es el nombre que le dirás a Siri.`,
    dictar ? `Toca <b>Buscar acciones</b>, escribe <b>dictar</b> y toca <b>Dictar texto</b>. Toca la flechita <b>›</b> del bloque y pon <b>Idioma: Español</b> y <b>Dejar de escuchar: Tras una pausa</b>.`
      : `Toca <b>Buscar acciones</b>, escribe <b>solicitar</b> y toca <b>Solicitar entrada</b>. Donde dice "Pregunta" escribe: <b>${pedir}</b>.`,
    `Busca <b>codificar</b> y toca <b>Codificar URL</b>. Debe quedar con la palabra azul <b>${dictar ? 'Texto dictado' : 'Entrada proporcionada'}</b> (si dice otra cosa, tócala y elige esa).`,
    `Busca <b>abrir url</b> y toca <b>Abrir URL</b>. Toca el campo azul <b>URL</b>, borra lo que tenga y <b>pega</b> el enlace (deja presionado → Pegar). Justo después, sin espacio, toca en la barra de arriba del teclado la variable azul <b>URL codificada</b> (en algunos iPhone dice <b>Texto codificado</b>).`,
    `Toca <b>OK</b> (o la ✕) arriba para guardar. Listo.`
  ];
}
// "Oye Siri, pago" con el buzón: registra sin abrir Rinde
function tarjetaBuzon() {
  const b = buzon(), ok = b?.repo && b?.token;
  const clave = ok ? `<span class="copia"><button class="chico p" data-a="copiarTxt" data-v="${html('Bearer ' + b.token)}">📋 Copiar clave</button><code>Bearer ${html(b.token.slice(0, 14))}…</code></span>` : '';
  return tarjetaAuto({ e: '📥', t: 'Oye Siri, pago (sin abrir Rinde)', clave: 'auto-buzon',
    hace: 'Dices <b>"Oye Siri, pago"</b> y luego <b>"almuerzo quince mil"</b>. Siri te responde "Anotado" y <b>no se abre nada</b>. Cuando abras Rinde, el gasto ya aparece registrado. Es la forma recomendada.',
    antes: ok ? '' : '<p class="m">⚠️ Primero conecta tu buzón: <button class="chico" data-a="irAjuste" data-v="buzon">Ir a Ajustes → Buzón de Siri</button></p>',
    pasos: ok ? [
      `Toca este botón: ${copiarEnlace(buzonURL(b), 'Copiar dirección del buzón')}`,
      'Abre <b>Atajos</b> → <b>＋</b>. Arriba toca el nombre → <b>Renombrar</b> → <b>Pago</b>. (Si ya tenías un atajo llamado Pago, bórralo primero.)',
      'Busca <b>dictar</b> → <b>Dictar texto</b>. En la flechita <b>›</b> pon <b>Idioma: Español</b> y <b>Dejar de escuchar: Tras una pausa</b>.',
      'Busca <b>obtener contenido</b> → <b>Obtener contenido de URL</b>. Toca el campo azul <b>URL</b> y <b>pega</b> la dirección del buzón.',
      `Toca la flechita <b>›</b> de ese bloque. En <b>Método</b> elige <b>POST</b>.`,
      `En <b>Encabezados</b> toca <b>Agregar nuevo encabezado</b>. En Clave escribe <b>Authorization</b> y en Texto pega la clave: ${clave}`,
      'Agrega otro encabezado: Clave <b>Accept</b>, Texto <b>application/vnd.github+json</b>.',
      'En <b>Cuerpo de la solicitud</b> elige <b>JSON</b> → <b>Agregar nuevo campo</b> → <b>Texto</b>. Clave: <b>body</b>. En el valor escribe <b>pago: </b> (con el espacio) y después toca la variable <b>Texto dictado</b>.',
      'Busca <b>mostrar resultado</b> → <b>Mostrar resultado</b>. Escribe <b>✅ Anotado: </b> y toca la variable <b>Texto dictado</b>. Siri te lo dirá en voz.',
      'Toca <b>OK</b> para guardar.'] : ['Conecta tu buzón en Ajustes y vuelve aquí: te salen los pasos con tus datos listos para copiar.'],
    queda: ok ? asiQueda('Así debe quedar tu atajo "Pago":', [['🎤', 'Dictar texto', 'Español · tras una pausa'], ['🌐', 'Obtener contenido de URL', 'POST · Authorization y Accept · JSON body: "pago: " + Texto dictado'], ['💬', 'Mostrar resultado', '✅ Anotado: Texto dictado']]) : '',
    prueba: ok ? 'di "Oye Siri, pago" y luego "taxi doce mil". Siri dice "Anotado". Abre Rinde: sale "📥 Siri: anoté 1 movimiento".' : '',
    falla: ok ? ['Si Siri dice un error 401: la clave se venció o está mal copiada. Crea una nueva en GitHub y pégala en Ajustes → Buzón.', 'Si dice 404: revisa la dirección del buzón (vuelve a copiarla con el botón) y que exista el issue #1.', 'Revisa que en el cuerpo la clave sea <b>body</b> en minúscula.', 'Para <b>ingresos</b> haz otro atajo igual llamado <b>Ingreso</b> y en el cuerpo pon <b>ingreso: </b> + Texto dictado.', 'Para los avisos del banco: en la automatización de Notificación usa este mismo bloque, con <b>tarjeta: </b> o <b>sueldo: </b> + el texto de la notificación. Así tampoco se abre Rinde.'] : null });
}
function vAuto() {
  if (ANDROID) return vAutoAndroid();
  const url = RINDE_URL();
  const bloquesSiri = (dictar, h) => [[dictar ? '🎤' : '📝', dictar ? 'Dictar texto' : 'Solicitar entrada', dictar ? 'Español · tras una pausa' : 'Pregunta tu frase'], ['🔗', 'Codificar URL', dictar ? 'Texto dictado' : 'Entrada proporcionada'], ['🧭', 'Abrir URL', `${url.replace(/^https?:\/\//, '')}#${h}= + URL codificada`]];
  const fallaSiri = ['Revisa que el atajo se llame exactamente como lo dices (sin tilde ni signos raros).', 'Abre el atajo y mira que en <b>Abrir URL</b> esté el enlace completo y pegada al final la variable azul. Sin espacio entre los dos.', 'Si Rinde abre pero no anota nada, vuelve a copiar el enlace con el botón y pégalo de nuevo.', 'La primera vez el iPhone pregunta si dejas abrir Rinde: toca <b>Permitir siempre</b>.'];
  const notif = (palabra, ejemplo, enlace) => [
    `Toca este botón: ${copiarEnlace(enlace)}`,
    `Abre <b>Atajos</b> y abajo toca <b>Automatización</b> → <b>＋</b> (o <b>Nueva automatización</b>).`,
    `Elige <b>Notificación</b>. En <b>App</b> elige la app de tu banco. En el texto del mensaje pon <b>Contiene</b>: <b>${palabra}</b>.`,
    `Marca <b>Ejecutar inmediatamente</b> (y apaga "Notificar al ejecutar" si quieres). Toca <b>Siguiente</b> → <b>Nuevo atajo en blanco</b>.`,
    `Busca <b>codificar</b> y toca <b>Codificar URL</b>. Toca la palabra azul y elige <b>Entrada del atajo</b> (o <b>Notificación</b>). Si te deja escoger qué parte, elige el <b>texto</b> o <b>cuerpo</b> del aviso.`,
    `Busca <b>abrir url</b> y toca <b>Abrir URL</b>. En el campo azul <b>pega</b> el enlace y justo después toca la variable <b>URL codificada</b>.`,
    `Toca <b>Listo</b>. Desde ahora, cuando llegue un aviso como "${ejemplo}", Rinde se abre y lo anota.`
  ];
  const bloquesNotif = (h, palabra) => [['🔔', 'Al recibir notificación', `De tu banco · contiene "${palabra}"`], ['🔗', 'Codificar URL', 'Cuerpo de la notificación'], ['🧭', 'Abrir URL', `${url.replace(/^https?:\/\//, '')}#${h}= + URL codificada`]];
  const fallaNotif = ['Mira un aviso real de tu banco y usa una palabra que siempre traiga (por ejemplo <b>compra</b>, <b>pago</b> o <b>nómina</b>).', 'Revisa que las notificaciones del banco estén activadas en Ajustes del iPhone.', 'El iPhone a veces se salta algún aviso. Si una compra no quedó, anótala a mano con ＋.', '¿Tu banco manda <b>SMS</b>? Elige <b>Mensaje</b> en vez de Notificación, pon que contenga la palabra, y en Codificar URL elige el <b>Mensaje</b> → <b>Contenido</b>.', 'Necesitas iOS 27 o más nuevo (Ajustes → General → Información).'];
  return `<div class="h"><div class="f"><button class="redondo" data-a="ver" data-v="ajustes" aria-label="Volver">‹</button><b style="font-size:22px;flex:1">⚡ Automatizaciones</b></div><p class="m" style="margin-top:8px">Se arman <b>una sola vez</b> en la app <b>Atajos</b> del iPhone. Abre una, sigue los pasos en orden y al final pruébala.</p></div>
  ${tarjetaBuzon()}
  <div class="k g info"><b>💡 Antes de empezar</b><span class="m">Ten Rinde y Atajos a la mano: cada tarjeta tiene un botón <b>📋 Copiar enlace</b>. Lo copias aquí, vas a Atajos y lo pegas donde dicen los pasos.</span></div>
  ${tarjetaAuto({ e: '🗣️', t: 'Oye Siri, pago (abriendo Rinde)', clave: 'auto-pago',
    hace: 'La forma sin buzón: dices <b>"Oye Siri, pago"</b> y luego <b>"almuerzo quince mil"</b>, y se abre Rinde y lo anota. Ojo: en iPhone los atajos abren <b>Safari</b>, que guarda datos aparte de la app de tu pantalla de inicio. Si usas Rinde desde el ícono, usa mejor la del buzón.',
    pasos: pasosSiri('Pago', 'dictar', url + '#pago='), queda: asiQueda('Así debe quedar tu atajo "Pago":', bloquesSiri(true, 'pago')),
    prueba: 'di "Oye Siri, pago", espera a que te escuche y di "taxi doce mil". Rinde debe abrir mostrando "Anotado".', falla: fallaSiri })}
  ${tarjetaAuto({ e: '🤔', t: 'Oye Siri, ¿puedo?', clave: 'auto-puedo',
    hace: 'Dices <b>"Oye Siri, puedo"</b> y luego <b>"tenis 180 mil"</b>. Rinde te responde si te alcanza sin pasarte. No anota nada.',
    pasos: pasosSiri('Puedo', 'dictar', url + '#puedo='), queda: asiQueda('Así debe quedar tu atajo "Puedo":', bloquesSiri(true, 'puedo')),
    prueba: 'di "Oye Siri, puedo" y luego "pizza 40 mil".', falla: fallaSiri })}
  ${tarjetaAuto({ e: '💰', t: 'Oye Siri, ingreso', clave: 'auto-ingreso',
    hace: 'Dices <b>"Oye Siri, ingreso"</b> y luego <b>"venta 80 mil"</b>. Queda anotado como otro ingreso de la quincena.',
    pasos: pasosSiri('Ingreso', 'dictar', url + '#ingreso='), queda: asiQueda('Así debe quedar tu atajo "Ingreso":', bloquesSiri(true, 'ingreso')),
    prueba: 'di "Oye Siri, ingreso" y luego "venta cincuenta mil".', falla: fallaSiri })}
  ${tarjetaAuto({ e: '💳', t: 'Compras con tarjeta (automático)', clave: 'auto-tarjeta',
    hace: 'Cuando tu banco te avisa una compra, Rinde se abre y la anota sola, sin que digas nada.',
    pasos: notif('compra', 'Compraste $25.000 en Éxito', url + '#tarjeta='), queda: asiQueda('Así debe quedar la automatización:', bloquesNotif('tarjeta', 'compra')),
    prueba: 'haz una compra pequeña con la tarjeta y mira si Rinde la anotó.', falla: fallaNotif })}
  ${tarjetaAuto({ e: '💵', t: 'Sueldo automático', clave: 'auto-sueldo',
    hace: 'Cuando tu banco te avisa que llegó la nómina, Rinde registra el sueldo solo.',
    pasos: notif('nómina', 'Recibiste un pago de nómina por $1.600.000', url + '#sueldo='), queda: asiQueda('Así debe quedar la automatización:', bloquesNotif('sueldo', 'nómina')),
    prueba: 'el día de pago, revisa en Rinde que apareció el sueldo.', falla: fallaNotif })}
  ${tarjetaAuto({ e: '⏰', t: 'Recordatorio de cada noche', clave: null,
    hace: 'Todas las noches a las 9 te sale un aviso: "¿Qué gastaste hoy?". Lo tocas, escribes "almuerzo 15 mil" y queda anotado.',
    pasos: [`Toca este botón: ${copiarEnlace(url + '#pago=')}`,
      'Abre <b>Atajos</b> → abajo <b>Automatización</b> → <b>＋</b>.',
      'Elige <b>Hora del día</b>. Pon <b>9:00 p. m.</b> y <b>Diariamente</b>. Marca <b>Ejecutar inmediatamente</b>. Toca <b>Siguiente</b> → <b>Nuevo atajo en blanco</b>.',
      'Busca <b>solicitar</b> y toca <b>Solicitar entrada</b>. En "Pregunta" escribe: <b>¿Qué gastaste hoy? (ej: almuerzo 15 mil)</b>.',
      'Busca <b>codificar</b> y toca <b>Codificar URL</b> (debe decir <b>Entrada proporcionada</b>).',
      'Busca <b>abrir url</b> y toca <b>Abrir URL</b>. Pega el enlace y justo después toca la variable <b>URL codificada</b>.',
      'Toca <b>Listo</b>. Si un día no gastaste nada, cancela la pregunta y ya.'],
    queda: asiQueda('Así debe quedar:', [['🕘', 'Hora del día', '9:00 p. m. · diariamente'], ['📝', 'Solicitar entrada', '¿Qué gastaste hoy?'], ['🔗', 'Codificar URL', 'Entrada proporcionada'], ['🧭', 'Abrir URL', `${url.replace(/^https?:\/\//, '')}#pago= + URL codificada`]]),
    antes: '<p class="m">Otra opción más fácil: en Ajustes → <b>Recordatorios</b> activa "Anotar gastos" y agrégalo al calendario (solo avisa, no pregunta).</p>' })}
  <div class="k g"><div class="f">${ico('💾', leerPref('respaldo', '') ? 'ok' : '')}<span style="flex:1"><b>Respaldo de un toque</b><br><span class="m">Guarda un archivo con tus datos en Archivos → iCloud Drive.</span></span></div><button data-a="respaldoArchivo">💾 Guardar respaldo ahora</button></div>
  ${INSTALADA() ? '' : `<div class="k g">${ico('📲')}<b>Pon Rinde en tu pantalla de inicio</b><p class="m">En Safari toca <b>Compartir</b> → <b>Agregar a inicio</b>. Se abre como una app, con su ícono, y Safari no borra tus datos.</p><p class="m">⚠️ La app de inicio guarda sus datos aparte: antes toca <b>Guardar respaldo</b> en Ajustes y, al abrirla, recupéralos.</p></div>`}`;
}

function vConsejos() {
  const n = control(actual()), v = n ?? 0;
  const msj = n === null ? '👋 Registra tu sueldo y empiezo a medir tu control.' : n >= 90 ? '🏆 Excelente. Tú mandas sobre tu plata.' : n >= 70 ? '💪 Vas bien. Con un ajuste pequeño quedas arriba.' : n >= 50 ? '👀 Ojo: todavía estás a tiempo de corregir.' : '🛑 Momento de frenar. Empieza por el primer consejo.';
  return `<div class="h" style="text-align:center"><div class="f" style="text-align:left"><button class="redondo" data-a="ver" data-v="todo" aria-label="Volver">‹</button><b style="font-size:20px;flex:1">💡 Consejos</b></div><div class="aro" style="background:conic-gradient(#F7A03C ${v}%,#65459F 0)"><div class="carita"><span>${carita(n)}</span><small>${n === null ? '–' : n + '%'}</small></div></div><p style="margin-top:14px;font-size:18px"><b>${msj}</b></p><span class="m">Mira tu ritmo de gasto, tu ahorro y tus créditos</span></div>
  ${consejos().map(c => `<div class="k ${c[0]}"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>`).join('')}
  <div class="k"><h2>🧠 El dato de hoy</h2>${DATOS[enFechaV(hoyF()).getDate() % DATOS.length]}</div>
  <p class="k m">Son guías generales calculadas con lo que registras, no asesoría financiera profesional.</p>`;
}


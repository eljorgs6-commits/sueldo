let vista = 'hoy', W = null, cubrir = null, destIng = 'repartir';
// Lo que vas escribiendo en el cuadro de registro (para no perderlo al cambiar de pestaña)
// hoja = la ventana que sube desde abajo (registrar o editar). ED = el gasto que estás editando.
let hoja = null, ED = null, busqueda = '', mesRes = null;
let R = { tipo: 'gasto', n: '', m: '', cat: null, fuente: 'f_otro', mp: undefined, tr: false, rep: false, fr: 'mes', dia: '' }, NC = null;

const EMOJIS = [
  [/arriendo|alquiler/, '🏠'], [/servicio|\bluz\b/, '💡'], [/comida|mercado/, '🍽️'], [/pasaje/, '🚌'], [/gusto|ocio/, '🎉'],
  [/ropa/, '👕'], [/ahorro/, '🐷'], [/imprevisto/, '🚨'], [/telefono|celular|iphone/, '📱'], [/viaje|vacaciones/, '✈️'],
  [/\bmoto\b/, '🏍️'], [/carro/, '🚗'], [/casa|apartamento/, '🏡'], [/estudio|universidad/, '📚'], [/computador|\bpc\b/, '💻'],
  [/recibo/, '🧾'], [/tarjeta|credito|prestamo/, '💳'], [/anterior/, '⏪'], [/dia a dia/, '🛍️'], [/otros/, '📦'],
  [/venta|vendi/, '🛍️'], [/ingreso|extra|bono|prima/, '💰'], [/regalo/, '🎁']
];
const emo = (n, otro = '💸') => (EMOJIS.find(e => e[0].test(simple(n))) || [0, otro])[1];
// Cuadrito redondeado con el emoji, como en las apps de bancos
const ico = (e, tono = '') => `<span class="ico ${tono}" aria-hidden="true">${e}</span>`;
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
  ['meta', '🎯', '¿Para qué quieres <em>ahorrar</em>?', 'Puedes dejarlo vacío y ponerlo después.', 'meta']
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
  if (tipo === 'meta') campo = `<label class="m" for="gn">Tu meta</label><input id="gn" placeholder="Viaje" value="${html(d.meta.n)}"><span class="m">¿Cuánto necesitas?</span>${grande(d.meta.total)}`;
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
function vSeparar() {
  const k = actual(), x = quincena(k), hay = !!S.q[k], l = listaSeparar(x, k), sep = separado(x);
  const falta = suma(l.filter(f => !sep[f[0]]), f => f[2]), listos = l.filter(f => sep[f[0]]).length;
  const filas = l.map(([id, n, m, nota, e]) => hay && sep[id]
    ? `<div class="f it hecho">${ico('✅', 'ok')}<span style="flex:1"><b>${html(n)}</b><br><span class="m">Separado y guardado</span></span><b class="monto">${pesos(m)}</b>
      <button class="chico" data-a="desmarcar" data-v="${html(id)}" aria-label="Desmarcar ${html(n)}">✏️</button></div>`
    : `<label class="f it">${hay ? `<input type="checkbox" data-sep="${html(id)}">` : ico(e || emo(n))}
      <span style="flex:1"><b>${hay ? (e || emo(n)) + ' ' : ''}${html(n)}</b><br><span class="m">${html(nota)}</span></span><b class="monto">${pesos(m)}</b></label>`).join('');
  if (hay && !Math.round(falta)) return `<details class="k bien"><summary><b>🎉 Ya separaste todo. ¡Bien hecho!</b></summary>${filas}</details>`;
  return `<div class="k"><div class="f"><h2>✂️ ${hay ? 'Separa así tu plata' : 'Cuando te paguen, separa así'}</h2>${hay ? `<span class="pill">${listos} de ${l.length}</span>` : ''}</div>
    <p class="m">${hay ? `Marca cada una cuando la separes. Te falta separar <b>${pesos(falta)}</b>.` : `De ${pesos(S.mes / 2)} que te llegan en la quincena:`}</p>${filas}</div>`;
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
  return `<div class="k g ${sobra < 0 ? 'ojo' : 'bien'}"><h2>🎁 Así cerró la ${q === 1 ? '1ra' : '2da'} quincena de ${MESES[m - 1]} ${a}</h2>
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
    <div class="seg"><button data-a="rtipo" data-v="gasto" aria-pressed="${g}">💸 Gasto</button><button data-a="rtipo" data-v="ingreso" aria-pressed="${!g}">💰 Ingreso</button></div>
    <div class="f"><input id="${g ? 'pago' : 'ing'}" class="grande" value="${html(R.n)}" placeholder="${g ? '¿En qué fue? Ej: tenis 180 mil' : '¿De dónde vino? Ej: venta 80 mil'}" aria-label="${g ? 'En qué fue' : 'De dónde vino'}">
      <button class="mic" data-a="dictar" aria-label="Dictar con la voz">🎤</button></div>
    <label class="plata"><span>$</span><input id="rm" class="din" inputmode="numeric" placeholder="0" value="${html(R.m)}" aria-label="Valor"></label>
    ${g && R.tr ? '' : `<span class="m">${g ? 'Selecciona una categoría (o la adivino por el nombre)' : '¿De dónde viene esa plata?'}</span>
    <div class="tiles">${tiles.join('')}<button class="tile mas" data-a="nuevaCat" data-v="${R.tipo}"><span class="ico">＋</span><span>Agregar</span></button></div>`}
    ${g ? `${R.tr ? '' : `<span class="m">¿Cómo pagaste?</span><div class="chips">${Object.entries(METODOS).map(([v, [t, e]]) => `<button data-a="rmp" data-v="${v}" aria-pressed="${v === R.mp}">${e} ${t}</button>`).join('')}</div>`}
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
  Comida: '🍔 hamburguesa comida rapida|🍕 pizza|🌮 taco mexicana|🍣 sushi|🍝 pasta|🥗 ensalada saludable|🍗 pollo|🍰 postre torta|🍜 sopa|🥘 almuerzo corrientazo|🍟 papas|🍩 dona|🥐 pan panaderia|🍎 fruta|🧁 ponque|☕ cafe tinto|🧃 jugo|🍺 cerveza|🍷 vino trago|🛒 mercado supermercado|🍽️ restaurante comida|🥩 carne|🍳 desayuno|🍦 helado',
  Transporte: '🚗 carro|🚌 bus|🚇 metro transmilenio|🚕 taxi uber didi|🛵 domicilio moto|🏍️ moto|🚲 bicicleta cicla|✈️ avion vuelo viaje|🚆 tren|⛽ gasolina tanqueo|🅿️ parqueadero|🛣️ peaje|🔧 taller mecanico|🛞 llanta',
  Hogar: '🏠 casa arriendo|💡 luz energia|💧 agua|🔥 gas|📶 internet wifi|📱 celular plan|🧹 aseo limpieza|🛋️ muebles|🧺 lavanderia ropa|🔨 arreglos herramienta|🪴 plantas|🐶 perro mascota|🐱 gato mascota|👶 bebe pañales|🧒 niños hijos colegio|🔑 administracion',
  Salud: '💊 drogueria medicina farmacia|🏥 medico hospital eps|🦷 odontologo dientes|👓 gafas optica|💪 gimnasio gym|🧴 cuidado personal crema|💇 peluqueria barberia corte|💅 uñas belleza|🧘 yoga bienestar|🩺 cita medica|🧠 terapia psicologo',
  Ocio: '🎬 cine pelicula|📺 netflix streaming television|🎵 musica spotify|🎮 videojuegos juegos|🎉 fiesta rumba|🍻 salida bar amigos|⚽ futbol deporte|🎟️ concierto evento boleta|📚 libros|🎨 arte|🏖️ playa vacaciones paseo|🎁 regalo|❤️ pareja novia novio cita|🎂 cumpleaños|🎲 apuestas loteria',
  Compras: '👕 ropa camiseta|👟 tenis zapatos|👜 bolso cartera|⌚ reloj|💻 computador portatil|🎧 audifonos tecnologia|🛍️ compras tienda|💄 maquillaje|🕶️ gafas accesorios|📦 pedido paquete envio|🧸 juguetes|🏷️ etiqueta otro',
  Plata: '💼 trabajo salario sueldo|💰 plata ingreso|💵 efectivo|💳 tarjeta credito|🏦 banco|🐷 ahorro alcancia|📈 inversion|🧾 recibo factura|🎓 estudio universidad curso|🤝 prestamo deuda|↩️ devolucion reembolso|⭐ favorito|📌 pendiente|🏪 negocio emprendimiento|🚚 importacion proveedor'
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
function vTengo(t, filas) {
  const hoy = enFechaV(hoyF()), base = Math.max(1, suma(filas, f => Math.max(0, f[2])));
  return `<div class="h"><span class="m">${t.hay ? `📍 Hoy ${hoy.getDate()} de ${MESES[hoy.getMonth()]} tienes` : '⏳ Cuando te paguen tendrás'}</span>
    <div class="num">${pesos(t.total)}</div>
    <p class="m">${t.hay ? 'Según el sueldo y los pagos que has registrado' : 'La mitad de lo que ganas al mes'}</p>
    <div class="stack">${filas.map(f => `<i style="width:${Math.max(0, f[2]) / base * 100}%;background:${f[3]}"></i>`).join('')}</div></div>`;
}
function vSaldos(filas) {
  return `<div class="k"><h2>👛 Lo que te queda de cada cosa</h2>${filas.map(f => `<div class="it"><div class="f">${ico(emo(f[0]))}<span style="flex:1"><b>${f[0]}</b><br><span class="m">${html(f[1])}</span></span>
    <b class="monto" ${f[2] < 0 ? 'style="color:#A3261F"' : ''}>${pesos(f[2])}</b></div>
    ${f[4] ? `<div class="bar"><i style="width:${Math.min(100, Math.max(0, f[2] / f[4] * 100))}%;background:${f[3]}"></i></div>` : ''}</div>`).join('')}</div>`;
}

function vHoy() {
  const r = resumen(), hay = !!S.q[r.k], c = consejos()[0], prox = !!S.q[mover(r.k, 1)], t = tengo(), filas = filasTengo(t);
  const viene = S.cuentas.filter(activa).map(x => ({ x, v: vence(x) })).filter(o => o.v.dias <= 20).sort((a, b) => a.v.dias - b.v.dias);
  const sueldo = hay && prox ? '' : `<div class="k g"><b>💵 ${hay ? '¿Llegó tu próximo sueldo?' : '¿Ya te pagaron esta quincena?'}</b><label class="m" for="sueldo">¿Cuánto llegó?</label>${dinero('sueldo', S.mes / 2)}
    ${hay ? '' : `<label class="m" for="previo">¿Cuánto llevas gastado ya de esa plata? (sin arriendo, recibos ni créditos)</label>${dinero('previo', 0)}`}
    <button class="${hay ? '' : 'p'}" data-a="sueldo" data-v="${hay ? mover(r.k, 1) : r.k}">Registrar sueldo</button></div>`;
  const sinPerfil = S.mes && !S.perfil.foco ? `<div class="k g info"><b>✨ Personaliza Rinde</b><span>Contesta 3 preguntas rápidas y te creo las categorías de lo que más se te va.</span><button class="p" data-a="perfil">Empezar</button></div>` : '';
  return `${vTengo(t, filas)}
  ${typeof extraHoy === 'function' ? extraHoy() : ''}
  ${vCubrir()}
  ${sinPerfil}
  ${vCierre()}
  ${vSeparar()}
  ${hay ? '' : sueldo}
  ${c ? `<div class="k ${c[0]}"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>` : ''}
  ${hoja ? '' : vRegistro()}
  ${t.hay ? vSaldos(filas) : ''}
  ${hay ? vMover() : ''}
  <div class="k"><h2>📅 Lo que viene</h2>${viene.map(({ x, v }) => `<div class="f it">${ico(emo(x.n, x.t === 'c' ? '💳' : '🧾'), v.dias < 0 ? 'rojo' : '')}<span style="flex:1"><b>${html(x.n)}</b><br><span class="m">${cuando(v.dias)} · ${pesos(x.m)}</span></span><button class="chico" data-a="cuenta" data-v="${html(x.id)}">Ya pagué</button></div>`).join('') || '<p class="m">No hay pagos en los próximos 20 días. 😌</p>'}</div>
  ${vMetas()}
  ${hay ? sueldo : ''}`;
}

// ===== Metas de ahorro (cortas y largas) =====
let abonando = null, metaEdit = null;
const PLAZOS = [[30, '1 mes'], [90, '3 meses'], [180, '6 meses'], [365, '1 año'], [0, 'Sin fecha']];
function filaMeta(m) {
  const tiene = tieneMeta(m), pct = Math.min(100, Math.floor(tiene / m.total * 100)), [pe, pt] = plazo(m), cuota = cuotaMeta(m), lista = tiene >= m.total;
  return `<div class="meta">
    <div class="f">${ico(m.e, lista ? 'ok' : '')}<span style="flex:1"><b>${html(m.n)}</b><br><span class="plazo ${pt === 'Corto plazo' ? 'corto' : pt === 'Ya pasó la fecha' ? 'tarde' : ''}">${pe} ${pt}</span>${m.f ? ` <span class="m">· ${fecha2(m.f)}</span>` : ''}</span><b class="monto">${pct}%</b></div>
    <div class="bar"><i style="width:${pct}%;background:#2F8F55"></i></div>
    <span class="m">${pesos(tiene)} de ${pesos(m.total)}${lista ? '' : ` · faltan ${pesos(m.total - tiene)}`}</span>
    ${lista ? '' : cuota ? `<span class="auto">⚙️ Se aparta solo: <b>${pesos(cuota)}</b> esta quincena, en "Separa así tu plata"</span>` : !m.f ? '<span class="m">💡 Ponle fecha (✏️) y se aparta sola cada quincena.</span>' : ''}
    ${lista ? `<div class="caja bien"><b>🎉 ¡Lo lograste!</b><span>Cuando la uses, márcala y la saco de tu ahorro.</span><button class="p" data-a="metaUsada" data-v="${html(m.id)}">✅ Ya la usé</button></div>`
    : abonando === m.id ? `<div class="f">${dinero('abm', 0, String(miles(Math.min(libreMetas(), m.total - tiene) || 50000)))}<button class="p chico" data-a="abonar" data-v="${html(m.id)}">Abonar</button><button class="chico" data-a="abrirAbono" data-v="">✕</button></div>
      <span class="m">Tienes ${pesos(libreMetas())} de ahorro sin asignar.</span>`
    : `<div class="f" style="justify-content:flex-start"><button class="chico" data-a="abrirAbono" data-v="${html(m.id)}">➕ Abonar</button><button class="chico" data-a="editMeta" data-v="${html(m.id)}" aria-label="Editar">✏️</button><button class="chico" data-a="quitaMeta" data-v="${html(m.id)}" aria-label="Borrar">🗑️</button></div>`}
  </div>`;
}
function vMetas() {
  const act = metasActivas().sort((a, b) => (a.f || '9') < (b.f || '9') ? -1 : 1), hechas = S.metas.filter(m => m.hecha), ah = Math.max(0, ahorrado()), libre = libreMetas();
  const e = metaEdit ? S.metas.find(m => m.id === metaEdit) : null, sobre = suma(act, m => m.ap) - ah;
  return `<div class="k g" id="metas"><div class="f"><h2>🎯 Tus metas</h2><span class="pill">🐷 ${pesos(ah)} ahorrado</span></div>
    ${act.length && libre >= 1000 ? `<div class="caja"><span>Tienes <b>${pesos(libre)}</b> de ahorro sin asignar a ninguna meta.</span><button class="p" data-a="repartirMetas">⚡ Repartir entre mis metas</button></div>` : ''}
    ${sobre > 1000 ? `<p class="m">⚠️ Tus metas tienen ${pesos(sobre)} más de lo que hay en tu ahorro (sacaste plata del ahorro). Revisa los abonos.</p>` : ''}
    ${act.map(filaMeta).join('') || '<p class="m">Ponte metas cortas (un celular, un regalo, el SOAT) y largas (un viaje, la cuota inicial). Te digo cuánto apartar cada quincena para llegar a tiempo.</p>'}
    <details id="dMeta" ${e ? 'open' : ''}><summary><b>${e ? '✏️ Editar meta' : '＋ Nueva meta'}</b></summary><div class="g" style="margin-top:12px">
      <label class="m">¿Para qué?<input id="mt_n" placeholder="Celular nuevo" maxlength="40" value="${html(e?.n || '')}"></label>
      <label class="m">¿Cuánto cuesta?${dinero('mt_v', e?.total || 0, '1.200.000')}</label>
      <span class="m">¿Para cuándo la quieres?</span><div class="chips">${PLAZOS.map(([d, t]) => `<button data-a="mplazo" data-v="${d}">${t}</button>`).join('')}</div>
      <input type="date" id="mt_f" value="${e?.f || ''}" aria-label="Fecha de la meta">
      <label class="m">¿Ya tienes algo guardado para esto por fuera? (opcional)${dinero('mt_ya', e?.ya || 0)}</label>
      <button class="p" data-a="guardarMeta">${e ? '💾 Guardar cambios' : '🎯 Crear meta'}</button>${e ? '<button data-a="editMeta" data-v="">Cancelar</button>' : ''}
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
  return `<div class="h"><span class="m">💳 Debes en total (estimado)</span><div class="num">${pesos(suma(l, saldo))}</div><span class="m">Cuotas al mes: ${pesos(suma(l.filter(activa), c => c.m))}</span></div>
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
  <div class="frente f" data-a="editarPago" data-v="${html(x.id)}">${ico(ecat(x.c), '')}<span style="flex:1;min-width:0"><b>${html(x.n)}</b><br><span class="m">${CATS[x.c][0]} · ${x.f.split('-').reverse().join('/')}${x.mp ? ` · ${METODOS[x.mp][1]}` : ''}</span></span><b class="monto">${pesos(x.m)}</b></div></div>`;
const barras = (l, alto, claro) => { const max = Math.max(1, ...l.map(x => x[1])); return `<div class="col">${l.map(([t, v]) => `<span>${v ? Math.round(v / 1000) + 'k' : ''}<i style="height:${Math.max(4, v / max * alto)}px;background:${v === max ? '#F7A03C' : claro ? '#B79BE8' : '#6B46B5'}"></i>${t}</span>`).join('')}</div>`; };
function vDatos() {
  const h = enFechaV(hoyF()), k = actual(), a = h.getFullYear(), ant = mover(k, -1), p = quincena(k).plan;
  const seis = [5, 4, 3, 2, 1, 0].map(i => { const d = new Date(a, h.getMonth() - i, 1), m = fecha(d).slice(0, 7); return [MESES[d.getMonth()], suma(Object.entries(S.q).filter(([j, x]) => j.startsWith(m) && separado(x).ahorro), ([, x]) => x.plan.ahorro)]; });
  const partes = [['Día a día', p.dia, '#6B46B5'], ['Recibos', p.rec, '#E07B1A'], ['Créditos', p.cred, '#C73E3A'], ['Metas', p.meta || 0, '#D9A21B'], ['Ahorro', p.ahorro, '#2F8F55'], ['Imprevistos', p.imprev, '#B0357A']], tot = Math.max(1, suma(partes, x => x[1]));
  const cats = DIA.map(c => [c, gasto(k, [c]), gasto(ant, [c])]).filter(x => x[1] || x[2]), mc = Math.max(1, ...cats.map(x => x[1]));
  const sem = [1, 2, 3, 4, 5, 6, 0].map(n => [['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][n], suma(S.pagos.filter(x => !x.ini && DIA.includes(x.c) && x.f.startsWith(a + '-') && new Date(x.f + 'T12:00').getDay() === n), x => x.m)]);
  const rep = {};
  S.pagos.filter(x => !x.cu && !x.ini).forEach(x => { const r = rep[simple(x.n)] ??= { n: x.n, t: 0, ms: new Set() }; r.t += x.m; r.ms.add(x.f.slice(0, 7)); });
  const rec = Object.values(rep).filter(r => r.ms.size > 1).map(r => [r.n, r.t / r.ms.size]).sort((x, y) => y[1] - x[1]).slice(0, 8);
  const pagos = [...S.pagos].reverse().sort((x, y) => y.f.localeCompare(x.f)).slice(0, 40);
  return `<div class="h"><span class="m">🐷 Llevas ahorrado</span><div class="num">${pesos(ahorrado())}</div><div style="margin-top:14px">${barras(seis, 84, true)}</div></div>
  ${typeof vBuscador === 'function' ? vBuscador() : ''}
  ${typeof vResumenMes === 'function' ? vResumenMes() : ''}
  <div class="k"><h2>🧭 A dónde va tu quincena</h2><div class="stack">${partes.map(x => `<i style="width:${x[1] / tot * 100}%;background:${x[2]}"></i>`).join('')}</div>
    ${partes.map(x => `<div class="f" style="padding-top:8px"><span><i class="pt" style="background:${x[2]}"></i>${emo(x[0])} ${x[0]}</span><span>${pesos(x[1])} <span class="m">${Math.round(x[1] / tot * 100)}%</span></span></div>`).join('')}</div>
  <div class="k"><h2>📊 En qué gastas esta quincena</h2>${cats.map(([c, g, v]) => `<div class="f"><span>${ecat(c)} ${CATS[c][0]}</span><b>${pesos(g)}</b></div><div class="bar"><i style="width:${g / mc * 100}%;background:${CATS[c][1]}"></i></div><p class="m">La pasada completa: ${pesos(v)}</p>`).join('') || '<p class="m">Registra un pago para empezar.</p>'}</div>
  <div class="k"><h2>🔥 Tus días más caros</h2>${barras(sem, 70)}</div>
  <div class="k"><h2>🔁 Lo que se repite</h2>${rec.map(r => `<div class="f it"><span>${html(r[0])}</span><b>${pesos(r[1])} al mes</b></div>`).join('') || '<p class="m">Aquí saldrán los pagos que hagas en dos meses distintos.</p>'}</div>
  <div class="k"><h2>🏅 Tu control en ${a}</h2><div class="anio">${MESES.map((m, i) => `<div>${m}<div>${[1, 2].map(q => { const v = control(`${a}-${dd(i + 1)}-${q}`); return `<b class="${v === null ? '' : v >= 80 ? 'bien' : v >= 50 ? 'ojo' : 'mal'}">${v === null ? '–' : v}</b>`; }).join('')}</div></div>`).join('')}</div></div>
  ${vMetodos(k)}
  ${S.trans.length ? `<div class="k"><h2>↔️ Entre tus cuentas</h2><p class="m">No cuentan como gasto.</p>${[...S.trans].reverse().slice(0, 15).map(x => `<div class="f it">${ico('↔️')}<span style="flex:1">${html(x.n)}<br><span class="m">${x.f.split('-').reverse().join('/')}</span></span><b>${pesos(x.m)}</b><button class="chico" data-a="quitaTrans" data-v="${html(x.id)}" aria-label="Borrar">🗑️</button></div>`).join('')}</div>` : ''}
  <div class="k"><h2>🧾 Últimos pagos</h2><p class="m">Toca un gasto para editarlo, o deslízalo a la izquierda ←</p>${pagos.map(filaPago).join('') || '<p class="m">Todavía no hay pagos.</p>'}</div>
  <div class="k g"><h2>🔒 Respaldo</h2><p class="m">Guárdalo en Notas cada quincena. Tiene tus montos, no lo compartas.</p><button data-a="copiar">Copiar mis datos</button><textarea id="datos" rows="2" placeholder="Pega aquí un respaldo" aria-label="Respaldo"></textarea><button data-a="restaurar">Restaurar</button></div>`;
}

function vMetodos(k) {
  const l = S.pagos.filter(p => p.mp && quin(p.f) === k), tot = suma(l, p => p.m);
  if (!tot) return '';
  return `<div class="k"><h2>💳 Cómo pagaste esta quincena</h2>${Object.entries(METODOS).map(([v, [t, e]]) => [t, e, suma(l.filter(p => p.mp === v), p => p.m)]).filter(x => x[2]).map(([t, e, v]) => `<div class="f"><span>${e} ${t}</span><b>${pesos(v)}</b></div><div class="bar"><i style="width:${v / tot * 100}%"></i></div>`).join('')}</div>`;
}

// ===== Automatizaciones: atajos del iPhone =====
function vAuto() {
  const url = location.origin + location.pathname, cuando = k => { const f = leerPref(k, ''); if (!f) return null; const n = Math.round((enFechaV(hoyF()) - enFechaV(f)) / 864e5); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`; };
  const tarjeta = (e, t, desc, clave, pasos, copiar) => {
    const u = clave && cuando(clave);
    return `<div class="k g"><div class="f">${ico(e, u ? 'ok' : '')}<span style="flex:1"><b>${t}</b><br><span class="m">${!clave ? '⏰ Se arma una sola vez' : u ? `✅ Funcionando · último uso ${u}` : '⚪ Sin activar'}</span></span></div>
      <p class="m">${desc}</p>${copiar ? `<button data-a="copiarTxt" data-v="${html(copiar)}">📋 Copiar enlace para el atajo</button>` : ''}
      <details id="d_${clave}"><summary><b>Cómo armarlo</b></summary><ol class="pasos">${pasos.map(p => `<li>${p}</li>`).join('')}</ol></details></div>`;
  };
  return `<div class="h"><div class="f"><button class="redondo" data-a="ver" data-v="ajustes" aria-label="Volver">‹</button><b style="font-size:22px;flex:1">⚡ Automatizaciones</b></div><p class="m" style="margin-top:8px">Atajos del iPhone para que anotar te tome segundos. Se arman una sola vez en la app <b>Atajos</b>.</p></div>
  ${tarjeta('✍️', 'Anotar un gasto (y con Siri)', 'Abres el atajo, escribes o dices "almuerzo 15 mil" y queda anotado. Si lo llamas "Gasto", puedes decir: Oye Siri, Gasto.', 'auto-pago',
    ['Abre la app <b>Atajos</b> y toca <b>＋</b> para crear uno nuevo. Ponle de nombre <b>Gasto</b>.', 'Agrega la acción <b>Solicitar entrada</b>. En la pregunta escribe: ¿Qué pagaste?', 'Agrega <b>Codificar URL</b> y deja que use la <i>Entrada solicitada</i>.', 'Agrega <b>Texto</b>: pega el enlace copiado y, al final, pon la variable <i>Texto codificado</i>.', 'Agrega <b>Abrir URL</b> (usa el Texto anterior). ¡Listo!'], url + '#pago=')}
  ${tarjeta('💵', 'Sueldo automático', 'Cuando tu banco te avisa que llegó la nómina, Rinde registra el sueldo solo.', 'auto-sueldo',
    ['En <b>Atajos</b> ve a <b>Automatización</b> → <b>＋</b> → <b>Notificación</b> (iOS 27).', 'Elige la app de tu banco y que el mensaje contenga <b>nómina</b>. Marca <b>Ejecutar inmediatamente</b>.', 'Agrega <b>Codificar URL</b> con el texto de la notificación.', 'Agrega <b>Texto</b>: pega el enlace copiado y al final la variable <i>Texto codificado</i>.', 'Agrega <b>Abrir URL</b>.'], url + '#sueldo=')}
  ${tarjeta('💳', 'Compras con tarjeta', 'Cuando el banco te avisa una compra con tu tarjeta, Rinde la anota sola.', 'auto-tarjeta',
    ['Igual que el del sueldo, pero el mensaje debe contener <b>compraste</b> (o la palabra que use tu banco).', 'En el paso del <b>Texto</b> usa el enlace de este cuadro.', 'Si ya lo armaste con #pago= también funciona; solo que aquí saldría como Gasto.'], url + '#tarjeta=')}
  ${tarjeta('⏰', 'Recordatorio diario', 'Todas las noches te pregunta qué gastaste hoy. Respondes ahí mismo y queda anotado en Rinde.', null,
    ['En <b>Atajos</b> ve a <b>Automatización</b> → <b>＋</b> → <b>Hora del día</b>. Elige la hora (por ejemplo 9:00 p.m.) y <b>Diariamente</b>. Marca <b>Ejecutar inmediatamente</b>.', 'Agrega <b>Solicitar entrada</b> con la pregunta: 📝 ¿Qué gastaste hoy? (ej: almuerzo 15 mil)', 'Agrega <b>Codificar URL</b> con la entrada.', 'Agrega <b>Texto</b>: pega el enlace copiado y al final la variable <i>Texto codificado</i>.', 'Agrega <b>Abrir URL</b>. Si un día no gastaste nada, solo cancela la pregunta.'], url + '#pago=')}
  ${tarjeta('🔒', 'Respaldo en iCloud', 'Guarda una copia de tus datos en iCloud Drive, por si Safari borra la página.', 'respaldo',
    ['En Rinde toca <b>Copiar mis datos</b> (Ajustes).', 'En <b>Atajos</b> crea uno con: <b>Obtener portapapeles</b> → <b>Formatear fecha</b> → <b>Definir nombre</b> (Rinde + fecha).', 'Agrega <b>Guardar archivo</b> en iCloud Drive / Rinde.'], '')}
  ${navigator.standalone ? '' : `<div class="k g">${ico('📲')}<b>Pon Rinde en tu pantalla de inicio</b><p class="m">En Safari toca <b>Compartir</b> → <b>Agregar a inicio</b>. Se abre como una app, con su ícono, y Safari no borra tus datos.</p><p class="m">⚠️ La app de inicio guarda sus datos aparte: antes toca <b>Copiar mis datos</b> en Ajustes y, al abrirla, pégalos en "Restaurar".</p></div>`}`;
}

function vConsejos() {
  const n = control(actual()), v = n ?? 0;
  const msj = n === null ? '👋 Registra tu sueldo y empiezo a medir tu control.' : n >= 90 ? '🏆 Excelente. Tú mandas sobre tu plata.' : n >= 70 ? '💪 Vas bien. Con un ajuste pequeño quedas arriba.' : n >= 50 ? '👀 Ojo: todavía estás a tiempo de corregir.' : '🛑 Momento de frenar. Empieza por el primer consejo.';
  return `<div class="h" style="text-align:center"><div class="aro" style="background:conic-gradient(#F7A03C ${v}%,#65459F 0)"><div class="carita"><span>${typeof carita === 'function' ? carita(n) : ''}</span><small>${n === null ? '–' : n + '%'}</small></div></div><p style="margin-top:14px;font-size:18px"><b>${msj}</b></p><span class="m">Mira tu ritmo de gasto, tu ahorro y tus créditos</span></div>
  ${consejos().map(c => `<div class="k ${c[0]}"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>`).join('')}
  <div class="k"><h2>🧠 El dato de hoy</h2>${DATOS[enFechaV(hoyF()).getDate() % DATOS.length]}</div>
  <p class="k m">Son guías generales calculadas con lo que registras, no asesoría financiera profesional.</p>`;
}

const VISTAS = { hoy: ['🏠<br>Hoy', vHoy], creditos: ['💳<br>Créditos', vCreditos], datos: ['📊<br>Datos', vDatos], consejos: ['💡<br>Consejos', vConsejos] };
function pintar() {
  $('app').innerHTML = W ? vGuia() : VISTAS[vista][1]();
  $('nav').innerHTML = W ? '' : Object.entries(VISTAS).map(([k, v]) => `<button data-a="ver" data-v="${k}" aria-pressed="${k === vista}">${v[0]}</button>`).join('');
  $('nav').hidden = !!W;
}

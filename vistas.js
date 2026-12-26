let vista = 'hoy', W = null;

// Guarda también lo separado, lo movido y el cierre de cada quincena
const limpiarBase = limpiar, recalcularBase = recalcular;
limpiar = d => {
  const r = limpiarBase(d), n = v => Math.max(0, Number(v) || 0);
  if (r) for (const k in r.q) {
    const a = d.q[k], x = r.q[k];
    if (a.sep) x.sep = { ...a.sep };
    if (a.mov) x.mov = { comida: n(a.mov.comida), pasajes: n(a.mov.pasajes) };
    if (a.mas) x.mas = { ahorro: n(a.mas.ahorro), gustos: n(a.mas.gustos) };
    if (a.fin) x.fin = true;
  }
  return r;
};
recalcular = () => {
  recalcularBase();
  const x = S.q[actual()]; if (!x) return;
  delete x.mov;
  if (x.mas) { x.plan.ahorro += x.mas.ahorro; x.plan.dia += x.mas.gustos; }
};
try { S = limpiar(JSON.parse(localStorage.getItem(CLAVE))) || S; } catch {}

const EMOJIS = [
  [/arriendo|alquiler/, '🏠'], [/servicio|\bluz\b/, '💡'], [/comida|mercado/, '🍽️'], [/pasaje/, '🚌'], [/gusto|ocio/, '🎉'],
  [/ropa/, '👕'], [/ahorro/, '🐷'], [/imprevisto/, '🚨'], [/telefono|celular|iphone/, '📱'], [/viaje|vacaciones/, '✈️'],
  [/\bmoto\b/, '🏍️'], [/carro/, '🚗'], [/casa|apartamento/, '🏡'], [/estudio|universidad/, '📚'], [/computador|\bpc\b/, '💻'],
  [/recibo/, '🧾'], [/tarjeta|credito|prestamo/, '💳'], [/anterior/, '⏪'], [/dia a dia/, '🛍️'], [/otros/, '📦']
];
const emo = (n, otro = '💸') => (EMOJIS.find(e => e[0].test(simple(n))) || [0, otro])[1];
const TONO = { mal: '🔴', ojo: '⚠️', bien: '✅', info: '💡' };

const PASOS = [
  ['mes', '💵 ¿Cuánto ganas al mes?', 'Lo que te llega de verdad, ya con descuentos. Yo lo divido en dos quincenas.', 'm'],
  ['arriendo', '🏠 ¿Cuánto pagas de arriendo?', 'Si no pagas, déjalo vacío.', 'md'],
  ['servicios', '💡 ¿Cuánto pagas de servicios al mes?', 'Luz, agua, gas, internet y celular.', 'md'],
  ['comida', '🍽️ ¿Cuánto gastas en comida al mes?', 'Mercado, almuerzos y domicilios. Un aproximado sirve.', 'm'],
  ['pasajes', '🚌 ¿Cuánto gastas en pasajes al mes?', 'Bus, taxi, aplicaciones o gasolina.', 'm'],
  ['otros', '📦 ¿Otros pagos fijos al mes?', 'Estudio, salud o ayuda a la familia. Los créditos van después, en su pestaña.', 'md'],
  ['modo', '🐷 ¿Qué tan fuerte quieres ahorrar?', 'Con esto calculo los porcentajes por ti.', 'modo'],
  ['meta', '🎯 ¿Para qué quieres ahorrar?', 'Puedes dejarlo vacío y ponerlo después.', 'meta']
];
const NOMBRES = { arriendo: 'Arriendo', servicios: 'Servicios', otros: 'Otros fijos' };
const ICONO_MODO = { suave: '🌱', normal: '⚖️', fuerte: '💪' };
const dinero = (id, v, ph = '0') => `<input id="${id}" class="din" inputmode="numeric" placeholder="${ph}" value="${v ? miles(v) : ''}">`;

function vGuia() {
  const [c, t, s, tipo] = PASOS[W.i], d = W.d;
  let campo;
  if (tipo === 'm') campo = `<label class="m" for="gm">Valor al mes</label>${dinero('gm', d[c])}`;
  if (tipo === 'md') campo = `<label class="m" for="gm">Valor al mes</label>${dinero('gm', d[c].m)}<label class="m" for="gd">📅 ¿Qué día se paga? (1 a 31)</label><input id="gd" inputmode="numeric" placeholder="5" value="${d[c].d || ''}">`;
  if (tipo === 'modo') campo = Object.entries(MODOS).map(([k, m]) => `<button class="op" data-a="modo" data-v="${k}" aria-pressed="${d.modo === k}"><b>${ICONO_MODO[k]} ${m[0]}</b><br>${m[1]}<br><span class="m">De lo que sobra: ${m[2]}% ahorro, ${m[3]}% imprevistos, ${100 - m[2] - m[3]}% gustos</span></button>`).join('');
  if (tipo === 'meta') campo = `<label class="m" for="gn">Tu meta</label><input id="gn" placeholder="Viaje" value="${html(d.meta.n)}"><label class="m" for="gm">¿Cuánto necesitas?</label>${dinero('gm', d.meta.total)}`;
  return `<div class="h"><span class="m">Paso ${W.i + 1} de ${PASOS.length}</span><div class="bar"><i style="width:${(W.i + 1) / PASOS.length * 100}%;background:#F7A03C"></i></div></div>
  <div class="k g"><h1>${t}</h1><p class="m">${s}</p>${campo}<button class="p" data-a="sigue">${W.i === PASOS.length - 1 ? '¡Empezar! 🚀' : 'Siguiente'}</button>
  ${W.i || S.mes ? `<button data-a="atras">${W.i ? 'Atrás' : 'Cancelar'}</button>` : ''}</div>`;
}

// Las cinco partes que se pueden gastar o mover
const PARTE = {
  comida: ['Comida', ['comida']], pasajes: ['Pasajes', ['pasajes']], gustos: ['Gustos', ['ocio', 'ropa', 'otros']],
  ahorro: ['Ahorro'], imprev: ['Imprevistos']
};
function dividir(x) {
  const p = x.plan, basico = (S.comida + S.pasajes) / 2, parte = basico ? Math.min(1, p.dia / basico) : 0;
  const comida = x.mov ? x.mov.comida : S.comida / 2 * parte, pasajes = x.mov ? x.mov.pasajes : S.pasajes / 2 * parte;
  return { comida, pasajes, gustos: p.dia - comida - pasajes, ahorro: p.ahorro, imprev: p.imprev };
}
function queda(k, id) {
  const v = dividir(quincena(k))[id];
  return PARTE[id][1] ? v - gasto(k, PARTE[id][1]) : v;
}

function listaSeparar(x) {
  const d = dividir(x);
  return [
    ...S.cuentas.filter(activa).map(c => [c.id, c.n, c.m / 2, `📅 Se paga el ${c.d}. Es la mitad de ${pesos(c.m)}`]),
    ['comida', 'Comida', d.comida, '🛒 Mercado, almuerzos y domicilios'],
    ['pasajes', 'Pasajes', d.pasajes, '🚕 Para moverte toda la quincena'],
    ['gustos', 'Gustos', d.gustos, '🍿 Salidas, ropa y antojos'],
    ['ahorro', 'Ahorro', d.ahorro, `🏦 Pásalo a otra cuenta o bolsillo${S.meta.n ? `. Es para: ${S.meta.n} ${emo(S.meta.n, '🎯')}` : ''}`],
    ['imprev', 'Imprevistos', d.imprev, '🩹 Guárdalo aparte, solo para urgencias']
  ].filter(f => Math.round(f[2]));
}
const separado = x => x.sep || (x.ok ? { ahorro: true, imprev: true } : {});
function vSeparar() {
  const x = quincena(actual()), hay = !!S.q[actual()], l = listaSeparar(x), sep = separado(x);
  const falta = suma(l.filter(f => !sep[f[0]]), f => f[2]);
  const filas = l.map(([id, n, m, nota]) => `<label class="f it">${hay ? `<input type="checkbox" data-sep="${html(id)}" ${sep[id] ? 'checked' : ''}>` : ''}
    <span style="flex:1"><b>${emo(n)} ${html(n)}</b><br><span class="m">${html(nota)}</span></span><b style="font-size:19px">${pesos(m)}</b></label>`).join('');
  if (hay && !Math.round(falta)) return `<details class="k bien"><summary><b>🎉 Ya separaste todo. ¡Bien hecho!</b></summary>${filas}</details>`;
  return `<div class="k"><h2>✂️ ${hay ? 'Separa así tu plata' : 'Cuando te paguen, separa así'}</h2>
    <p class="m">${hay ? `Marca cada una cuando la separes. Te falta separar <b>${pesos(falta)}</b>.` : `De ${pesos(S.mes / 2)} que te llegan en la quincena:`}</p>${filas}</div>`;
}
document.addEventListener('change', e => {
  const id = e.target.dataset.sep; if (!id) return;
  const x = S.q[actual()];
  x.sep = { ...separado(x), [id]: e.target.checked };
  x.ok = ['ahorro', 'imprev'].every(a => !x.plan[a] || x.sep[a]);
  listo();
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
function vMover() {
  const k = actual(), op = el => Object.keys(PARTE).map(id => `<option value="${id}" ${id === el ? 'selected' : ''}>${emo(PARTE[id][0])} ${PARTE[id][0]}: ${pesos(queda(k, id))}</option>`).join('');
  return `<details class="k"><summary><b>🎚️ Mover plata de una parte a otra</b></summary><div class="g" style="margin-top:12px">
    <p class="m">Solo cambia esta quincena.</p>
    <label class="m">Sacar de<br><select id="mde" style="width:100%">${op('gustos')}</select></label>
    <label class="m">Pasar a<br><select id="ma" style="width:100%">${op('ahorro')}</select></label>
    <label class="m" for="mm">¿Cuánto?</label>${dinero('mm', 0, '50.000')}<button class="p" data-a="pasar">Mover</button></div></details>`;
}

function filasDia(t) {
  const k = actual();
  if (t.hay && !S.q[k]) return [];
  const d = dividir(quincena(k)), fila = (id, nota, color) => [PARTE[id][0], `De ${pesos(d[id])} ${nota}`, t.hay ? queda(k, id) : d[id], color, d[id]];
  return [fila('comida', 'para la quincena', '#6B46B5'), fila('pasajes', 'para la quincena', '#3FA7C4'), fila('gustos', 'para ocio, ropa y otros', '#D9A21B')];
}
function filasTengo(t) {
  const ok = S.q[actual()]?.ok, nombres = l => l.map(c => c.n).join(', ');
  return [
    ...filasDia(t),
    ['Quincenas anteriores', 'Lo que sobró o faltó de comida, pasajes y gustos', t.antes, '#2B6CB0'],
    ['Recibos', nombres(S.cuentas.filter(c => c.t === 'r')), t.rec, '#E07B1A'],
    ['Créditos', nombres(creditos().filter(activa)), t.cred, '#C73E3A'],
    ['Ahorro', !t.hay || ok ? (S.meta.n || 'Para tus metas') : 'Falta apartar lo de esta quincena', t.ahorro, '#2F8F55'],
    ['Imprevistos', 'Para urgencias', t.imprev, '#B0357A']
  ].filter(f => Math.round(f[2]) || f[4]);
}
function vTengo(t, filas) {
  const hoy = new Date(), base = Math.max(1, suma(filas, f => Math.max(0, f[2])));
  return `<div class="h"><span class="m">${t.hay ? `📍 Hoy ${hoy.getDate()} de ${MESES[hoy.getMonth()]} tienes` : '⏳ Cuando te paguen tendrás'}</span>
    <div class="num">${pesos(t.total)}</div>
    <p class="m">${t.hay ? 'Según el sueldo y los pagos que has registrado' : 'La mitad de lo que ganas al mes'}</p>
    <div class="stack">${filas.map(f => `<i style="width:${Math.max(0, f[2]) / base * 100}%;background:${f[3]}"></i>`).join('')}</div></div>`;
}
function vSaldos(filas) {
  return `<div class="k"><h2>👛 Lo que te queda de cada cosa</h2>${filas.map(f => `<div class="it"><div class="f"><span><b>${emo(f[0])} ${f[0]}</b><br><span class="m">${html(f[1])}</span></span>
    <b ${f[2] < 0 ? 'style="color:#A3261F"' : ''}>${pesos(f[2])}</b></div>
    ${f[4] ? `<div class="bar"><i style="width:${Math.min(100, Math.max(0, f[2] / f[4] * 100))}%;background:${f[3]}"></i></div>` : ''}</div>`).join('')}</div>`;
}

function vHoy() {
  const r = resumen(), hay = !!S.q[r.k], c = consejos()[0], prox = !!S.q[mover(r.k, 1)], t = tengo(), filas = filasTengo(t);
  const viene = S.cuentas.filter(activa).map(x => ({ x, v: vence(x) })).filter(o => o.v.dias <= 20).sort((a, b) => a.v.dias - b.v.dias);
  const ah = Math.max(0, ahorrado()), meta = S.meta, porMes = planear(S.mes / 2).ahorro * 2;
  const sueldo = hay && prox ? '' : `<div class="k g"><b>💵 ${hay ? '¿Llegó tu próximo sueldo?' : '¿Ya te pagaron esta quincena?'}</b><label class="m" for="sueldo">¿Cuánto llegó?</label>${dinero('sueldo', S.mes / 2)}
    ${hay ? '' : `<label class="m" for="previo">¿Cuánto llevas gastado ya de esa plata? (sin arriendo, recibos ni créditos)</label>${dinero('previo', 0)}`}
    <button class="${hay ? '' : 'p'}" data-a="sueldo" data-v="${hay ? mover(r.k, 1) : r.k}">Registrar sueldo</button></div>`;
  return `${vTengo(t, filas)}
  ${vCierre()}
  ${vSeparar()}
  ${hay ? '' : sueldo}
  ${c ? `<div class="k ${c[0]}"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>` : ''}
  <div class="k g"><label for="pago"><b>🛍️ ¿Qué quieres comprar o qué pagaste?</b></label><input id="pago" placeholder="tenis 180 mil">
    <div class="d"><button class="p" data-a="puedo">🤔 ¿Puedo?</button><button data-a="pago">✅ Ya lo pagué</button></div><div id="resp" aria-live="polite"></div></div>
  ${t.hay ? vSaldos(filas) : ''}
  ${hay ? vMover() : ''}
  <div class="k"><h2>📅 Lo que viene</h2>${viene.map(({ x, v }) => `<div class="f it"><span><b>${emo(x.n, x.t === 'c' ? '💳' : '🧾')} ${html(x.n)}</b><br><span class="m">${cuando(v.dias)} · ${pesos(x.m)}</span></span><button data-a="cuenta" data-v="${html(x.id)}">Ya pagué</button></div>`).join('') || '<p class="m">No hay pagos en los próximos 20 días. 😌</p>'}</div>
  <div class="k"><div class="f"><h2>${meta.total ? `${emo(meta.n, '🎯')} ${html(meta.n || 'Tu meta')}` : '🐷 Tu ahorro'}</h2><b>${pesos(ah)}</b></div>${meta.total ? `<div class="bar"><i style="width:${Math.min(100, ah / meta.total * 100)}%;background:#2F8F55"></i></div>
    <span class="m">${ah >= meta.total ? '¡Lo lograste! 🏆' : `Faltan ${pesos(meta.total - ah)}${porMes ? `, unos ${Math.ceil((meta.total - ah) / porMes)} meses a este ritmo` : ''}`}</span>` : '<span class="m">Pon una meta en Ajustes para ver cuánto te falta.</span>'}</div>
  ${hay ? sueldo : ''}`;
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
    <label class="m">Si abonas extra al mes: <b>$0</b><input type="range" min="0" max="${Math.max(50000, Math.ceil(c.m / 10000) * 10000)}" step="10000" value="0" data-sim="${html(c.id)}"></label><p>${textoSim(c, 0)}</p>` : ''}
    <button data-a="quitaCredito" data-v="${html(c.id)}">Quitar</button></div>`;
  }).join('')}
  <div class="k g"><h2>➕ Agregar un crédito</h2><label class="m" for="cn">Nombre</label><input id="cn" placeholder="Tarjeta">
    <label class="m" for="cm">Valor de la cuota</label>${dinero('cm', 0)}
    <div class="d"><label class="m">Cuotas en total<input id="ct" inputmode="numeric" placeholder="12"></label><label class="m">Cuotas que faltan<input id="cf" inputmode="numeric" placeholder="7"></label></div>
    <div class="d"><label class="m">Día de pago<input id="cd" inputmode="numeric" placeholder="15"></label><label class="m">Tasa E.A. % (opcional)<input id="ci" inputmode="decimal" placeholder="25,5"></label></div>
    <button class="p" data-a="credito">Guardar crédito</button><p class="m">La tasa efectiva anual (E.A.) aparece en tu extracto. Los saldos son estimados; el exacto lo tiene tu banco.</p></div>`;
}

const barras = (l, alto, claro) => { const max = Math.max(1, ...l.map(x => x[1])); return `<div class="col">${l.map(([t, v]) => `<span>${v ? Math.round(v / 1000) + 'k' : ''}<i style="height:${Math.max(4, v / max * alto)}px;background:${v === max ? '#F7A03C' : claro ? '#B79BE8' : '#6B46B5'}"></i>${t}</span>`).join('')}</div>`; };
function vDatos() {
  const h = new Date(), k = actual(), a = h.getFullYear(), ant = mover(k, -1), p = quincena(k).plan;
  const seis = [5, 4, 3, 2, 1, 0].map(i => { const d = new Date(a, h.getMonth() - i, 1), m = fecha(d).slice(0, 7); return [MESES[d.getMonth()], suma(Object.entries(S.q).filter(([j, x]) => j.startsWith(m) && x.ok), ([, x]) => x.plan.ahorro)]; });
  const partes = [['Día a día', p.dia, '#6B46B5'], ['Recibos', p.rec, '#E07B1A'], ['Créditos', p.cred, '#C73E3A'], ['Ahorro', p.ahorro, '#2F8F55'], ['Imprevistos', p.imprev, '#B0357A']], tot = Math.max(1, suma(partes, x => x[1]));
  const cats = DIA.map(c => [c, gasto(k, [c]), gasto(ant, [c])]).filter(x => x[1] || x[2]), mc = Math.max(1, ...cats.map(x => x[1]));
  const sem = [1, 2, 3, 4, 5, 6, 0].map(n => [['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][n], suma(S.pagos.filter(x => !x.ini && DIA.includes(x.c) && x.f.startsWith(a + '-') && new Date(x.f + 'T12:00').getDay() === n), x => x.m)]);
  const rep = {};
  S.pagos.filter(x => !x.cu && !x.ini).forEach(x => { const r = rep[simple(x.n)] ??= { n: x.n, t: 0, ms: new Set() }; r.t += x.m; r.ms.add(x.f.slice(0, 7)); });
  const rec = Object.values(rep).filter(r => r.ms.size > 1).map(r => [r.n, r.t / r.ms.size]).sort((x, y) => y[1] - x[1]).slice(0, 8);
  const pagos = [...S.pagos].reverse().sort((x, y) => y.f.localeCompare(x.f)).slice(0, 40);
  return `<div class="h"><span class="m">🐷 Llevas ahorrado</span><div class="num">${pesos(ahorrado())}</div><div style="margin-top:14px">${barras(seis, 84, true)}</div></div>
  <div class="k"><h2>🧭 A dónde va tu quincena</h2><div class="stack">${partes.map(x => `<i style="width:${x[1] / tot * 100}%;background:${x[2]}"></i>`).join('')}</div>
    ${partes.map(x => `<div class="f" style="padding-top:8px"><span><i class="pt" style="background:${x[2]}"></i>${emo(x[0])} ${x[0]}</span><span>${pesos(x[1])} <span class="m">${Math.round(x[1] / tot * 100)}%</span></span></div>`).join('')}</div>
  <div class="k"><h2>📊 En qué gastas esta quincena</h2>${cats.map(([c, g, v]) => `<div class="f"><span>${emo(CATS[c][0])} ${CATS[c][0]}</span><b>${pesos(g)}</b></div><div class="bar"><i style="width:${g / mc * 100}%;background:${CATS[c][1]}"></i></div><p class="m">La pasada completa: ${pesos(v)}</p>`).join('') || '<p class="m">Registra un pago para empezar.</p>'}</div>
  <div class="k"><h2>🔥 Tus días más caros</h2>${barras(sem, 70)}</div>
  <div class="k"><h2>🔁 Lo que se repite</h2>${rec.map(r => `<div class="f it"><span>${html(r[0])}</span><b>${pesos(r[1])} al mes</b></div>`).join('') || '<p class="m">Aquí saldrán los pagos que hagas en dos meses distintos.</p>'}</div>
  <div class="k"><h2>🏅 Tu control en ${a}</h2><div class="anio">${MESES.map((m, i) => `<div>${m}<div>${[1, 2].map(q => { const v = control(`${a}-${dd(i + 1)}-${q}`); return `<b class="${v === null ? '' : v >= 80 ? 'bien' : v >= 50 ? 'ojo' : 'mal'}">${v === null ? '–' : v}</b>`; }).join('')}</div></div>`).join('')}</div></div>
  <div class="k"><h2>🧾 Últimos pagos</h2>${pagos.map(x => `<div class="it"><div class="f"><span>${emo(CATS[x.c][0])} ${html(x.n)}<br><span class="m">${x.f.split('-').reverse().join('/')}</span></span><b>${pesos(x.m)}</b></div>
    <div class="f" style="margin-top:6px">${x.cu ? `<span class="m">${CATS[x.c][0]}</span>` : `<select data-pago="${html(x.id)}" aria-label="Categoría">${Object.keys(CATS).map(c => `<option value="${c}" ${c === x.c ? 'selected' : ''}>${emo(CATS[c][0])} ${CATS[c][0]}</option>`).join('')}</select>`}<button data-a="quitaPago" data-v="${html(x.id)}">Borrar</button></div></div>`).join('') || '<p class="m">Todavía no hay pagos.</p>'}</div>
  <div class="k g"><h2>🔒 Respaldo</h2><p class="m">Guárdalo en Notas cada quincena. Tiene tus montos, no lo compartas.</p><button data-a="copiar">Copiar mis datos</button><textarea id="datos" rows="2" placeholder="Pega aquí un respaldo" aria-label="Respaldo"></textarea><button data-a="restaurar">Restaurar</button></div>`;
}

function vConsejos() {
  const n = control(actual()), v = n ?? 0;
  const msj = n === null ? '👋 Registra tu sueldo y empiezo a medir tu control.' : n >= 90 ? '🏆 Excelente. Tú mandas sobre tu plata.' : n >= 70 ? '💪 Vas bien. Con un ajuste pequeño quedas arriba.' : n >= 50 ? '👀 Ojo: todavía estás a tiempo de corregir.' : '🛑 Momento de frenar. Empieza por el primer consejo.';
  return `<div class="h" style="text-align:center"><div class="aro" style="background:conic-gradient(#F7A03C ${v}%,#65459F 0)"><div>${n === null ? '–' : n + '%'}</div></div><p style="margin-top:14px;font-size:18px"><b>${msj}</b></p><span class="m">Mira tu ritmo de gasto, tu ahorro y tus créditos</span></div>
  ${consejos().map(c => `<div class="k ${c[0]}"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>`).join('')}
  <div class="k"><h2>🧠 El dato de hoy</h2>${DATOS[new Date().getDate() % DATOS.length]}</div>
  <p class="k m">Son guías generales calculadas con lo que registras, no asesoría financiera profesional.</p>`;
}

const VISTAS = { hoy: ['🏠<br>Hoy', vHoy], creditos: ['💳<br>Créditos', vCreditos], datos: ['📊<br>Datos', vDatos], consejos: ['💡<br>Consejos', vConsejos] };
function pintar() {
  $('app').innerHTML = W ? vGuia() : VISTAS[vista][1]();
  $('nav').innerHTML = W ? '' : Object.entries(VISTAS).map(([k, v]) => `<button data-a="ver" data-v="${k}" aria-pressed="${k === vista}">${v[0]}</button>`).join('');
  $('nav').hidden = !!W;
}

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
    ${f[4] ? `<div class="bar"><i style="width:${Math.min(100, Math.max(0, f[2] / f[4] * 100))}%;background:${f[3]}"></i></div>` :

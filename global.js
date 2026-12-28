// Días de pago: se guardan junto con tus datos (ver limpiar en datos.js)
const diasPago = () => S.dias || [15, 30];

// Festivos de Colombia
const FESTIVOS = {};
function festivos(a) {
  if (FESTIVOS[a]) return FESTIVOS[a];
  const r = {}, pon = (d, n) => { const f = fecha(d); r[f] = r[f] ? `${r[f]} y ${n}` : n; };
  [[0, 1, 'Año Nuevo'], [4, 1, 'Día del Trabajo'], [6, 20, 'Independencia'], [7, 7, 'Batalla de Boyacá'], [11, 8, 'Inmaculada Concepción'], [11, 25, 'Navidad']]
    .forEach(([m, d, n]) => pon(new Date(a, m, d), n));
  const lunes = [[0, 6, 'Reyes Magos'], [2, 19, 'San José'], [5, 29, 'San Pedro y San Pablo'], [7, 15, 'Asunción de la Virgen'], [9, 12, 'Día de la Raza'], [10, 1, 'Todos los Santos'], [10, 11, 'Independencia de Cartagena']];
  if (a >= 2026) lunes.push([6, 9, 'Virgen de Chiquinquirá']);
  lunes.forEach(([m, d, n]) => { const x = new Date(a, m, d); x.setDate(d + (8 - x.getDay()) % 7); pon(x, n); });
  const E = Math.floor, g = a % 19, c = E(a / 100), h = (c - E(c / 4) - E((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - E(h / 28) * (1 - E(29 / (h + 1)) * E((21 - g) / 11)), j = (a + E(a / 4) + i + 2 - c + E(c / 4)) % 7;
  const l = i - j, mes = 3 + E((l + 40) / 44), dia = l + 28 - 31 * E(mes / 4);
  [[-3, 'Jueves Santo'], [-2, 'Viernes Santo'], [43, 'Ascensión'], [64, 'Corpus Christi'], [71, 'Sagrado Corazón']]
    .forEach(([n, t]) => pon(new Date(a, mes - 1, dia + n), t));
  return FESTIVOS[a] = r;
}

const enFecha = f => new Date(f + 'T12:00');
const sumar = (f, n) => { const d = enFecha(f); d.setDate(d.getDate() + n); return fecha(d); };
const mesNum = m => { const [a, b] = m.split('-').map(Number); return a * 12 + b; };
const esPago = f => diasPago().some(d => Math.min(d, ultimo(f.slice(0, 7))) === Number(f.slice(8)));
const sueldoDe = f => S.q[quin(sumar(f, 4))];
const corto = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'M' : Math.round(n / 1000) + 'k';
const NOMBRE_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const NOMBRE_DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function cuentasMes(mes) {
  return S.cuentas.map(c => {
    const pagada = !!c.pag[mes], n = mesNum(mes) - mesNum(vence(c).mes);
    const va = pagada || (activa(c) && n >= 0 && (c.t === 'r' || n < c.faltan));
    return va && { c, pagada, f: `${mes}-${dd(Math.min(c.d, ultimo(mes)))}` };
  }).filter(Boolean);
}
function proximos(n) {
  const l = S.cuentas.filter(c => activa(c) && vence(c).dias < 0).map(c => ({ i: vence(c).dias, t: 'pago', n: c.n, m: c.m, e: emo(c.n, c.t === 'c' ? '💳' : '🧾') }));
  for (let i = 0; i <= n; i++) {
    const f = sumar(hoyF(), i);
    if (esPago(f) && !sueldoDe(f)) l.push({ i, t: 'sueldo', n: 'Tu sueldo', m: S.mes / 2, e: '💵' });
    cuentasMes(f.slice(0, 7)).filter(x => x.f === f && !x.pagada).forEach(({ c }) => l.push({ i, t: 'pago', n: c.n, m: c.m, e: emo(c.n, c.t === 'c' ? '💳' : '🧾') }));
    if (i) S.recur.filter(r => esDiaRec(r, f)).forEach(r => l.push({ i, t: 'ingreso', n: r.n, m: r.m, e: (FUENTES[r.t] || FUENTES.f_otro)[1] }));
  }
  return l;
}

// Pestaña Calendario
let mesVer = hoyF().slice(0, 7), diaVer = hoyF();
const calHoy = () => { mesVer = hoyF().slice(0, 7); diaVer = hoyF(); };
function vDia() {
  const f = diaVer, h = hoyF(), d = enFecha(f), n = Math.round((d - enFecha(h)) / 864e5), l = [];
  const fest = festivos(d.getFullYear())[f], cuentas = cuentasMes(f.slice(0, 7)).filter(x => x.f === f), pagos = S.pagos.filter(p => p.f === f && !p.ini), ings = S.ing.filter(i => i.f === f);
  if (fest) l.push(`<p>🎊 Festivo: ${fest}</p>`);
  if (esPago(f)) {
    const s = sueldoDe(f);
    l.push(s ? `<p>💵 Sueldo registrado: <b>${pesos(s.s)}</b></p>` : `<p>💵 ${n < 0 ? 'Te debían pagar' : 'Te pagan'} unos <b>${pesos(S.mes / 2)}</b>.</p>`);
    if (!s && n >= 0 && (fest || [0, 6].includes(d.getDay()))) l.push('<p class="m">Cae en fin de semana o festivo: puede llegarte antes o después.</p>');
  }
  cuentas.forEach(({ c, pagada }) => l.push(`<div class="f it">${ico(emo(c.n, c.t === 'c' ? '💳' : '🧾'), pagada ? 'ok' : n < 0 ? 'rojo' : '')}<span style="flex:1"><b>${html(c.n)}</b><br><span class="m">${pagada ? '✅ Ya pagado' : n < 0 ? '🔴 Vencido' : '⏳ Por pagar'}</span></span><b>${pesos(c.m)}</b></div>`));
  if (n >= 0 && cuentas.some(x => !x.pagada) && tengo().hay) {
    const t = tengo(), hayR = cuentas.some(x => !x.pagada && x.c.t === 'r'), hayC = cuentas.some(x => !x.pagada && x.c.t === 'c');
    l.push(`<p class="m">Hoy tienes ${[hayR && `${pesos(Math.max(0, t.rec))} en Recibos`, hayC && `${pesos(Math.max(0, t.cred))} en Créditos`].filter(Boolean).join(' y ')}.</p>`);
  }
  if (n > 0) S.recur.filter(r => esDiaRec(r, f)).forEach(r => l.push(`<div class="f it">${ico((FUENTES[r.t] || FUENTES.f_otro)[1], 'ok')}<span style="flex:1"><b>${html(r.n)}</b><br><span class="m">🔁 Ingreso que se repite</span></span><b>+${pesos(r.m)}</b></div>`));
  S.trans.filter(x => x.f === f).forEach(x => l.push(`<div class="f it">${ico('↔️')}<span style="flex:1">${html(x.n)}<br><span class="m">Entre tus cuentas (no es gasto)</span></span><b>${pesos(x.m)}</b></div>`));
  ings.forEach(i => l.push(`<div class="f it">${ico(emo(i.n, '💰'), 'ok')}<span style="flex:1">${html(i.n)}<br><span class="m">Otro ingreso</span></span><b>+${pesos(i.m)}</b></div>`));
  pagos.forEach(p => l.push(`<div class="f it toca" data-a="editarPago" data-v="${html(p.id)}">${ico(ecat(p.c))}<span style="flex:1">${html(p.n)}<br><span class="m">${CATS[p.c][0]} · toca para editar</span></span><b>${pesos(p.m)}</b></div>`));
  if (!l.length) l.push(`<p class="m">${n > 0 ? 'No tienes nada programado este día. 😌' : 'No anotaste pagos este día.'}</p>`);
  const anotar = n <= 0 && S.q[quin(f)] ? `<div class="g" style="margin-top:10px"><label class="m" for="calp">¿Se te olvidó anotar un pago de este día?</label><input id="calp" placeholder="almuerzo 15 mil"><button data-cal="anotar">Anotar en este día</button></div>` : '';
  return `<div class="k" aria-live="polite"><h2>${NOMBRE_DIA[d.getDay()]} ${d.getDate()} de ${NOMBRE_MES[d.getMonth()].toLowerCase()}</h2>
    <p class="m">${n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : n > 0 ? `Faltan ${n} días` : `Hace ${-n} días`}</p>${l.join('')}${anotar}</div>`;
}
function vCalendario() {
  const [a, m] = mesVer.split('-').map(Number), total = ultimo(mesVer), hueco = (new Date(a, m - 1, 1).getDay() + 6) % 7, fest = festivos(a), h = hoyF();
  const cuentas = cuentasMes(mesVer), dias = Array.from({ length: total }, (_, i) => `${mesVer}-${dd(i + 1)}`), gastos = {};
  S.pagos.filter(p => !p.ini && p.f.startsWith(mesVer)).forEach(p => gastos[p.f] = (gastos[p.f] || 0) + p.m);
  const extra = suma(S.ing.filter(i => i.f.startsWith(mesVer)), i => i.m);
  // Emojis por día: 🧘 sin gastos, 🔥 gastaste mucho más que tu promedio, 🎉 festivo
  const dia = {}; S.pagos.filter(p => !p.ini && !p.cu && p.f.startsWith(mesVer)).forEach(p => dia[p.f] = (dia[p.f] || 0) + p.m);
  const conGasto = Object.values(dia), prom = conGasto.length ? suma(conGasto, v => v) / conGasto.length : 0;
  const inicio = [...S.pagos.filter(p => !p.ini).map(p => p.f), ...Object.keys(S.q).map(k => k.slice(0, 8) + (k.endsWith('1') ? '01' : '16'))].sort()[0] || h;
  const celdas = dias.map((f, i) => {
    const cu = cuentas.filter(x => x.f === f), paga = esPago(f), debe = cu.some(x => !x.pagada);
    const emoji = dia[f] && conGasto.length > 2 && dia[f] > prom * 2 ? '🔥' : !gastos[f] && fest[f] ? '🎉' : !dia[f] && f < h && f >= inicio ? '🧘' : '';
    const marca = `${paga ? '💵' : ''}${debe ? '🧾' : cu.length ? '✅' : ''}` || emoji || (gastos[f] ? corto(gastos[f]) : '&nbsp;');
    const aviso = [paga && 'te pagan', debe && 'debes pagar', gastos[f] && `gastaste ${pesos(gastos[f])}`, fest[f] && 'festivo'].filter(Boolean).join(', ');
    return `<button data-cal="dia" data-v="${f}" aria-pressed="${f === diaVer}" aria-label="${i + 1}${aviso ? ': ' + aviso : ''}" class="${f === h ? 'hoy' : paga ? 'paga' : debe ? 'debe' : ''}${fest[f] ? ' fest' : ''}">${i + 1}<small>${marca}</small></button>`;
  }).join('');
  const [d1, d2] = diasPago();
  return `<div class="h"><div class="f"><button data-cal="mes" data-v="-1" aria-label="Mes anterior">‹</button><b style="font-size:22px">${NOMBRE_MES[m - 1]} ${a}</b><button data-cal="mes" data-v="1" aria-label="Mes siguiente">›</button></div>
    <div class="tres"><div><span class="m">Te llegan</span><b>${pesos(suma(dias.filter(esPago), f => sueldoDe(f)?.s ?? S.mes / 2) + extra)}</b></div><div><span class="m">Pagos fijos</span><b>${pesos(suma(cuentas, x => x.c.m))}</b></div><div><span class="m">Anotaste</span><b>${pesos(suma(Object.values(gastos), v => v))}</b></div></div></div>
  <div class="k"><div class="cal m">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="cal">${'<span></span>'.repeat(hueco)}${celdas}</div>
    <p class="m" style="margin:12px 0 0">💵 Te pagan · 🧾 Debes pagar · ✅ Pagado · 15k: lo que gastaste · 🧘 Día sin gastos · 🔥 Gastaste el doble de lo normal · 🎉 Festivo</p></div>
  ${vDia()}
  <details class="k" id="dDias"><summary><b>⚙️ Me pagan los días ${d1} y ${d2}</b></summary><div class="d" style="margin:12px 0"><label class="m">Primer pago<input id="cd1" inputmode="numeric" value="${d1}"></label><label class="m">Segundo pago<input id="cd2" inputmode="numeric" value="${d2}"></label></div><button class="p" style="width:100%" data-cal="guardar">Guardar días de pago</button></details>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cal]'); if (!b) return;
  const { cal, v } = b.dataset;
  if (cal === 'dia') { diaVer = v; pintar(); document.querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true }); }
  if (cal === 'mes') {
    const [a, m] = mesVer.split('-').map(Number);
    mesVer = fecha(new Date(a, m - 1 + Number(v), 1)).slice(0, 7);
    diaVer = hoyF().startsWith(mesVer) ? hoyF() : `${mesVer}-01`; pintar();
  }
  if (cal === 'guardar') {
    const l = [num($('cd1').value), num($('cd2').value)].sort((x, y) => x - y);
    if (l[0] < 1 || l[1] > 31 || l[0] === l[1]) return toast('Escribe dos días distintos, del 1 al 31');
    S.dias = l; listo(); toast('📅 Días de pago guardados');
  }
  if (cal === 'anotar') {
    const t = conMillones($('calp').value), m = leerMonto(t);
    if (!m) return toast('No encontré el precio. Ejemplo: almuerzo 15 mil');
    const n = leerNombre(t), c = clasificar(n);
    S.pagos.push({ id: uid(), n, m, c, f: diaVer }); listo();
    toast(`${ecat(c)} ${n}: ${pesos(m)} en ${CATS[c][0]}`);
  }
});

// Pestaña Todo
function vTodo() {
  const t = tengo(), filas = filasTengo(t), r = resumen(), ct = control(r.k), c = consejos()[0], l = proximos(35);
  const en = x => !x ? 'Sin fecha' : x.i < 0 ? 'Vencido' : x.i === 0 ? 'Hoy' : x.i === 1 ? 'Mañana' : `En ${x.i} días`;
  const mini = (e, n, v, ir) => `<button class="mini" data-a="ver" data-v="${ir}"><span class="m">${e} ${n}</span><b>${v}</b></button>`;
  const cats = DIA.map(x => [x, gasto(r.k, [x])]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...cats.map(x => x[1]));
  const ah = Math.max(0, ahorrado());
  return `${vTengo(t, filas)}
  <div class="minis">${mini('🏅', 'Tu control', ct === null ? 'Sin datos' : `${typeof carita === 'function' ? carita(ct) : ''} ${ct}%`, 'consejos')}${mini('🛍️', 'Gastaste esta quincena', pesos(r.g), 'datos')}
    ${mini('💵', 'Próximo sueldo', en(l.find(x => x.t === 'sueldo')), 'calendario')}${mini('🧾', 'Próximo pago', en(l.find(x => x.t === 'pago')), 'calendario')}
    ${mini('🐷', 'Llevas ahorrado', pesos(ah), 'datos')}${mini('💳', 'Debes en créditos', pesos(suma(creditos(), saldo)), 'creditos')}</div>
  ${c ? `<div class="k ${c[0]}"><b>${TONO[c[0]]} ${html(c[1])}</b><br>${html(c[2])}</div>` : ''}
  ${typeof vLogros === 'function' ? vLogros() : ''}
  ${t.hay ? vSaldos(filas) : ''}
  <div class="k"><h2>📅 Tus próximos 35 días</h2>${l.map(x => `<div class="f it">${ico(x.e, x.t !== 'pago' ? 'ok' : x.i < 0 ? 'rojo' : '')}<span style="flex:1"><b>${html(x.n)}</b><br><span class="m">${en(x)}</span></span><b>${x.t !== 'pago' ? '+' : '-'}${pesos(x.m)}</b></div>`).join('') || '<p class="m">No hay nada programado.</p>'}</div>
  <div class="k"><h2>📊 En qué se va</h2>${cats.map(([x, v]) => `<div class="f"><span>${ecat(x)} ${CATS[x][0]}</span><b>${pesos(v)}</b></div><div class="bar"><i style="width:${v / max * 100}%"></i></div>`).join('') || '<p class="m">Todavía no has gastado esta quincena.</p>'}</div>
  ${metasActivas().length ? `<div class="k"><h2>🎯 Tus metas</h2>${metasActivas().map(m => `<div class="f"><span>${m.e} ${html(m.n)} <span class="m">· ${plazo(m)[1]}</span></span><b>${Math.min(100, Math.floor(tieneMeta(m) / m.total * 100))}%</b></div><div class="bar"><i style="width:${Math.min(100, tieneMeta(m) / m.total * 100)}%;background:#2F8F55"></i></div>`).join('')}</div>` : ''}`;
}

// Menú nuevo y paleta: cada color viejo pasa a uno de estilos.css
const base = { ...VISTAS };
Object.keys(VISTAS).forEach(k => delete VISTAS[k]);
Object.assign(VISTAS, { hoy: base.hoy, calendario: ['📅<br>Calendario', vCalendario], creditos: base.creditos, datos: base.datos, consejos: base.consejos, todo: ['🌎<br>Todo', vTodo] });
const COLOR = {
  '#6B46B5': '--c1', '#3FA7C4': '--c2', '#D9A21B': '--c3', '#2B6CB0': '--c4', '#E07B1A': '--c5', '#C73E3A': '--c6', '#2F8F55': '--c7',
  '#B0357A': '--c8', '#8A6A2F': '--c9', '#F7A03C': '--n', '#B79BE8': '--h1', '#65459F': '--h2', '#A3261F': '--rojo'
};
const pintarColor = t => t.replace(/#[0-9A-F]{6}/g, x => COLOR[x] ? `var(${COLOR[x]})` : x);
pintar = () => {
  $('app').innerHTML = pintarColor(W ? vGuia() : VISTAS[vista][1]());
  $('nav').innerHTML = W ? '' : Object.entries(VISTAS).map(([k, v]) => `<button data-a="ver" data-v="${k}" aria-pressed="${k === vista}">${v[0]}</button>`).join('');
  $('nav').hidden = !!W;
};

// Acciones de los botones: cada archivo agrega las suyas con Object.assign(ACC, {...})
const ACC = {};
const $ = id => document.getElementById(id);
const num = s => Number(String(s).replace(/\D/g, ''));
const miles = n => Math.round(n).toLocaleString('es-CO');
const pesos = n => (n < 0 ? '-' : '') + '$' + miles(Math.abs(n));
const html = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const suma = (l, f) => l.reduce((a, x) => a + f(x), 0);
const uid = () => Math.random().toString(36).slice(2, 10);
const dd = n => String(n).padStart(2, '0');
const simple = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// Categorías de gasto: [nombre, color, emoji]. Las que tú creas empiezan por "u_".
const CATS = {
  comida: ['Comida', '#6B46B5', '🍽️'], pasajes: ['Pasajes', '#2B6CB0', '🚌'], ocio: ['Ocio', '#E07B1A', '🎉'],
  ropa: ['Ropa', '#C73E3A', '👕'], otros: ['Otros', '#8A6A2F', '📦'], imprevistos: ['Imprevistos', '#B0357A', '🚨'],
  recibos: ['Recibos', '#E07B1A', '🧾'], creditos: ['Créditos', '#C73E3A', '💳'], ahorro: ['Sacado del ahorro', '#2F8F55', '🐷'], metas: ['Metas cumplidas', '#D9A21B', '🎯'], prestado: ['Plata prestada', '#5B6BC0', '🤝']
};
// De qué parte de tu plata sale cada categoría
const PARTE_CAT = { comida: 'comida', pasajes: 'pasajes', ocio: 'gustos', ropa: 'gustos', otros: 'gustos', imprevistos: 'imprev', prestado: 'gustos' };
const DIA = ['comida', 'pasajes', 'ocio', 'ropa', 'otros', 'prestado'], IMPREV = ['imprevistos'];
// Fuentes de ingreso: [nombre, emoji]. Las que tú creas se guardan en S.fuentes.
const FUENTES = { f_venta: ['Ventas', '🛍️'], f_extra: ['Trabajo extra', '💼'], f_arriendo: ['Arriendo', '🏠'], f_regalo: ['Regalo', '🎁'], f_devol: ['Devolución', '↩️'], f_cobro: ['Me pagaron', '🤝'], f_otro: ['Otro', '💰'] };
const BASE = { cats: Object.keys(CATS), fuentes: Object.keys(FUENTES) };
// Cómo pagaste un gasto
const METODOS = { efectivo: ['Efectivo', '💵'], debito: ['Débito', '🏦'], credito: ['Crédito', '💳'], billetera: ['Nequi / Daviplata', '📱'] };
// Mete tus categorías y fuentes propias en las listas de la app
function cargarCats() {
  for (const k in CATS) if (!BASE.cats.includes(k)) { delete CATS[k]; delete PARTE_CAT[k]; }
  for (const k in FUENTES) if (!BASE.fuentes.includes(k)) delete FUENTES[k];
  DIA.length = 0; DIA.push('comida', 'pasajes', 'ocio', 'ropa', 'otros'); IMPREV.length = 0; IMPREV.push('imprevistos');
  (S.cats || []).forEach(c => { CATS[c.id] = [c.n, c.col, c.e]; PARTE_CAT[c.id] = c.p; (c.p === 'imprev' ? IMPREV : DIA).push(c.id); });
  (S.fuentes || []).forEach(f => FUENTES[f.id] = [f.n, f.e, f.col]);
}
const catsDe = parte => Object.keys(PARTE_CAT).filter(c => PARTE_CAT[c] === parte);
const MODOS = {
  suave: ['Suave', 'Más espacio para gustos', 30, 20],
  normal: ['Equilibrado', 'Ahorras y también disfrutas', 45, 20],
  fuerte: ['Fuerte', 'Tu prioridad es ahorrar', 60, 20]
};
const PALABRAS = {
  recibos: 'arriendo|alquiler|administracion|servicio|luz|agua|gas|energia|internet|claro|movistar|tigo|wom|enel|epm|vanti|acueducto|recarga',
  creditos: 'credito|cuota|prestamo|deuda|addi|sistecredito',
  comida: 'comida|almuerzo|desayuno|cena|mercado|restaurante|rappi|domicilio|exito|carulla|olimpica|jumbo|d1|ara|isimo|panaderia|cafe|pizza|hamburguesa|pollo|tienda',
  pasajes: 'pasaje|bus|taxi|uber|didi|indrive|cabify|transmilenio|sitp|metro|gasolina|terpel|peaje|parqueadero',
  ocio: 'ocio|netflix|spotify|disney|hbo|cine|bar|cerveza|fiesta|rumba|salida|concierto|discoteca|juego|steam',
  ropa: 'ropa|zapato|tenis|camisa|camiseta|pantalon|zara|koaj',
  imprevistos: 'imprevisto|farmacia|drogueria|medico|urgencia|llanta|arreglo|reparacion|multa'
};

const CLAVE = 'rinde-v1';
const vacio = () => ({ v: 1, mes: 0, modo: 'normal', comida: 0, pasajes: 0, metas: [], cuentas: [], q: {}, pagos: [], ing: [], cats: [], fuentes: [], recur: [], trans: [], prest: [], perfil: { foco: '', fugas: [], registro: '' }, mem: {} });
const QUIN = /^\d{4}-\d{2}-[12]$/, DIAF = /^\d{4}-\d{2}-\d{2}$/;
function limpiar(d) {
  if (!d || d.v !== 1 || !d.q || !Array.isArray(d.pagos) || !Array.isArray(d.cuentas)) return null;
  const N = x => Math.max(0, Number(x) || 0), T = x => String(x ?? ''), r = vacio();
  const color = c => /^#[0-9A-Fa-f]{6}$/.test(c) ? c.toLowerCase() : '#7b55c9';
  r.cats = (Array.isArray(d.cats) ? d.cats : []).filter(c => /^u_\w+$/.test(c?.id)).map(c => ({ id: c.id, n: T(c.n).replace(/[<>"&]/g, '').slice(0, 30) || 'Categoría', e: T(c.e).slice(0, 12) || '🏷️',
    col: color(c.col), p: ['comida', 'pasajes', 'gustos', 'imprev'].includes(c.p) ? c.p : 'gustos', ...(c.k ? { k: T(c.k).slice(0, 300) } : {}) }));
  r.fuentes = (Array.isArray(d.fuentes) ? d.fuentes : []).filter(f => /^f_u\w+$/.test(f?.id)).map(f => ({ id: f.id, n: T(f.n).replace(/[<>"&]/g, '').slice(0, 30) || 'Ingreso', e: T(f.e).slice(0, 12) || '💰', col: color(f.col) }));
  const cat = c => BASE.cats.includes(c) || r.cats.some(x => x.id === c) ? c : 'otros';
  const fuente = f => BASE.fuentes.includes(f) || r.fuentes.some(x => x.id === f) ? f : 'f_otro';
  r.mes = N(d.mes); r.comida = N(d.comida); r.pasajes = N(d.pasajes);
  if (Object.hasOwn(MODOS, d.modo)) r.modo = d.modo;
  // Metas de ahorro: ya = lo que tenías por fuera de la app, ap = lo que le has abonado de tu ahorro
  r.metas = Array.isArray(d.metas) ? d.metas.filter(m => m && N(m.total)).map(m => ({ id: T(m.id), n: T(m.n).slice(0, 40) || 'Mi meta', e: T(m.e).slice(0, 12) || '🎯', total: N(m.total),
    f: DIAF.test(m.f) ? m.f : '', ya: N(m.ya), ap: N(m.ap),
    // Apartado para un pago (SOAT, impuesto, matrícula): cada cuánto se repite y cada cuánto apartas
    ...(m.pago ? { pago: true } : {}), ...([6, 12].includes(m.cada) ? { cada: m.cada } : {}), ...(['m1', 'm2', 'mm'].includes(m.ritmo) ? { ritmo: m.ritmo } : {}),
    ...(/^\d{4}-\d{2}-[12]$/.test(m.desde) ? { desde: m.desde } : {}), ...(/^\d{4}-\d{2}-[12]$/.test(m.ini) ? { ini: m.ini } : {}), ...(m.hecha ? { hecha: T(m.hecha) } : {}), ...(m.mig ? { mig: true } : {}) }))
    : d.meta?.total ? [{ id: 'm1', n: T(d.meta.n).slice(0, 40) || 'Mi meta', e: '', total: N(d.meta.total), f: '', ya: 0, ap: 0, mig: true }] : [];
  // q: 0 = mitad en cada quincena, 1 = todo en la 1ra, 2 = todo en la 2da
  r.cuentas = d.cuentas.map(c => ({ id: T(c.id), t: c.t === 'c' ? 'c' : 'r', n: T(c.n), m: N(c.m),
    d: Math.min(31, Math.max(1, N(c.d))), q: [1, 2].includes(Number(c.q)) ? Number(c.q) : 0,
    faltan: N(c.faltan), total: N(c.total), tasa: N(c.tasa), pag: { ...c.pag } }));
  for (const [k, x] of Object.entries(d.q)) if (QUIN.test(k)) {
    // El plan puede tener números negativos cuando mueves plata, por eso no se usa N()
    const y = r.q[k] = { s: N(x.s), ok: !!x.ok, plan: Object.fromEntries(['rec', 'cred', 'meta', 'pide', 'ahorro', 'imprev', 'dia'].map(p => [p, Number(x.plan?.[p]) || 0])) };
    if (x.plan?.metas) y.plan.metas = Object.fromEntries(Object.entries(x.plan.metas).map(([i, v]) => [T(i), N(v)]));
    if (x.sep) y.sep = Object.fromEntries(Object.entries(x.sep).map(([i, v]) => [T(i), !!v]));
    if (x.mov) y.mov = { comida: Number(x.mov.comida) || 0, pasajes: Number(x.mov.pasajes) || 0 };
    if (x.mas) y.mas = { ahorro: N(x.mas.ahorro), gustos: N(x.mas.gustos) };
    if (x.fin) y.fin = true;
    if (DIAF.test(x.desde)) y.desde = x.desde;
  }
  r.pagos = d.pagos.filter(p => DIAF.test(p.f)).map(p => ({ id: T(p.id), n: T(p.n), m: N(p.m), c: cat(p.c), f: p.f,
    ...(p.cu ? { cu: T(p.cu), mes: T(p.mes) } : {}), ...(p.ini ? { ini: true } : {}), ...(METODOS[p.mp] ? { mp: p.mp } : {}), ...(p.pr ? { pr: T(p.pr) } : {}) }));
  // Plata prestada: tipo me = te deben, yo = le debes; ab = lo que ya se pagó
  r.prest = (Array.isArray(d.prest) ? d.prest : []).filter(p => p && N(p.m) && DIAF.test(p.f)).map(p => ({ id: T(p.id), quien: T(p.quien).replace(/[<>"&]/g, '').slice(0, 30) || 'Alguien', n: T(p.n).slice(0, 60),
    m: N(p.m), ab: Math.min(N(p.ab), N(p.m)), f: p.f, tipo: p.tipo === 'yo' ? 'yo' : 'me', ...(DIAF.test(p.cobrar) ? { cobrar: p.cobrar } : {}), ...(DIAF.test(p.hecho) ? { hecho: p.hecho } : {}), ...(p.pid ? { pid: T(p.pid) } : {}) }));
  r.trans = (Array.isArray(d.trans) ? d.trans : []).filter(x => DIAF.test(x.f)).map(x => ({ id: T(x.id), n: T(x.n).slice(0, 60), m: N(x.m), f: x.f }));
  r.recur = (Array.isArray(d.recur) ? d.recur : []).filter(x => DIAF.test(x.ult)).map(x => ({ id: T(x.id), n: T(x.n).slice(0, 60), m: N(x.m), t: fuente(x.t),
    dest: ['repartir', 'ahorro', 'gustos', 'imprev'].includes(x.dest) ? x.dest : 'repartir', d: Math.min(31, Math.max(1, N(x.d))), fr: x.fr === 'quin' ? 'quin' : 'mes', ult: x.ult }));
  const pf = d.perfil || {};
  r.perfil = { foco: T(pf.foco), fugas: (Array.isArray(pf.fugas) ? pf.fugas : []).map(T).slice(0, 3), registro: T(pf.registro) };
  r.ing = (Array.isArray(d.ing) ? d.ing : []).filter(i => DIAF.test(i.f) && QUIN.test(i.k)).map(i => ({ id: T(i.id), n: T(i.n), m: N(i.m), f: i.f, k: i.k, t: fuente(i.t),
    r: { ahorro: N(i.r?.ahorro), imprev: N(i.r?.imprev), gustos: N(i.r?.gustos) } }));
  for (const [n, c] of Object.entries(d.mem || {})) r.mem[n] = cat(c);
  if (Array.isArray(d.dias)) {
    const l = d.dias.map(Number).filter(x => x >= 1 && x <= 31);
    if (l.length === 2) r.dias = l;
  }
  return r;
}
let S = null;
try { S = limpiar(JSON.parse(localStorage.getItem(CLAVE))); } catch {}
S = S || vacio();
cargarCats();
let reloj;
function toast(t) {
  $('toast').textContent = t; clearTimeout(reloj);
  reloj = setTimeout(() => $('toast').textContent = '', 5000);
}
// Modo prueba: mientras está activo, nada se guarda y la fecha de "hoy" se puede cambiar
let PRUEBA = false, HOY = null;
function guardar() {
  if (PRUEBA) return;
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); }
  catch { toast('Este navegador no me deja guardar'); }
}

const fecha = d => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
const hoyF = () => HOY || fecha(new Date());
const quin = f => f.slice(0, 8) + (Number(f.slice(8)) <= 15 ? 1 : 2);
// El sueldo del 30 (o del 15) es para la quincena que empieza: se cuenta desde el día en que lo registras ("desde").
// quinDe(f): a qué quincena pertenece un día f, teniendo en cuenta ese sueldo adelantado.
function quinDe(f) {
  const k = quin(f), d = enFecha(f); d.setDate(d.getDate() + 4); const k4 = quin(fecha(d));
  return k4 !== k && S.q?.[k4]?.desde && S.q[k4].desde <= f ? k4 : k;
}
const actual = () => quinDe(hoyF());
// A qué quincena va el sueldo que te llega hoy (en los últimos 4 días de una quincena, a la que viene)
const quinPago = () => { const d = enFecha(hoyF()); d.setDate(d.getDate() + 4); return quin(fecha(d)); };
function mover(k, n) {
  const [a, m, q] = k.split('-').map(Number), t = a * 24 + (m - 1) * 2 + q - 1 + n;
  return `${Math.floor(t / 24)}-${dd(Math.floor(t % 24 / 2) + 1)}-${t % 2 + 1}`;
}
const ultimo = mes => { const [a, m] = mes.split('-').map(Number); return new Date(a, m, 0).getDate(); };
const activa = c => c.t === 'r' || c.faltan > 0;
const creditos = () => S.cuentas.filter(c => c.t === 'c');

// Cuánto se aparta de cada recibo o crédito en la quincena k
const cuota = (c, k) => !activa(c) ? 0 : !c.q ? c.m / 2 : Number(k.slice(-1)) === c.q ? c.m : 0;
function planear(s, k = actual()) {
  const rec = Math.round(suma(S.cuentas.filter(c => c.t === 'r'), c => cuota(c, k)));
  const cred = Math.round(suma(creditos(), c => cuota(c, k)));
  const libre = s - rec - cred, base = Math.max(0, libre - (S.comida + S.pasajes) / 2);
  // Las metas con fecha se apartan solas, antes de repartir lo que sobra. Si no alcanza, se reparte lo que haya.
  const pideL = metasDe(k), pide = suma(Object.values(pideL), v => v), f = pide > base ? base / pide : 1;
  const metas = Object.fromEntries(Object.entries(pideL).map(([id, v]) => [id, Math.floor(v * f)]).filter(e => e[1] > 0)), meta = suma(Object.values(metas), v => v);
  const sobra = base - meta, ahorro = Math.floor(sobra * MODOS[S.modo][2] / 100), imprev = Math.floor(sobra * MODOS[S.modo][3] / 100);
  return { rec, cred, meta, pide, metas, ahorro, imprev, dia: Math.max(0, libre - meta - ahorro - imprev) };
}
const quincena = k => S.q[k] || { s: 0, ok: false, plan: planear(S.mes / 2, k) };
const ingresosDe = k => S.ing.filter(i => i.k === k);
// Suma al plan lo que llegó aparte: lo sobrante del cierre y los otros ingresos
function extras(x, k) {
  if (x.mas) { x.plan.ahorro += x.mas.ahorro; x.plan.dia += x.mas.gustos; }
  ingresosDe(k).forEach(i => { x.plan.ahorro += i.r.ahorro; x.plan.imprev += i.r.imprev; x.plan.dia += i.r.gustos; });
}
// conservar = true cuando solo cambian las metas: no deshace la plata que hayas movido
function recalcular(conservar = false) {
  const k = actual();
  [k, mover(k, 1)].forEach(j => { const x = S.q[j]; if (!x) return; x.plan = planear(x.s, j); if (!conservar) delete x.mov; extras(x, j); });
}
const gasto = (k, cats) => suma(S.pagos.filter(p => cats.includes(p.c) && quinDe(p.f) === k), p => p.m);

function resumen() {
  const k = actual(), x = quincena(k), h = hoyF(), q1 = k.endsWith('1'), adelante = k !== quin(h);
  const ini = q1 ? 1 : 16, fin = q1 ? 15 : ultimo(k.slice(0, 7)), d = adelante ? ini - 1 : Number(h.slice(8)), g = gasto(k, DIA);
  return { k, x, ini, fin, d, g, disp: x.plan.dia - g,
    uso: x.plan.dia ? g / x.plan.dia * 100 : g ? 999 : 0,
    avance: (d - ini + 1) / (fin - ini + 1) * 100 };
}
function tengo() {
  const k = actual(), ks = Object.keys(S.q).filter(j => j <= k), qs = ks.map(j => S.q[j]);
  if (!qs.length) {
    const p = planear(S.mes / 2, k), total = S.mes / 2;
    return { hay: false, total, dia: p.dia, antes: 0, ahorro: p.ahorro, imprev: p.imprev, cred: p.cred, meta: p.meta, rec: total - p.dia - p.ahorro - p.imprev - p.cred - p.meta };
  }
  const entra = c => suma(qs, x => x.plan[c]), sale = l => suma(S.pagos.filter(p => l.includes(p.c)), p => p.m);
  const total = suma(qs, x => x.s) + suma(S.ing.filter(i => ks.includes(i.k)), i => i.m) - suma(S.pagos, p => p.m), todo = entra('dia') - sale(DIA);
  const dia = S.q[k] ? resumen().disp : 0, ahorro = entra('ahorro') - sale(['ahorro']);
  const imprev = entra('imprev') - sale(IMPREV), cred = entra('cred') - sale(['creditos']), meta = entra('meta') - sale(['metas']);
  return { hay: true, total, dia, antes: todo - dia, ahorro, imprev, cred, meta, rec: total - todo - ahorro - imprev - cred - meta };
}
function vence(c) {
  const h = hoyF();
  let [a, m] = h.split('-').map(Number), mes = h.slice(0, 7);
  for (let i = 0; i < 24 && c.pag[mes]; i++) { if (++m > 12) { m = 1; a++; } mes = `${a}-${dd(m)}`; }
  const f = `${mes}-${dd(Math.min(c.d, ultimo(mes)))}`;
  return { f, mes, dias: Math.round((new Date(f + 'T12:00') - new Date(h + 'T12:00')) / 864e5) };
}
const cuando = n => n < -1 ? `Venció hace ${-n} días` : n === -1 ? 'Venció ayer' : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : `En ${n} días`;
function marcarViejas(c) { if (c.d < Number(hoyF().slice(8))) c.pag[hoyF().slice(0, 7)] = 1; }
function pagarCuenta(c, m = c.m) {
  const { mes } = vence(c);
  c.pag[mes] = 1;
  if (c.t === 'c') c.faltan = Math.max(0, c.faltan - 1);
  S.pagos.push({ id: uid(), n: c.n, m, c: c.t === 'c' ? 'creditos' : 'recibos', f: hoyF(), cu: c.id, mes });
}

const mensual = c => Math.pow(1 + c.tasa / 100, 1 / 12) - 1;
function saldo(c) {
  const i = mensual(c);
  return i ? c.m * (1 - Math.pow(1 + i, -c.faltan)) / i : c.m * c.faltan;
}
function simular(c, extra) {
  const i = mensual(c);
  let s = saldo(c), n = 0, total = 0;
  while (s > 1 && n < 600) { const con = s * (1 + i), p = Math.min(c.m + extra, con); s = con - p; total += p; n++; }
  return { n, total };
}

// ===== Metas =====
const metasActivas = () => S.metas.filter(m => !m.hecha);
// Lo separado automáticamente para una meta en las quincenas (solo cuenta lo que marcaste como separado)
const sepMeta = (m, antesDe) => suma(Object.entries(S.q).filter(([k, x]) => (!antesDe || k < antesDe) && (!m.desde || k >= m.desde) && x.plan.metas?.[m.id] && separado(x)['meta_' + m.id]), ([, x]) => x.plan.metas[m.id]);
// Lo que llevas: lo que tenías por fuera + lo abonado de tu ahorro + lo separado cada quincena
const tieneMeta = m => m.ya + m.ap + sepMeta(m);
// Cada cuánto apartas: q = cada quincena, m1 / m2 = una vez al mes (de uno de los dos pagos), mm = cada dos meses.
// Se nombran por el día de pago, porque el sueldo del 30 es para la quincena del 1 al 15 (m1) y el del 15 para la del 16 al 30 (m2).
function diaDePago(suf) {
  const l = typeof diasPago === 'function' ? diasPago() : [15, 30];
  return l.find(d => { const f = new Date(2027, 0, Math.min(d, 31) + 4); return quin(fecha(f)).endsWith(suf); }) ?? (suf === '1' ? l[1] : l[0]);
}
const ritmos = () => ({ q: 'Cada quincena (de cada pago)', m1: `Una vez al mes, del pago del ${diaDePago('1')}`, m2: `Una vez al mes, del pago del ${diaDePago('2')}`, mm: `Cada dos meses, del pago del ${diaDePago('1')}` });
const ritmoCorto = r => ({ q: 'cada quincena', m1: `cada mes (del pago del ${diaDePago('1')})`, m2: `cada mes (del pago del ${diaDePago('2')})`, mm: `cada dos meses (del pago del ${diaDePago('1')})` }[r || 'q']);
// "No sé la fecha": si apartas `cuota` en cada turno, ¿cuándo completas `falta`? Devuelve [fecha, veces]
function fechaPorCuota(falta, cuota, ritmo = 'q') {
  if (!falta || !cuota) return null;
  const m = { ritmo, ini: actual() }; let k = actual(), n = 0, veces = Math.ceil(falta / cuota);
  for (let i = 0; i < 600; i++, k = mover(k, 1)) if (tocaRitmo(m, k) && ++n >= veces) break;
  return [k.endsWith('1') ? k.slice(0, 8) + '15' : k.slice(0, 8) + String(ultimo(k.slice(0, 7))).padStart(2, '0'), veces];
}
const sumarMeses = (f, n) => { const d = enFecha(f), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return fecha(d); };
// Plazos para elegir (en meses) y sugerencias de cuánto apartar
const MESES_PLAZO = [[1, '1 mes'], [2, '2 meses'], [3, '3 meses'], [4, '4 meses'], [6, '6 meses'], [9, '9 meses'], [12, '1 año'], [18, '1 año y medio'], [24, '2 años'], [36, '3 años']];
const sugerirCuotas = q => [...new Set([0.05, 0.1, 0.15, 0.2].map(p => Math.max(10000, Math.round(q * p / 10000) * 10000)))];
// La fecha del pago que alimenta la quincena k (ej. la del 1 al 15 de febrero sale del pago del 30 de enero)
function pagoDeQ(k) {
  const y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7)) - 1;
  for (const off of [-1, 0]) for (const d of (typeof diasPago === 'function' ? diasPago() : [15, 30])) {
    const ult = new Date(y, m + off + 1, 0).getDate(), f = new Date(y, m + off, Math.min(d, ult)), g = new Date(f); g.setDate(g.getDate() + 4);
    if (quin(fecha(g)) === k) return fecha(f);
  }
  return k.slice(0, 8) + (k.endsWith('1') ? '01' : '16');
}
const mesesEntre = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
function tocaRitmo(m, k) {
  const r = m.ritmo || 'q', q = k.slice(-1);
  return r === 'q' || (r === 'm1' && q === '1') || (r === 'm2' && q === '2') || (r === 'mm' && q === '1' && mesesEntre(m.ini || k, k) % 2 === 0);
}
// Cuántas veces te toca apartar desde la quincena k hasta la fecha del pago
function turnosMeta(m, k) { const fin = quin(m.f); let n = 0; for (let i = 0; k <= fin && i < 300; i++, k = mover(k, 1)) if (tocaRitmo(m, k)) n++; return n; }
// Cuánto le toca a cada meta con fecha en la quincena k, para llegar a tiempo
function metasDe(k) {
  const r = {}, x = S.q[k];
  S.metas.forEach(m => {
    // Lo que ya marcaste como separado en esta quincena no se vuelve a calcular (aunque la meta ya esté cumplida)
    if (x?.plan?.metas?.[m.id] && separado(x)['meta_' + m.id]) { r[m.id] = x.plan.metas[m.id]; return; }
    if (m.hecha || !m.f || quin(m.f) < k) return;
    const falta = m.total - m.ya - m.ap - sepMeta(m, k);
    if (falta <= 0) return;
    // Si no te toca apartar en esta quincena, espera a la siguiente que sí (en la última antes de la fecha aparta lo que falte)
    if (!tocaRitmo(m, k) && k !== quin(m.f)) return;
    r[m.id] = Math.ceil(falta / Math.max(1, turnosMeta(m, k)));
  });
  return r;
}
// Ahorro que todavía no le has asignado a ninguna meta
const libreMetas = () => Math.max(0, Math.floor(ahorrado() - suma(metasActivas(), m => m.ap)));
// Cuántas quincenas quedan hasta la fecha de la meta (contando la actual)
function quincenasEntre(k, f) { let n = 1; const fin = quin(f); while (k < fin && n < 200) { k = mover(k, 1); n++; } return n; }
// Lo que se aparta para la meta esta quincena (lo guardado en el plan, o lo que tocaría)
const cuotaMeta = m => { const k = actual(), p = S.q[k]?.plan; return p?.metas ? p.metas[m.id] || 0 : metasDe(k)[m.id] || 0; };
function plazo(m) {
  if (!m.f) return ['🌱', 'Sin fecha'];
  const d = Math.round((new Date(m.f + 'T12:00') - new Date(hoyF() + 'T12:00')) / 864e5);
  return d < 0 ? ['⏰', 'Ya pasó la fecha'] : d <= 90 ? ['⚡', 'Corto plazo'] : d <= 365 ? ['📆', 'Mediano plazo'] : ['🌱', 'Largo plazo'];
}
// Cada parte cuenta apenas la marcas como separada (antes tocaba marcar Ahorro e Imprevistos)
const separado = x => x.sep || (x.ok ? { ahorro: true, imprev: true } : {});
const ahorrado = () => suma(Object.values(S.q).filter(x => separado(x).ahorro), x => x.plan.ahorro) - suma(S.pagos.filter(p => p.c === 'ahorro'), p => p.m);
const fondo = () => suma(Object.values(S.q).filter(x => separado(x).imprev), x => x.plan.imprev) - suma(S.pagos.filter(p => IMPREV.includes(p.c)), p => p.m);
const vencidos = () => creditos().filter(c => activa(c) && vence(c).dias < 0);
function control(k) {
  const x = S.q[k]; if (!x) return null;
  const g = gasto(k, DIA), uso = x.plan.dia ? g / x.plan.dia * 100 : g ? 999 : 0, ya = k === actual();
  let menos = Math.min(50, Math.max(0, uso - (ya ? resumen().avance + 10 : 100)));
  if (!x.ok) menos += 25;
  if (ya && vencidos().length) menos += 25;
  return Math.round(100 - menos);
}

const limpio = s => num(s.replace(/[.,]+$/, '').replace(/[.,]\d{2}$/, ''));
// ---------- Valores dichos en palabras (como los escribe Siri) ----------
// "un millón doscientos mil" → 1200000 · "quince mil" → 15000 · "1 millón 200 mil" → 1200000 · "12 mil 500" → 12500
const NUM_PALABRA = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
  dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100,
  doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600,
  setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900 };
function numerosHablados(t) {
  const p = String(t).split(/(\s+)/), w = p.map(x => /^\s+$/.test(x) ? null : simple(x).replace(/[^a-z0-9.,$]/g, ''));
  const sig = i => { for (let j = i + 1; j < p.length; j++) if (w[j] !== null) return j; return -1; };
  const esMult = x => x === 'mil' || /^millon(es)?$/.test(x || '');
  for (let i = 0; i < p.length; i++) {
    if (w[i] === null) continue;
    let total = 0, parcial = 0, ult = 0, palabras = false, mult = false, fin = -1, j = i;
    while (j !== -1 && j < p.length) {
      const x = w[j], n = sig(j), xn = n === -1 ? '' : w[n];
      if (/^\$?\d[\d.,]*$/.test(x) && x !== '$') {
        // Un número escrito solo se une si viene después de "mil/millón" o justo antes de uno: "para dos 20 mil" no se mezcla
        if (!((mult && parcial === 0) || (parcial === 0 && !palabras && esMult(xn)))) break;
        parcial += esMult(xn) && /^\d+[.,]\d{1,2}$/.test(x) ? parseFloat(x.replace(',', '.')) : limpio(x);
      } else if (x === 'mil') { total += (parcial || 1) * 1000; parcial = 0; ult = 1000; mult = true; }
      else if (/^millon(es)?$/.test(x)) { total += (parcial || 1) * 1e6; parcial = 0; ult = 1e6; mult = true; }
      else if ((x === 'y' || x === 'con') && fin !== -1 && (NUM_PALABRA[xn] || xn === 'medio' || xn === 'media')) { j = n; continue; }
      else if ((x === 'medio' || x === 'media') && ult) { total += ult / 2; }
      else if (x === 'pesos' && fin !== -1) { fin = j; break; }
      else if (NUM_PALABRA[x] !== undefined && (!/^(un|uno|una)$/.test(x) || esMult(xn) || fin !== -1)) { parcial += NUM_PALABRA[x]; palabras = true; }
      else break;
      fin = j; j = n;
    }
    const v = Math.round(total + parcial);
    if (fin !== -1 && v > 0 && (mult || v >= 100)) { p.splice(i, fin - i + 1, String(v)); w.splice(i, fin - i + 1, String(v)); }
  }
  return p.join('');
}
function leerMonto(t) {
  t = numerosHablados(t);
  let m = t.match(/(?<!\w)(\d+(?:[.,]\d+)?)\s*(?:mil|k)\b/i);
  if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1000);
  m = t.match(/(?:\$|COP)\s*(\d[\d.,]*)/i);
  if (m) return limpio(m[1]);
  return Math.max(0, ...(t.match(/(?<!\w)\d[\d.,]*/g) || []).map(limpio));
}
function leerNombre(t) {
  const m = t.match(/(?:\$|COP)\s*[\d.,]+\s+(?:en|a)\s+(.+?)(?=\s+(?:con|desde|el|por|tu|a las)\s|[,;]|\.\s|\.?$)/i);
  t = numerosHablados(t);
  const n = m ? m[1] : t.replace(/(?<!\w)(?:\$|COP)?\s*\d[\d.,]*(?:\s*(?:mil|k|pesos)\b)?/gi, ' ')
    .replace(/(^|\s)(pagué|pague|pago|gasté|gaste|compré|compre|en|de|del|por|pesos)(?=\s|$)/gi, ' ');
  // Quita "la", "el", "mi"... del comienzo: "pagué la tarjeta" → "tarjeta"
  return n.replace(/\s+/g, ' ').trim().replace(/^(la|el|los|las|un|una|mi|mis)\s+/i, '').slice(0, 60) || 'Pago';
}
function clasificar(n) {
  const t = simple(n);
  if (Object.hasOwn(S.mem, t) && CATS[S.mem[t]]) return S.mem[t];
  const u = S.cats.find(c => t.includes(simple(c.n)) || (c.k && new RegExp(`\\b(${c.k})`).test(t)));
  if (u) return u.id;
  return Object.keys(PALABRAS).find(c => new RegExp(`\\b(${PALABRAS[c]})s?\\b`).test(t)) || 'otros';
}

const DATOS = [
  'Gastar $5.000 todos los días son unos $150.000 al mes.',
  'Apartar $100.000 cada quincena son $2.400.000 en un año.',
  'Aparta el ahorro el día que te pagan, no con lo que sobre al final.',
  'Antes de una compra que no tenías planeada, espera 24 horas. Muchas ganas se pasan.',
  'Pagar solo el mínimo de la tarjeta alarga la deuda y suma intereses.',
  'Al comparar créditos, mira la tasa y también el total que vas a pagar.',
  'Revisa tus suscripciones: una de $20.000 al mes son $240.000 al año.',
  'Si te llega plata extra, decide para qué es antes de gastarla.',
  'Separar el fondo de imprevistos del ahorro evita que una urgencia dañe tu meta.',
  'Hacer mercado con lista ayuda a no comprar de más.'
];
function consejos() {
  const r = resumen(), l = [], add = (tono, t, x) => l.push([tono, t, x]), hay = !!S.q[r.k];
  vencidos().forEach(c => add('mal', `${c.n} está vencido`, `${cuando(vence(c).dias)}. Págalo pronto para evitar más intereses, o márcalo si ya lo pagaste.`));
  creditos().filter(activa).forEach(c => { const v = vence(c).dias; if (v >= 0 && v <= 3) add('ojo', `${c.n}: ${cuando(v).toLowerCase()}`, `Ten listos ${pesos(c.m)}.`); });
  const fijo = suma(S.cuentas.filter(activa), c => c.m) + S.comida + S.pasajes;
  if (fijo > S.mes) add('mal', 'Tus gastos superan tu sueldo', `Te faltan ${pesos(fijo - S.mes)} al mes. Empieza por el gasto más grande que puedas bajar.`);
  if (r.uso > 100) add('mal', 'Se acabó la plata del día a día', `Te pasaste por ${pesos(-r.disp)}. Gasta solo en lo necesario hasta el próximo sueldo.`);
  else if (r.uso > r.avance + 10) add('ojo', 'Vas más rápido que la quincena', `Llevas el ${Math.round(r.uso)}% de la plata y va el ${Math.round(r.avance)}% de los días. Te quedan ${pesos(r.disp)} libres hasta el ${r.fin}.`);
  if (hay && !r.x.ok) {
    const sp = separado(r.x), f = (sp.ahorro ? 0 : r.x.plan.ahorro) + (sp.imprev ? 0 : r.x.plan.imprev);
    add('ojo', sp.ahorro ? 'Falta apartar tus imprevistos' : 'Falta apartar tu ahorro', `Pasa ${pesos(f)} a otra cuenta o bolsillo antes de gastarlos.`);
  }
  if (hay && r.uso <= r.avance - 10) add('bien', '¡Vas ganando!', `Va el ${Math.round(r.avance)}% de la quincena y solo has usado el ${Math.round(r.uso)}% de la plata.`);
  else if (hay && r.uso <= r.avance + 10) add('bien', 'Vas a buen ritmo', `Has usado el ${Math.round(r.uso)}% de la plata y va el ${Math.round(r.avance)}% de la quincena.`);
  const cuotas = suma(creditos().filter(activa), c => c.m), peso = S.mes ? Math.round(cuotas / S.mes * 100) : 0;
  if (peso > 30) add('ojo', `Tus cuotas se llevan el ${peso}% del sueldo`, 'Yo te aviso desde el 30%. Mejor no tomes otro crédito hasta bajar este número.');
  const caro = creditos().filter(c => activa(c) && c.tasa).sort((a, b) => b.tasa - a.tasa)[0];
  if (caro && creditos().filter(activa).length > 1) add('info', `Si abonas extra, empieza por ${caro.n}`, 'Es el que tiene la tasa más alta, así que ahí ahorras más intereses.');
  const top = DIA.map(c => [c, gasto(r.k, [c])]).sort((a, b) => b[1] - a[1])[0];
  if (r.g && top[1] / r.g > .5) add('info', `${CATS[top[0]][0]} es tu gasto más grande`, `Se lleva el ${Math.round(top[1] / r.g * 100)}% de lo que has gastado esta quincena.`);
  // Según lo que contestaste en las preguntas iniciales
  const fugas = S.cats.filter(c => c.k).map(c => [c, gasto(r.k, [c.id])]).filter(x => x[1]);
  if (fugas.length) add(suma(fugas, x => x[1]) > r.x.plan.dia * .25 ? 'ojo' : 'info', '🕳️ Lo que dijiste que se te va', fugas.map(([c, v]) => `${c.e} ${c.n}: ${pesos(v)}`).join(' · ') + ' esta quincena.');
  if (S.perfil.foco === 'meta' && !metasActivas().length) add('info', 'Crea tu primera meta', 'Dijiste que quieres ahorrar para algo específico. En Hoy → 🎯 Tus metas te digo cuánto apartar cada quincena.');
  if (r.x.plan.pide > r.x.plan.meta + 1000) add('ojo', 'No alcanza para todas tus metas', `Esta quincena tus metas pedían ${pesos(r.x.plan.pide)} y después de tus gastos fijos solo alcanzan ${pesos(r.x.plan.meta)}. Mueve una fecha o baja el valor de alguna meta.`);
  const pronto = metasActivas().filter(m => m.f && tieneMeta(m) < m.total && plazo(m)[1] === 'Corto plazo').sort((a, b) => a.f < b.f ? -1 : 1)[0];
  if (pronto) add('info', `⚡ ${pronto.n}: faltan ${pesos(pronto.total - tieneMeta(pronto))}`, `Aparta ${pesos(cuotaMeta(pronto))} por quincena para tenerla el ${pronto.f.split('-').reverse().join('/')}.`);
  if (S.perfil.registro === 'auto' && !leerPref('auto-pago', '') && !leerPref('auto-tarjeta', '')) add('info', 'Arma tus atajos para anotar solo', 'Ve a Ajustes → ⚡ Automatizaciones y sigue los pasos.');
  if (S.perfil.registro === 'voz' && !S.pagos.length) add('info', 'Dicta tus gastos', 'En el cuadro de registro toca 🎤 y di algo como "almuerzo 15 mil".');
  const diario = fijo / 30;
  if (diario) add('info', 'Tu fondo de imprevistos', fondo() > 0 ? `Tienes ${pesos(fondo())}: te alcanza para unos ${Math.floor(fondo() / diario)} días de gastos. Una buena meta es llegar a 90.` : 'Todavía está en cero. Empieza con lo de esta quincena, aunque parezca poco.');
  return l;
}

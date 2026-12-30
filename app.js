const listo = () => { guardar(); pintar(); };
const cuentaDe = id => S.cuentas.find(c => c.id === id);
const parteDe = c => PARTE_CAT[c] || 'gustos';
const conMillones = t => numerosHablados(t).replace(/(\d+(?:[.,]\d+)?)\s*mill[oó]n(?:es)?/gi, (_, n) => String(Math.round(parseFloat(n.replace(',', '.')) * 1e6)));

function abrirGuia() {
  const de = id => { const c = cuentaDe(id); return { m: c?.m || 0, d: c?.d || 0, q: c?.q || 0 }; };
  const pf = S.perfil || {};
  W = { i: 0, d: { foco: pf.foco || '', fugas: [...(pf.fugas || [])], registro: pf.registro || '', mes: S.mes, comida: S.comida, pasajes: S.pasajes, modo: S.modo, meta: (m => ({ n: m?.n || '', total: m?.total || 0, f: m?.f || '' }))(metasActivas()[0]), arriendo: de('arriendo'), servicios: de('servicios'), otros: de('otros') } };
}
function cerrarGuia() {
  const d = W.d;
  Object.assign(S, { mes: d.mes, comida: d.comida, pasajes: d.pasajes, modo: d.modo, perfil: { foco: d.foco, fugas: d.fugas, registro: d.registro } });
  // La meta de las preguntas iniciales es tu primera meta
  const m1 = metasActivas()[0];
  if (d.meta.total && m1) Object.assign(m1, { n: d.meta.n || m1.n, total: d.meta.total, e: emo(d.meta.n || m1.n, '🎯'), f: d.meta.f || '', ini: m1.ini || actual() });
  else if (d.meta.total) S.metas.push({ id: uid(), n: d.meta.n || 'Mi meta', e: emo(d.meta.n, '🎯'), total: d.meta.total, f: d.meta.f || '', ya: 0, ap: 0, ini: actual() });
  // Crea las categorías de lo que dijiste que se te va la plata
  d.fugas.forEach(f => {
    const [n, e, p, col, k] = FUGAS[f];
    if (!Object.values(CATS).some(c => simple(c[0]) === simple(n))) S.cats.push({ id: 'u_' + uid(), n, e, col, p, k });
  });
  cargarCats();
  if (W.solo) { W = null; vista = 'hoy'; listo(); scrollTo(0, 0); return toast('✨ Listo, Rinde ya está a tu medida'); }
  for (const [id, n] of Object.entries(NOMBRES)) {
    const c = cuentaDe(id);
    if (!d[id].m) S.cuentas = S.cuentas.filter(x => x.id !== id);
    else if (c) Object.assign(c, d[id]);
    else {
      const nueva = { id, t: 'r', n, ...d[id], faltan: 0, total: 0, tasa: 0, pag: {} };
      marcarViejas(nueva); S.cuentas.push(nueva);
    }
  }
  W = null; vista = 'hoy'; recalcular(); listo(); scrollTo(0, 0); atender();
  // Si pusiste meta con fecha, te digo de una cuánto se aparta
  const mf = d.meta.total && d.meta.f && metasActivas().find(x => x.f === d.meta.f && x.total === d.meta.total);
  if (mf) { const c = cuotaMeta(mf) || metasDe(actual())[mf.id]; if (c) toast(`🎯 ${mf.n}: se apartan ${pesos(c)} cada quincena, solos`); }
}

// Lee el nombre y el valor de un gasto. "forz" trae el valor y la categoría del cuadro de registro.
function leerGasto(t, forz = {}) {
  const texto = conMillones(t), m = forz.m || leerMonto(texto);
  let n = forz.m && !/\d/.test(t) ? String(t).trim() : leerNombre(texto);
  if ((!n || n === 'Pago') && forz.c) n = CATS[forz.c][0];
  if (n === 'Pago') n = '';
  n = String(n || '').replace(/[\s\-–:$,.]+$/, '').trim();
  return { m, n: (n || 'Gasto').slice(0, 60) };
}
// Palabras que indican que te devolvieron plata (no es un gasto)
const DEVOLUCION = /devoluci|devolvi|reembols|reverso|reversi|reintegr|cashback|cash back|anulaci/i;
function registrar(t, forz = {}) {
  const { m, n } = leerGasto(t, forz), k = actual();
  if (!m) return toast('Escribe cuánto fue. Ejemplo: almuerzo 15 mil');
  // "Le presté 50 mil a Juan" / "le debo 30 mil a Ana": va a Plata prestada
  const pl = !forz.c && leerPrestamo(t, forz.m);
  if (pl) {
    const p = prestar({ ...pl, cobrar: sumar(hoyF(), 15) });
    vista = 'hoy'; hoja = null; R = { ...R, n: '', m: '', cat: null }; listo();
    return toast(p.tipo === 'me' ? `🤝 ${p.quien} te debe ${pesos(p.m)}. Te recuerdo cobrar en 15 días` : `🧾 Le debes ${pesos(p.m)} a ${p.quien}. Te recuerdo pagar en 15 días`);
  }
  // Una devolución entra como ingreso a Gustos, también si llega por un atajo del banco
  if (!forz.c && DEVOLUCION.test(t)) {
    const { x } = sumarIngreso({ n: n[0].toUpperCase() + n.slice(1), m, f: hoyF(), k, t: 'f_devol', dest: 'gustos' });
    vista = 'hoy'; hoja = null; R = { ...R, n: '', m: '', cat: null }; listo();
    return toast(x ? `↩️ Devolución de ${pesos(m)}: la sumé a tus Gustos` : `↩️ Guardé la devolución de ${pesos(m)}. Se suma cuando registres el sueldo`);
  }
  const cu = !forz.c && S.cuentas.find(c => activa(c) && simple(n).includes(simple(c.n)) && vence(c).dias <= 20);
  let c;
  if (cu) { pagarCuenta(cu, m); c = cu.t === 'c' ? 'creditos' : 'recibos'; }
  else {
    c = forz.c || clasificar(n);
    if (forz.c && n !== CATS[forz.c][0] && clasificar(n) !== forz.c) S.mem[simple(n)] = forz.c;
    S.pagos.push({ id: uid(), n, m, c, f: hoyF(), ...(METODOS[forz.mp] ? { mp: forz.mp } : {}) });
  }
  vista = 'hoy'; hoja = null; R = { ...R, n: '', m: '', cat: null };
  // Si la parte de donde sale el pago queda en negativo, pregunto de dónde sacar lo que falta
  const p = parteDe(c), mira = !cu && S.q[k] && (DIA.includes(c) || IMPREV.includes(c));
  const q = mira ? (p === 'imprev' ? tengo().imprev : queda(k, p)) : 0;
  cubrir = q < 0 ? { p, falta: Math.round(-q), n } : null;
  listo();
  if (cubrir) { scrollTo(0, 0); return toast(`⚠️ Anotado. En ${PARTE[p][0]} faltan ${pesos(-q)}: dime de dónde los saco`); }
  toast(`${ecat(c)} ${n}: ${pesos(m)} en ${CATS[c][0]}`);
}
function recibir(k, s, previo = 0) {
  if (!s) return toast('Escribe cuánto te llegó');
  vista = 'hoy';
  if (S.q[k]?.s === s) { pintar(); return toast('Ese sueldo ya estaba registrado'); }
  const viejo = S.q[k];
  S.q[k] = { s, ok: false, plan: planear(s, k), ...(viejo?.mas ? { mas: viejo.mas } : {}), ...(k > quin(hoyF()) && k === quinPago() ? { desde: viejo?.desde || hoyF() } : viejo?.desde ? { desde: viejo.desde } : {}) };
  extras(S.q[k], k);
  if (previo) S.pagos.push({ id: uid(), n: 'Gastos anteriores', m: previo, c: 'otros', f: k.slice(0, 8) + (k.endsWith('1') ? '01' : '16'), ini: true });
  listo(); scrollTo(0, 0);
  toast(k === actual() ? `💵 Registré ${pesos(s)}. Ahora sepáralo` : `💵 ${pesos(s)} quedan para la próxima quincena`);
}

let pendiente = null;
function atender() {
  const h = pendiente; if (!h || !S.mes) return;
  pendiente = null;
  if (h[1] === 'pago') return registrar(h[2]);
  // ¿Puedo? e ingreso usan la hoja de anotar (la que abre el botón ＋)
  if (h[1] === 'ingreso') { vista = 'hoy'; R = { ...R, tipo: 'ingreso', n: h[2], m: '' }; hoja = { tipo: 'registro', anim: true }; pintar(); return ingreso(); }
  if (h[1] === 'puedo') { vista = 'hoy'; R = { ...R, tipo: 'gasto', n: h[2], m: '', cat: null }; hoja = { tipo: 'registro', anim: true }; pintar(); return puedo(); }
  const d = new Date(hoyF() + 'T12:00'); d.setDate(d.getDate() + 4);
  recibir(quin(fecha(d)), leerMonto(conMillones(h[2])));
}
function leerEnlace() {
  const h = location.hash.match(/^#(pago|sueldo|tarjeta|ingreso|puedo|abrir)=([\s\S]+)$/); if (!h) return;
  // Accesos rápidos del ícono en Android (#abrir=gasto, ingreso, puedo o calendario)
  if (h[1] === 'abrir') { history.replaceState(null, '', location.pathname); return S.mes && abrirAcceso(h[2]); }
  try { h[2] = decodeURIComponent(h[2]); } catch {}
  if (!PRUEBA) guardarPref('auto-' + h[1], hoyF());
  if (h[1] === 'tarjeta') h[1] = 'pago';
  history.replaceState(null, '', location.pathname);
  pendiente = h; atender();
}

function calendario(c) {
  const v = vence(c), dia = Math.min(28, c.d), f = (v.mes + '-' + dd(dia)).replace(/-/g, '');
  const n = c.n.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ');
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rinde//ES', 'BEGIN:VEVENT', `UID:${c.id}@rinde`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${f}`,
    `RRULE:FREQ=MONTHLY;BYMONTHDAY=${dia};COUNT=${c.faltan}`, `SUMMARY:Pagar ${n}: ${pesos(c.m)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pago en 3 días', 'TRIGGER:-P2DT15H', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pago hoy', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })), a = document.createElement('a');
  a.href = url; a.download = 'recordatorio.ics'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast('🔔 Abre el archivo y agrégalo a tu calendario');
}

function puedo() {
  const g = leerGasto($('pago').value, { m: num($('rm')?.value || ''), c: R.cat }), m = g.m;
  if (!m) return toast('Escribe también el precio: tenis 180 mil');
  const n = simple(g.n), c = R.cat || clasificar(n), k = actual(), t = tengo(), r = resumen();
  let nombre, libre, total = 0;
  const mt = metasActivas().find(x => n.includes(simple(x.n)));
  if (mt) { nombre = `tu meta ${mt.n}`; libre = tieneMeta(mt) + libreMetas(); }
  else if (IMPREV.includes(c)) { nombre = 'Imprevistos'; libre = t.imprev; }
  else if (c === 'recibos') { nombre = 'Recibos'; libre = t.rec; }
  else if (c === 'creditos') { nombre = 'Créditos'; libre = t.cred; }
  else if (c === 'ahorro') { nombre = 'Ahorro'; libre = ahorrado(); }
  else { const p = parteDe(c); nombre = PARTE[p][0]; libre = queda(k, p); total = dividir(quincena(k))[p]; }
  libre = Math.max(0, libre);
  const icono = emo(nombre), a = r.x.plan.ahorro;
  let tono, x;
  if (m <= libre) {
    const justo = total && libre - m < total * .3;
    tono = justo ? 'ojo' : 'bien';
    x = `${justo ? '⚠️ Alcanza, pero quedas justo' : '✅ Sí, tranquilo'}. En ${icono} ${nombre} tienes ${pesos(libre)} y te quedarían ${pesos(libre - m)}${total ? ` hasta el ${r.fin}` : ''}.`;
  } else {
    const falta = m - libre, q = a && nombre !== 'Ahorro' ? Math.ceil(falta / a) : 0;
    tono = 'mal';
    x = `🔴 Mejor espera. En ${icono} ${nombre} tienes ${pesos(libre)} y te faltan ${pesos(falta)}.${q ? ` Si los sacas del ahorro, te atrasas ${q} ${q === 1 ? 'quincena' : 'quincenas'}.` : ''}`;
  }
  $('resp').innerHTML = `<div class="${tono}" style="border-radius:12px;padding:12px">${S.q[k] ? '' : 'Según tu plan, cuando te paguen: '}${x}</div>`;
}

// Pasa plata de una parte a otra en la quincena actual
function moverPlata(de, a, m) {
  const x = S.q[actual()], d = dividir(x);
  x.mov = { comida: d.comida, pasajes: d.pasajes };
  const cambia = (id, v) => {
    if (id === 'ahorro' || id === 'imprev') return x.plan[id] += v;
    x.plan.dia += v;
    if (id !== 'gustos') x.mov[id] += v;
  };
  cambia(de, -m); cambia(a, m);
}
function pasar() {
  const de = $('mde').value, a = $('ma').value, m = num($('mm').value), x = S.q[actual()];
  if (!x || !m) return toast('Escribe cuánto quieres mover');
  if (de === a) return toast('Elige dos partes distintas');
  const libre = libreDe(de);
  if (m > libre) return toast(`En ${PARTE[de][0]} solo hay ${pesos(libre)} para mover`);
  moverPlata(de, a, m);
  listo(); toast(`🎚️ Pasaste ${pesos(m)} de ${PARTE[de][0]} a ${PARTE[a][0]}. Muévelos también en tu cuenta`);
}
// Suma un ingreso a su quincena según a dónde va (repartir, ahorro, gustos o imprevistos)
function sumarIngreso(o) {
  const [pa, pi] = MODOS[S.modo].slice(2), r = { ahorro: 0, imprev: 0, gustos: 0 };
  if (o.dest === 'repartir') { r.ahorro = Math.floor(o.m * pa / 100); r.imprev = Math.floor(o.m * pi / 100); r.gustos = o.m - r.ahorro - r.imprev; }
  else r[o.dest] = o.m;
  S.ing.push({ id: uid(), n: o.n, m: o.m, f: o.f, k: o.k, t: o.t, r });
  const x = S.q[o.k];
  if (x) { x.plan.ahorro += r.ahorro; x.plan.imprev += r.imprev; x.plan.dia += r.gustos; }
  return { x, r };
}
function ingreso() {
  const t0 = $('ing').value, rm = num($('rm')?.value || ''), t = conMillones(t0), m = rm || leerMonto(t);
  if (!m) return toast('Escribe cuánto te entró. Ejemplo: venta 80 mil');
  let n = (rm && !/\d/.test(t0) ? t0.trim() : leerNombre(t)).replace(/^(me )?(entr[oó]|lleg[oó]|recib[ií]|ingreso)\s*/i, '');
  const fu = FUENTES[R.fuente] ? R.fuente : 'f_otro';
  n = n && n !== 'Pago' ? n[0].toUpperCase() + n.slice(1, 60) : fu === 'f_otro' ? 'Otro ingreso' : FUENTES[fu][0];
  let rep = '';
  if (R.rep) {
    const d = num($('rdia')?.value || '') || Number(hoyF().slice(8));
    if (d < 1 || d > 31) return toast('Escribe el día en que te llega, del 1 al 31');
    S.recur.push({ id: uid(), n, m, t: fu, dest: destIng, d, fr: R.fr, ult: hoyF() });
    rep = R.fr === 'mes' ? ` Lo anoto solo cada día ${d}.` : ' Lo anoto solo cada quincena.';
  }
  const { x, r } = sumarIngreso({ n, m, f: hoyF(), k: actual(), t: fu, dest: destIng });
  R = { ...R, n: '', m: '', rep: false, dia: '' }; hoja = null;
  listo();
  toast((x ? `💰 Sumé ${pesos(m)} a esta quincena${r.ahorro ? '. Pasa lo del ahorro a tu cuenta' : ''}.` : `💰 Guardé ${pesos(m)}. Se suma cuando registres el sueldo.`) + rep);
}
// Ingresos que se repiten: ¿le toca a esta fecha?
function esDiaRec(r, f) {
  const dia = Number(f.slice(8)), fin = ultimo(f.slice(0, 7));
  if (dia === Math.min(r.d, fin)) return true;
  return r.fr === 'quin' && dia === Math.min(r.d <= 15 ? r.d + 15 : r.d - 15, fin);
}
// Anota solos los ingresos que se repiten y que ya llegaron desde la última vez
function aplicarRecurrentes() {
  let n = 0;
  const h = hoyF();
  S.recur.forEach(r => {
    for (let f = sumar(r.ult, 1), i = 0; f <= h && i < 400; f = sumar(f, 1), i++)
      if (esDiaRec(r, f)) { sumarIngreso({ n: r.n, m: r.m, f, k: quin(f), t: r.t, dest: r.dest }); n++; }
    if (r.ult < h) r.ult = h;
  });
  if (n) toast(`🔁 Anoté solo ${n === 1 ? 'un ingreso que se repite' : `${n} ingresos que se repiten`}`);
  return n;
}
function transferir() {
  const t0 = $('pago').value, rm = num($('rm')?.value || ''), t = conMillones(t0), m = rm || leerMonto(t);
  if (!m) return toast('Escribe cuánto pasaste');
  const n = (rm && !/\d/.test(t0) ? t0.trim() : leerNombre(t)).replace(/^Pago$/, '') || 'A otra cuenta mía';
  S.trans.push({ id: uid(), n: n.slice(0, 60), m, f: hoyF() });
  R = { ...R, n: '', m: '', tr: false }; hoja = null;
  listo(); toast(`↔️ Anotado: ${pesos(m)} entre tus cuentas. No cuenta como gasto`);
}
function dictar() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast('🎤 Aquí no puedo escuchar. Toca el micrófono del teclado del iPhone y dilo');
  const rec = new SR(), b = document.querySelector('[data-a="dictar"]');
  rec.lang = 'es-CO'; rec.interimResults = false; rec.maxAlternatives = 1;
  b?.classList.add('oyendo'); toast('🎤 Te escucho… di por ejemplo "almuerzo 15 mil"');
  rec.onresult = e => {
    const t = e.results[0][0].transcript, campo = $(R.tipo === 'gasto' ? 'pago' : 'ing'), m = leerMonto(conMillones(t));
    R.n = t; if (campo) campo.value = t;
    if (m) { R.m = miles(m); if ($('rm')) $('rm').value = R.m; }
    if (R.tipo === 'gasto' && !R.cat) marcarTiles('rcat', clasificar(leerGasto(t).n), true);
    toast(`🎤 "${t}"${m ? '' : '. No oí el valor, escríbelo'}`);
  };
  rec.onerror = e => toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? '🎤 Dale permiso al micrófono en Safari (o usa el micrófono del teclado)' : '🎤 No te entendí, intenta otra vez');
  rec.onend = () => b?.classList.remove('oyendo');
  try { rec.start(); } catch { b?.classList.remove('oyendo'); }
}
function cerrar(destino) {
  const k = porCerrar(); if (!k) return;
  const x = S.q[k], hoy = S.q[actual()], sobra = Math.round(x.plan.dia - gasto(k, DIA));
  if (sobra > 0 && destino !== 'nada') {
    x.plan.dia -= sobra;
    hoy.mas ??= { ahorro: 0, gustos: 0 };
    hoy.mas[destino] += sobra;
    if (destino === 'ahorro') hoy.plan.ahorro += sobra; else hoy.plan.dia += sobra;
    toast(destino === 'ahorro' ? `🐷 ${pesos(sobra)} van para tu ahorro. Pásalos también en tu cuenta` : `🎉 Sumé ${pesos(sobra)} a tus gustos`);
  }
  x.fin = true; listo();
}

Object.assign(ACC, {
  ver(v) { hoja = null; vista = v; pintar(); scrollTo(0, 0); },
  guia() { abrirGuia(); pintar(); scrollTo(0, 0); },
  perfil() { hoja = null; abrirGuia(); W.solo = 3; pintar(); scrollTo(0, 0); },
  modo(v) { W.d.modo = v; pintar(); },
  atras() { if (W.i) W.i--; else W = null; pintar(); },
  sigue() {
    const [c, , , , tipo] = PASOS[W.i], m = $('gm') ? num($('gm').value) : 0;
    if (tipo === 'm') W.d[c] = m;
    if (tipo === 'md') {
      const d = num($('gd').value);
      if (m && (d < 1 || d > 31)) return toast('Escribe el día de pago, del 1 al 31');
      W.d[c] = { m, d, q: Number($('gq').value) || 0 };
    }
    if (tipo === 'meta') {
      const f = $('gf')?.value || '';
      if (m && f && f <= hoyF()) return toast('La fecha tiene que ser después de hoy');
      if (m && !f && !confirm('No le pusiste fecha a tu meta. Sin fecha no puedo calcular cuánto apartar cada quincena.\n\n¿Seguir sin fecha? (Puedes ponérsela después)')) return;
      W.d.meta = { n: $('gn').value.trim(), total: m, f };
    }
    if (tipo === 'una' && !W.d[c]) return toast('Elige una opción 👆');
    if (c === 'mes' && !m) return toast('Escribe cuánto ganas al mes');
    if (++W.i >= (W.solo || PASOS.length)) return cerrarGuia();
    pintar(); scrollTo(0, 0);
  },
  puedo, pasar, cerrar, ingreso, transferir, dictar,
  gplazo(v) { $('gf').value = sumarMeses(hoyF(), Number(v)); marcarTiles('gplazo', v); $('gc_b').hidden = true; $('gprev').innerHTML = previaGuia(); },
  gnose() { if (!num($('gm').value)) { toast('Primero escribe cuánto necesitas'); return $('gm').focus(); } $('gc_b').hidden = false; marcarTiles('gplazo', ''); $('gc').focus(); },
  gsug(v) { $('gc').value = miles(Number(v)); $('gc').dispatchEvent(new Event('input', { bubbles: true })); marcarTiles('gsug', v); },
  gop(v) {
    const [c, , , , tipo] = PASOS[W.i];
    if (tipo === 'una') W.d[c] = v;
    else {
      const l = W.d[c];
      if (l.includes(v)) l.splice(l.indexOf(v), 1);
      else if (l.length >= 3) return toast('Máximo 3. Quita una para escoger otra');
      else l.push(v);
    }
    pintar();
  },
  abrirAbono(v) { abonando = v || null; pintar(); if (v) $('abm')?.focus(); },
  abonar(v) {
    const m = S.metas.find(x => x.id === v), a = num($('abm').value), libre = libreMetas(); if (!m) return;
    if (!a) return toast('Escribe cuánto quieres abonar');
    if (a > libre) return toast(libre ? `Solo tienes ${pesos(libre)} de ahorro sin asignar` : 'No tienes ahorro sin asignar. Primero marca tu ahorro en "Separa así tu plata"');
    m.ap += Math.min(a, m.total - tieneMeta(m)); abonando = null; recalcular(true); listo();
    toast(tieneMeta(m) >= m.total ? `🎉 ¡Completaste ${m.n}!` : `🎯 Abonaste ${pesos(a)} a ${m.n}`);
  },
  repartirMetas() {
    let libre = libreMetas(); const act = metasActivas().filter(m => tieneMeta(m) < m.total).sort((a, b) => (a.f || '9') < (b.f || '9') ? -1 : 1), antes = libre;
    // Primero lo que le toca a cada meta por quincena (la más cercana primero), luego lo que sobre en orden
    act.filter(m => m.f).forEach(m => { const v = Math.min(libre, cuotaMeta(m)); m.ap += v; libre -= v; });
    act.forEach(m => { const v = Math.min(libre, m.total - tieneMeta(m)); m.ap += v; libre -= v; });
    abonando = null; recalcular(true); listo(); toast(antes - libre ? `⚡ Repartí ${pesos(antes - libre)} entre tus metas` : 'Tus metas ya están completas');
  },
  mplazo(v) { $('mt_f').value = Number(v) ? sumarMeses(hoyF(), Number(v)) : ''; marcarTiles('mplazo', v); if ($('mt_c_b')) $('mt_c_b').hidden = true; $('mt_prev').innerHTML = previaMeta(metaEdit ? S.metas.find(m => m.id === metaEdit) : null); },
  mnose() { const b = $('mt_c_b'); if (!b) return toast('Para un apartado pon la fecha en que hay que pagarlo'); b.hidden = false; marcarTiles('mplazo', ''); $('mt_c').focus(); },
  msug(v) { $('mt_c').value = miles(Number(v)); $('mt_c').dispatchEvent(new Event('input', { bubbles: true })); marcarTiles('msug', v); },
  mtipo(v) { const e = metaEdit && S.metas.find(x => x.id === metaEdit); if (e) e.pago = v === 'pago'; else MT.pago = v === 'pago'; pintar(); $('dMeta')?.scrollIntoView({ block: 'start' }); },
  guardarMeta() {
    const n = $('mt_n').value.trim(), total = num($('mt_v').value), f = $('mt_f').value, ya = num($('mt_ya').value);
    const e0 = S.metas.find(x => x.id === metaEdit), pago = e0 ? !!e0.pago : MT.pago;
    const ritmo = $('mt_ritmo')?.value || 'q', cada = pago ? Number($('mt_cada')?.value || 0) : 0;
    if (!n || !total) return toast(pago ? 'Escribe para qué gasto es y cuánto calculas que vale' : 'Escribe para qué es la meta y cuánto cuesta');
    if (pago && !f) return toast('Ponle la fecha en que hay que pagarlo');
    if (f && f <= hoyF()) return toast('La fecha tiene que ser después de hoy');
    const m = e0, extra = { pago: pago || undefined, cada: cada || undefined, ritmo: ritmo === 'q' ? undefined : ritmo };
    if (m) Object.assign(m, { n, total, f, ya, e: emo(n, pago ? '📆' : '🎯'), ...extra, ini: m.ini || actual() });
    else S.metas.push({ id: uid(), n, e: emo(n, pago ? '📆' : '🎯'), total, f, ya, ap: 0, ini: actual(), ...extra });
    S.metas.forEach(x => Object.keys(x).forEach(k => x[k] === undefined && delete x[k]));
    metaEdit = null; MT.pago = false; recalcular(true); listo();
    const nueva = m || S.metas[S.metas.length - 1], c = cuotaMeta(nueva);
    toast(`🎯 ${n}: ${c ? `se apartan ${pesos(c)} solos esta quincena` : nueva.f ? 'meta guardada' : 'meta guardada. Ponle fecha para que se aparte sola'}`);
  },
  editMeta(v) { metaEdit = v || null; pintar(); if (v) $('dMeta')?.scrollIntoView({ block: 'center' }); },
  quitaMeta(v) {
    const m = S.metas.find(x => x.id === v); if (!m || !confirm(`¿Borrar la meta ${m.n}?${m.ap && !m.hecha ? `\n\nLos ${pesos(m.ap)} que le abonaste vuelven a tu ahorro sin asignar.` : ''}`)) return;
    S.metas = S.metas.filter(x => x !== m); recalcular(true); listo();
  },
  // Pago apartado (SOAT, impuesto): lo registra y, si se repite, lo deja listo para el próximo
  metaPagada(v) {
    const m = S.metas.find(x => x.id === v); if (!m) return;
    const tiene = sepMeta(m) + m.ap, txt = prompt(`¿Cuánto pagaste de ${m.n}?`, String(m.total)); if (txt === null) return;
    const valor = num(txt); if (!valor) return toast('Escribe cuánto pagaste');
    const sep = Math.min(sepMeta(m), valor), ap = Math.min(m.ap, valor - sep), resto = valor - sep - ap;
    if (sep) S.pagos.push({ id: uid(), n: m.n, m: sep, c: 'metas', f: hoyF() });
    if (ap) S.pagos.push({ id: uid(), n: `${m.n} (del ahorro)`, m: ap, c: 'ahorro', f: hoyF() });
    if (resto > 0) S.pagos.push({ id: uid(), n: `${m.n} (lo que faltó)`, m: resto, c: 'otros', f: hoyF() });
    if (m.cada) {
      const d = new Date(m.f + 'T12:00'); d.setMonth(d.getMonth() + m.cada);
      Object.assign(m, { f: fecha(d), ya: 0, ap: 0, desde: mover(actual(), 1), ini: mover(actual(), 1), total: Math.max(m.total, valor) });
      recalcular(true); listo(); toast(`✅ ${m.n} pagado. 🔁 El próximo es el ${fecha2(m.f)}: empiezo a apartar desde la próxima quincena`);
    } else { m.hecha = hoyF(); m.ap = 0; recalcular(true); listo(); toast(`✅ ${m.n} pagado${resto > 0 ? `. Faltaron ${pesos(resto)} y los anoté en Otros` : ''}`); }
    if (tiene > valor) toast(`✅ ${m.n} pagado. Te sobraron ${pesos(tiene - valor)} de lo apartado`);
  },
  metaUsada(v) {
    const m = S.metas.find(x => x.id === v); if (!m) return;
    if (!confirm(`🎉 ¿Ya usaste la plata de ${m.n}?\n\nSaco ${pesos(sepMeta(m) + m.ap)} de lo que tenías separado${m.ya ? ` (lo que tenías por fuera, ${pesos(m.ya)}, no lo toco)` : ''}.`)) return;
    const sep = sepMeta(m);
    if (sep) S.pagos.push({ id: uid(), n: `Meta: ${m.n}`, m: sep, c: 'metas', f: hoyF() });
    if (m.ap) S.pagos.push({ id: uid(), n: `Meta: ${m.n} (del ahorro)`, m: m.ap, c: 'ahorro', f: hoyF() });
    m.hecha = hoyF(); m.ap = 0; recalcular(true); listo(); toast(`🏆 ¡Meta cumplida: ${m.n}!`);
  },
  tocaSep(v) {
    const k = actual(), x = S.q[k], f = listaSeparar(quincena(k), k).find(f => f[0] === v); if (!f) return;
    const e = f[4] || emo(f[1]);
    if (x && !separado(x)[v]) {
      const ultima = listaSeparar(x, k).filter(g => !separado(x)[g[0]]).length === 1;
      sepInfo = ultima ? '🎉 ¡Separaste toda tu quincena! Así sí rinde.' : `✅ ${e} ${f[1]}: ${pesos(f[2])} separado`; marcarSep(v, true);
      setTimeout(() => { sepInfo = ''; }, 0);
      return toast(`✅ ${f[1]} separado`);
    }
    sepInfo = `${e} ${f[1]}: ${pesos(f[2])}${x ? ' · ya separado (para desmarcar usa ✏️ en la lista)' : ''}`; pintar(); sepInfo = '';
  },
  corregirSueldo() {
    const k = actual(), x = S.q[k]; if (!x) return;
    const v = prompt(`¿Cuánto te llegó de verdad esta quincena?\n\nAhora dice ${pesos(x.s)}.`, miles(x.s));
    if (v === null) return;
    const s = num(v); if (!s) return toast('Escribe cuánto te llegó');
    if (s === x.s) return;
    // Cambia el sueldo sin borrar lo que ya separaste ni la plata que moviste
    x.s = s; recalcular(true); listo(); toast(`💵 Sueldo corregido: ${pesos(s)}. Revisa lo que falta separar`);
  },
  rmp(v) { R.mp = R.mp === v ? '' : v; guardarPref('mp', R.mp); marcarTiles('rmp', R.mp); },
  rfr(v) { R.fr = v; pintar(); },
  quitaTrans(v) { if (!confirm('¿Borrar este movimiento?')) return; S.trans = S.trans.filter(x => x.id !== v); listo(); },
  async copiarTxt(v) {
    try { await navigator.clipboard.writeText(v); toast('📋 Copiado. Pégalo en el atajo'); }
    catch { prompt('Copia este enlace:', v); }
  },
  rtipo(v) { R.tipo = v; pintar(); },
  rcat(v) { R.cat = R.cat === v ? null : v; marcarTiles('rcat', R.cat); },
  rfuente(v) { R.fuente = v; marcarTiles('rfuente', v); },
  nuevaCat(v) { const deHoja = !!hoja; hoja = null; NC = { tipo: v, n: '', e: v === 'gasto' ? '🏷️' : '💰', col: '#7b55c9', p: 'gustos', de: vista, hoja: deHoja }; vista = 'nueva'; pintar(); scrollTo(0, 0); },
  volverReg() { const h = NC?.hoja; vista = NC?.de || 'hoy'; NC = null; if (h) hoja = { tipo: 'registro', anim: true }; pintar(); scrollTo(0, 0); },
  ncico(v) { NC.e = v; marcarTiles('ncico', v); $('ncver').querySelector('.ico').textContent = v; },
  nccol(v) { NC.col = v; marcarTiles('nccol', v); $('ncver').style.setProperty('--cc', v); },
  ncparte(v) { NC.p = v; marcarTiles('ncparte', v); },
  nctab(v) {
    marcarTiles('nctab', v); $('ncb').value = '';
    document.querySelectorAll('.iconos button').forEach(b => b.hidden = v !== 'Todos' && b.dataset.g !== v);
  },
  crearCat() {
    const n = NC.n.replace(/[<>"&]/g, '').trim(), g = NC.tipo === 'gasto';
    if (!n) { $('ncn').focus(); return toast('Escribe el nombre de la categoría'); }
    const lista = g ? Object.values(CATS) : Object.values(FUENTES);
    if (lista.some(x => simple(x[0]) === simple(n))) return toast(`Ya tienes una categoría llamada ${n}`);
    const id = (g ? 'u_' : 'f_u') + uid();
    if (g) { S.cats.push({ id, n, e: NC.e, col: NC.col, p: NC.p }); R.cat = id; R.tipo = 'gasto'; }
    else { S.fuentes.push({ id, n, e: NC.e, col: NC.col }); R.fuente = id; R.tipo = 'ingreso'; }
    vista = NC.de === 'ajustes' ? 'ajustes' : NC.de || 'hoy';
    if (NC.hoja) hoja = { tipo: 'registro', anim: true };
    NC = null; listo(); scrollTo(0, 0);
    toast(`${g ? '🏷️' : '💰'} Categoría ${n} creada`);
  },
  inga(v) {
    destIng = v;
    document.querySelectorAll('[data-a="inga"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    const [pa, pi] = MODOS[S.modo].slice(2);
    $('ingnota').textContent = v === 'repartir' ? `${pa}% ahorro, ${pi}% imprevistos y el resto a gustos` : 'Todo va a esa parte.';
  },
  quitaIngreso(v) {
    const i = S.ing.find(i => i.id === v); if (!i || !confirm(`¿Borrar el ingreso "${i.n}" de ${pesos(i.m)}?`)) return;
    const x = S.q[i.k];
    if (x) { x.plan.ahorro -= i.r.ahorro; x.plan.imprev -= i.r.imprev; x.plan.dia -= i.r.gustos; }
    S.ing = S.ing.filter(y => y !== i); listo();
  },
  desmarcar(v) {
    const f = listaSeparar(quincena(actual()), actual()).find(f => f[0] === v); if (!f) return;
    if (!confirm(`✏️ Ya marcaste "${f[1]}" (${pesos(f[2])}) como separado.\n\n¿Quieres desmarcarlo? Hazlo solo si te equivocaste o si devolviste esa plata.`)) return;
    marcarSep(v, false); toast('Desmarcado. Vuelve a marcarlo cuando lo separes');
  },
  cubrir(v) {
    if (!cubrir) return;
    if (!v) { cubrir = null; pintar(); return toast('Listo, queda en negativo. Puedes mover plata cuando quieras'); }
    const m = Math.min(cubrir.falta, libreDe(v)), p = cubrir.p;
    if (m < 1) return;
    moverPlata(v, p, m); cubrir.falta -= m;
    if (cubrir.falta < 1) cubrir = null;
    listo(); toast(`🎚️ Saqué ${pesos(m)} de ${PARTE[v][0]} para ${PARTE[p][0]}${v === 'ahorro' || v === 'imprev' ? '. Muévelos también en tu cuenta' : ''}`);
  },
  pago() { if (R.div) return pagoCompartido(); registrar($('pago').value, { m: num($('rm')?.value || ''), c: R.cat, mp: R.mp }); },
  sueldo(v) { recibir(v, num($('sueldo').value), $('previo') ? num($('previo').value) : 0); },
  cuenta(v) { const c = cuentaDe(v); if (!c || !confirm(`¿Marcar ${c.n} como pagado por ${pesos(c.m)}?`)) return; pagarCuenta(c); listo(); toast(c.t === 'c' && !c.faltan ? '🎉 ¡Terminaste este crédito!' : '✅ Pago registrado'); },
  credito() {
    const n = $('cn').value.trim(), m = num($('cm').value), total = num($('ct').value), faltan = num($('cf').value), d = num($('cd').value);
    const tasa = parseFloat($('ci').value.replace(',', '.')) || 0;
    if (!n || !m) return toast('Escribe el nombre y el valor de la cuota');
    if (!faltan || faltan > total) return toast('Revisa las cuotas: las que faltan no pueden ser más que el total');
    if (d < 1 || d > 31) return toast('Escribe el día de pago, del 1 al 31');
    if (tasa < 0 || tasa > 200) return toast('Revisa la tasa');
    const c = { id: uid(), t: 'c', n, m, d, q: Number($('cq').value) || 0, total, faltan, tasa, pag: {} };
    marcarViejas(c); S.cuentas.push(c); recalcular(); listo(); toast('💳 Crédito guardado');
  },
  recordar(v) { calendario(cuentaDe(v)); },
  quitaCredito(v) { if (!confirm('¿Quitar este crédito?')) return; S.cuentas = S.cuentas.filter(c => c.id !== v); recalcular(); listo(); },
  quitaPago(v) {
    cerrarDeslices();
    const p = S.pagos.find(p => p.id === v); if (!p || !confirm('¿Borrar este pago?')) return;
    const c = p.cu && cuentaDe(p.cu);
    if (c) { delete c.pag[p.mes]; if (c.t === 'c') c.faltan = Math.min(c.total, c.faltan + 1); }
    S.pagos = S.pagos.filter(x => x !== p); listo();
  },
  async copiar() {
    const t = JSON.stringify(S);
    try { await navigator.clipboard.writeText(t); toast('🔒 Copiado. Guárdalo en Notas'); }
    catch { $('datos').value = t; $('datos').select(); toast('Copia el texto del cuadro'); }
  },
  restaurar() { restaurarDesde($('datos').value); }
});
// Recupera los datos desde un respaldo (texto pegado o archivo)
function restaurarDesde(txt) {
  let d = null;
  try { d = limpiar(JSON.parse(String(txt).trim())); } catch {}
  if (!d) return toast('Ese respaldo no es válido');
  if (!confirm('Esto reemplaza tus datos actuales. ¿Continuar?')) return;
  S = d;
  // Si restauras desde la primera pregunta, salta directo a tus datos
  if (S.mes && W) { W = null; vista = 'hoy'; }
  if (hoja?.tipo === 'restaurar') hoja = null;
  if (!PRUEBA) guardarPref('respaldo', leerPref('respaldo', '') || hoyF());
  listo(); toast('✅ Datos recuperados');
}

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACC[b.dataset.a](b.dataset.v); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  if (e.target.id === 'pago') R.tr ? transferir() : puedo();
  else if (e.target.id === 'ing') ingreso();
  else if (e.target.id === 'rm') R.tipo === 'gasto' ? puedo() : ingreso();
  else if (W) ACC.sigue();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('din')) t.value = t.value ? miles(num(t.value)) : '';
  if (t.id === 'rm') R.m = t.value;
  if (t.id === 'rdia') R.dia = num(t.value) || '';
  if (t.id === 'ing') R.n = t.value;
  if (t.id === 'pago') {
    R.n = t.value;
    // Mientras escribes, resalto la categoría que adivino (si no escogiste una)
    if (!R.cat) marcarTiles('rcat', t.value.trim() ? clasificar(leerGasto(t.value).n) : null, true);
  }
  if (t.id === 'ncn') {
    NC.n = t.value; $('ncnom').textContent = t.value || 'Tu categoría';
    const sug = sugerir(t.value), caja = $('ncsug');
    caja.hidden = !sug.length; caja.querySelector('div').innerHTML = sug.map(x => `<button data-a="ncico" data-v="${x}">${x}</button>`).join('');
  }
  if (t.id === 'ncb') {
    const q = simple(t.value); marcarTiles('nctab', 'Todos');
    document.querySelectorAll('.iconos button').forEach(b => b.hidden = !!q && !b.dataset.k.includes(q));
  }
  if (t.dataset.sim) {
    const caja = t.closest('label');
    caja.querySelector('b').textContent = pesos(Number(t.value));
    caja.nextElementSibling.textContent = textoSim(cuentaDe(t.dataset.sim), Number(t.value));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.pago) {
    const p = S.pagos.find(p => p.id === t.dataset.pago);
    p.c = t.value; S.mem[simple(p.n)] = p.c; listo(); toast(`"${p.n}" irá siempre en ${CATS[p.c][0]}`);
  }
  if (t.id === 'rtr') { R.tr = t.checked; pintar(); }
  if (t.id === 'rrep') { R.rep = t.checked; pintar(); }
  if (t.dataset.cq) {
    const c = cuentaDe(t.dataset.cq); if (!c) return;
    c.q = Number(t.value) || 0; recalcular(); listo(); toast(`✂️ ${c.n}: ${textoModo(c).toLowerCase()}`);
  }
});
// Marca el botón escogido dentro de un grupo sin redibujar la pantalla
function marcarTiles(a, v, adivina = false) {
  document.querySelectorAll(`[data-a="${a}"]`).forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === v); b.classList.toggle('adivina', adivina && b.dataset.v === v); });
}

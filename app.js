const listo = () => { guardar(); pintar(); };
const cuentaDe = id => S.cuentas.find(c => c.id === id);
const parteDe = c => c === 'comida' || c === 'pasajes' ? c : 'gustos';
const conMillones = t => String(t).replace(/(\d+(?:[.,]\d+)?)\s*mill[oó]n(?:es)?/gi, (_, n) => String(Math.round(parseFloat(n.replace(',', '.')) * 1e6)));

function abrirGuia() {
  const de = id => { const c = cuentaDe(id); return { m: c?.m || 0, d: c?.d || 0 }; };
  W = { i: 0, d: { mes: S.mes, comida: S.comida, pasajes: S.pasajes, modo: S.modo, meta: { ...S.meta }, arriendo: de('arriendo'), servicios: de('servicios'), otros: de('otros') } };
}
function cerrarGuia() {
  const d = W.d;
  Object.assign(S, { mes: d.mes, comida: d.comida, pasajes: d.pasajes, modo: d.modo, meta: d.meta });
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
}

function registrar(t) {
  const texto = conMillones(t), m = leerMonto(texto);
  if (!m) return toast('No encontré el precio. Ejemplo: almuerzo 15 mil');
  const n = leerNombre(texto), k = actual();
  const cu = S.cuentas.find(c => activa(c) && simple(n).includes(simple(c.n)) && vence(c).dias <= 20);
  let c;
  if (cu) { pagarCuenta(cu, m); c = cu.t === 'c' ? 'creditos' : 'recibos'; }
  else { c = clasificar(n); S.pagos.push({ id: uid(), n, m, c, f: hoyF() }); }
  vista = 'hoy'; listo();
  const p = parteDe(c), q = DIA.includes(c) && S.q[k] ? queda(k, p) : 0;
  toast(q < 0 ? `⚠️ Anotado, pero te pasaste en ${PARTE[p][0]} por ${pesos(-q)}. Puedes mover plata de otra parte.` : `${emo(CATS[c][0])} ${n}: ${pesos(m)} en ${CATS[c][0]}`);
}
function recibir(k, s, previo = 0) {
  if (!s) return toast('Escribe cuánto te llegó');
  vista = 'hoy';
  if (S.q[k]?.s === s) { pintar(); return toast('Ese sueldo ya estaba registrado'); }
  S.q[k] = { s, ok: false, plan: planear(s) };
  if (previo) S.pagos.push({ id: uid(), n: 'Gastos anteriores', m: previo, c: 'otros', f: k.slice(0, 8) + (k.endsWith('1') ? '01' : '16'), ini: true });
  listo(); scrollTo(0, 0);
  toast(k === actual() ? `💵 Registré ${pesos(s)}. Ahora sepáralo` : `💵 ${pesos(s)} quedan para la próxima quincena`);
}

let pendiente = null;
function atender() {
  const h = pendiente; if (!h || !S.mes) return;
  pendiente = null;
  if (h[1] === 'pago') return registrar(h[2]);
  const d = new Date(); d.setDate(d.getDate() + 4);
  recibir(quin(fecha(d)), leerMonto(h[2]));
}
function leerEnlace() {
  const h = location.hash.match(/^#(pago|sueldo)=([\s\S]+)$/); if (!h) return;
  try { h[2] = decodeURIComponent(h[2]); } catch {}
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
  const texto = conMillones($('pago').value), m = leerMonto(texto);
  if (!m) return toast('Escribe también el precio: tenis 180 mil');
  const n = simple(leerNombre(texto)), c = clasificar(n), k = actual(), t = tengo(), r = resumen();
  let nombre, libre, total = 0;
  if (S.meta.n && n.includes(simple(S.meta.n))) { nombre = 'Ahorro'; libre = ahorrado(); }
  else if (c === 'imprevistos') { nombre = 'Imprevistos'; libre = t.imprev; }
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

function pasar() {
  const de = $('mde').value, a = $('ma').value, m = num($('mm').value), k = actual(), x = S.q[k];
  if (!x || !m) return toast('Escribe cuánto quieres mover');
  if (de === a) return toast('Elige dos partes distintas');
  const libre = Math.max(0, Math.floor(PARTE[de][1] ? queda(k, de) : Math.min(queda(k, de), tengo()[de])));
  if (m > libre) return toast(`En ${PARTE[de][0]} solo hay ${pesos(libre)} para mover`);
  const d = dividir(x);
  x.mov = { comida: d.comida, pasajes: d.pasajes };
  const cambia = (id, v) => {
    if (id === 'ahorro' || id === 'imprev') return x.plan[id] += v;
    x.plan.dia += v;
    if (id !== 'gustos') x.mov[id] += v;
  };
  cambia(de, -m); cambia(a, m);
  listo(); toast(`🎚️ Pasaste ${pesos(m)} de ${PARTE[de][0]} a ${PARTE[a][0]}. Muévelos también en tu cuenta`);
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

const ACC = {
  ver(v) { vista = v; pintar(); scrollTo(0, 0); },
  guia() { abrirGuia(); pintar(); scrollTo(0, 0); },
  modo(v) { W.d.modo = v; pintar(); },
  atras() { if (W.i) W.i--; else W = null; pintar(); },
  sigue() {
    const [c, , , tipo] = PASOS[W.i], m = $('gm') ? num($('gm').value) : 0;
    if (tipo === 'm') W.d[c] = m;
    if (tipo === 'md') {
      const d = num($('gd').value);
      if (m && (d < 1 || d > 31)) return toast('Escribe el día de pago, del 1 al 31');
      W.d[c] = { m, d };
    }
    if (tipo === 'meta') W.d.meta = { n: $('gn').value.trim(), total: m };
    if (c === 'mes' && !m) return toast('Escribe cuánto ganas al mes');
    if (++W.i >= PASOS.length) return cerrarGuia();
    pintar(); scrollTo(0, 0);
  },
  puedo, pasar, cerrar,
  pago() { registrar($('pago').value); },
  sueldo(v) { recibir(v, num($('sueldo').value), $('previo') ? num($('previo').value) : 0); },
  cuenta(v) { const c = cuentaDe(v); if (!c || !confirm(`¿Marcar ${c.n} como pagado por ${pesos(c.m)}?`)) return; pagarCuenta(c); listo(); toast(c.t === 'c' && !c.faltan ? '🎉 ¡Terminaste este crédito!' : '✅ Pago registrado'); },
  credito() {
    const n = $('cn').value.trim(), m = num($('cm').value), total = num($('ct').value), faltan = num($('cf').value), d = num($('cd').value);
    const tasa = parseFloat($('ci').value.replace(',', '.')) || 0;
    if (!n || !m) return toast('Escribe el nombre y el valor de la cuota');
    if (!faltan || faltan > total) return toast('Revisa las cuotas: las que faltan no pueden ser más que el total');
    if (d < 1 || d > 31) return toast('Escribe el día de pago, del 1 al 31');
    if (tasa < 0 || tasa > 200) return toast('Revisa la tasa');
    const c = { id: uid(), t: 'c', n, m, d, total, faltan, tasa, pag: {} };
    marcarViejas(c); S.cuentas.push(c); recalcular(); listo(); toast('💳 Crédito guardado');
  },
  recordar(v) { calendario(cuentaDe(v)); },
  quitaCredito(v) { if (!confirm('¿Quitar este crédito?')) return; S.cuentas = S.cuentas.filter(c => c.id !== v); recalcular(); listo(); },
  quitaPago(v) {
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
  restaurar() {
    let d = null;
    try { d = limpiar(JSON.parse($('datos').value)); } catch {}
    if (!d) return toast('Ese respaldo no es válido');
    if (confirm('Esto reemplaza tus datos actuales. ¿Continuar?')) { S = d; listo(); toast('✅ Datos recuperados'); }
  }
};

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACC[b.dataset.a](b.dataset.v); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  if (e.target.id === 'pago') puedo();
  else if (W) ACC.sigue();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('din')) t.value = t.value ? miles(num(t.value)) : '';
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
});
window.addEventListener('hashchange', leerEnlace);
if (!S.mes) abrirGuia();
pintar();
leerEnlace();

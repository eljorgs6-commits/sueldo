// ===== 🤝 Plata prestada y 👥 gastos compartidos =====
// Préstamos: "Le presté" (te deben) sale de tu plata (categoría Plata prestada, parte Gustos) y vuelve cuando te pagan.
//            "Le debo" es solo un recordatorio: cuando le pagas, se anota como gasto.
// Gastos compartidos: en la hoja de anotar, "Lo pagamos entre varios" anota solo tu parte; si pagaste todo, lo de los demás queda como "te deben".

const pendiente$ = p => Math.max(0, p.m - p.ab);
const prestActivos = tipo => S.prest.filter(p => !p.hecho && (!tipo || p.tipo === tipo));
const nombreBonito = s => { s = String(s || '').trim().replace(/[<>"&]/g, '').slice(0, 30); return s ? s[0].toUpperCase() + s.slice(1) : 'Alguien'; };

function prestar({ quien, n = '', m, cobrar = '', tipo = 'me' }) {
  const id = uid(); quien = nombreBonito(quien);
  const p = { id, quien, n: String(n).slice(0, 60), m, ab: 0, f: hoyF(), tipo, ...(DIAF.test(cobrar) ? { cobrar } : {}) };
  if (tipo === 'me') { p.pid = uid(); S.pagos.push({ id: p.pid, n: `Préstamo a ${quien}${n ? ` (${p.n})` : ''}`, m, c: 'prestado', f: hoyF(), pr: id }); }
  S.prest.push(p); return p;
}
// Te pagaron (todo o una parte): entra como ingreso a Gustos
function cobrar(p, monto) {
  monto = Math.min(monto, pendiente$(p)); if (!monto) return;
  p.ab += monto;
  sumarIngreso({ n: `${p.quien} me pagó`, m: monto, f: hoyF(), k: actual(), t: 'f_cobro', dest: 'gustos' });
  if (!pendiente$(p)) p.hecho = hoyF();
}
// Le pagaste a alguien a quien le debías: se anota como gasto
function pagarDeuda(p, monto) {
  monto = Math.min(monto, pendiente$(p)); if (!monto) return;
  p.ab += monto;
  S.pagos.push({ id: uid(), n: `Le pagué a ${p.quien}${p.n ? ` (${p.n})` : ''}`, m: monto, c: 'otros', f: hoyF() });
  if (!pendiente$(p)) p.hecho = hoyF();
}
// "Le presté 50 mil a Juan", "Juan me prestó 20 mil", "le debo 30 mil a Ana" escritos o dichos a Siri
function leerPrestamo(t, m0) {
  const s = String(t), yo = /(me prest[oó]|le debo|\bdebo\b)/i.test(s), me = /prest[eé](?![a-záéíóúñ])/i.test(s) && !yo;
  if (!yo && !me) return null;
  const m = m0 || leerMonto(conMillones(s)); if (!m) return null;
  const quien = (s.match(/\ba\s+([A-Za-zÁÉÍÓÚÑáéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)\s*$/) || s.match(/^\s*([A-Za-zÁÉÍÓÚÑáéíóúñ]+)\s+me\s+prest/i) || [])[1];
  return { quien: quien || 'Alguien', m, tipo: yo ? 'yo' : 'me' };
}

function vPrestamos() {
  const me = prestActivos('me'), yo = prestActivos('yo'), hechos = S.prest.filter(p => p.hecho).slice(-10).reverse();
  const fila = p => {
    const tarde = p.cobrar && p.cobrar <= hoyF();
    return `<div class="f it prest">${ico(p.tipo === 'me' ? '🤝' : '🧾', tarde ? 'rojo' : '')}<span style="flex:1"><b>${html(p.quien)}</b>${p.n ? ` <span class="m">· ${html(p.n)}</span>` : ''}<br>
      <span class="m">${p.tipo === 'me' ? 'Te debe' : 'Le debes'} ${pesos(pendiente$(p))}${p.ab ? ` de ${pesos(p.m)}` : ''}${p.cobrar ? ` · ${tarde ? '⏰ ' : ''}${p.tipo === 'me' ? 'cobrar' : 'pagar'} ${p.cobrar === hoyF() ? 'hoy' : fecha2(p.cobrar)}` : ''}</span></span>
      <span class="acc">${p.tipo === 'me' ? `<button class="chico p" data-a="prCobro" data-v="${p.id}">💰 Me pagó</button><button class="chico" data-a="prRecordar" data-v="${p.id}" aria-label="Recordarle">📲</button>`
        : `<button class="chico p" data-a="prPague" data-v="${p.id}">✅ Ya le pagué</button>`}</span></div>`;
  };
  return `<div class="k g" id="prestamos"><div class="f"><h2>🤝 Plata prestada</h2></div>
    <div class="d prest-res"><div><span class="m">Te deben</span><b>${pesos(suma(me, pendiente$))}</b></div><div><span class="m">Debes</span><b>${pesos(suma(yo, pendiente$))}</b></div></div>
    ${[...me, ...yo].map(fila).join('') || '<p class="m">Anota a quién le prestaste o a quién le debes, y te recuerdo cobrar o pagar. También puedes escribir "le presté 50 mil a Juan" en ＋.</p>'}
    <details id="dPrest"><summary><b>＋ Anotar préstamo</b></summary><div class="g" style="margin-top:10px">
      <div class="seg"><button data-a="prTipo" data-v="me" aria-pressed="${PR.tipo === 'me'}">🤝 Le presté</button><button data-a="prTipo" data-v="yo" aria-pressed="${PR.tipo === 'yo'}">🧾 Le debo</button></div>
      <label class="m">${PR.tipo === 'me' ? '¿A quién le prestaste?' : '¿A quién le debes?'}<input id="pr_q" placeholder="Juan" maxlength="30"></label>
      <label class="m">¿Cuánto?${dinero('pr_m', 0, '50.000')}</label>
      <label class="m">¿Por qué? (opcional)<input id="pr_n" placeholder="${PR.tipo === 'me' ? 'Para el arriendo' : 'La cena del viernes'}" maxlength="60"></label>
      <span class="m">${PR.tipo === 'me' ? '¿Cuándo le cobras?' : '¿Cuándo le pagas?'} (opcional, te lo recuerdo)</span>
      <div class="chips">${[[7, 'En 1 semana'], [15, 'En 15 días'], [30, 'En 1 mes']].map(([d, t]) => `<button data-a="prPlazo" data-v="${d}">${t}</button>`).join('')}</div>
      <input type="date" id="pr_f" aria-label="Fecha para cobrar">
      ${PR.tipo === 'me' ? '<p class="m">Esa plata sale de lo que tienes (de Gustos) y vuelve cuando te paguen.</p>' : '<p class="m">Es solo un recordatorio. Cuando le pagues, se anota como gasto.</p>'}
      <button class="p" data-a="prGuardar">💾 Guardar</button></div></details>
    ${hechos.length ? `<details id="dPrestH"><summary class="m">Ya saldados (${hechos.length})</summary>${hechos.map(p => `<div class="f it">${ico('✅', 'ok')}<span style="flex:1">${html(p.quien)} <span class="m">· ${pesos(p.m)} · ${fecha2(p.hecho)}</span></span></div>`).join('')}</details>` : ''}
  </div>`;
}
// En Hoy: aviso cuando toca cobrar o pagar
function vCobrosHoy() {
  const l = S.prest.filter(p => !p.hecho && p.cobrar && p.cobrar <= hoyF());
  if (!l.length || W) return '';
  return `<div class="k g ojo" id="cobros"><b>💸 ${l.length === 1 ? (l[0].tipo === 'me' ? `Hoy toca cobrarle a ${html(l[0].quien)}` : `Hoy toca pagarle a ${html(l[0].quien)}`) : `Tienes ${l.length} cobros o pagos pendientes`}</b>
    ${l.slice(0, 3).map(p => `<div class="f"><span style="flex:1">${p.tipo === 'me' ? '🤝' : '🧾'} ${html(p.quien)}: <b>${pesos(pendiente$(p))}</b></span>${p.tipo === 'me' ? `<button class="chico p" data-a="prCobro" data-v="${p.id}">Me pagó</button><button class="chico" data-a="prRecordar" data-v="${p.id}">📲 Recordarle</button>` : `<button class="chico p" data-a="prPague" data-v="${p.id}">Ya le pagué</button>`}</div>`).join('')}</div>`;
}

let PR = { tipo: 'me' };
const pedirMonto = (txt, def) => { const r = prompt(txt, String(def)); return r === null ? null : num(r); };
Object.assign(ACC, {
  prTipo(v) { PR.tipo = v; pintar(); },
  prPlazo(v) { $('pr_f').value = sumar(hoyF(), Number(v)); marcarTiles('prPlazo', v); },
  prGuardar() {
    const quien = $('pr_q').value.trim(), m = num($('pr_m').value), n = $('pr_n').value.trim(), f = $('pr_f').value;
    if (!quien || !m) return toast('Escribe a quién y cuánto');
    const p = prestar({ quien, n, m, cobrar: f, tipo: PR.tipo });
    listo(); toast(p.tipo === 'me' ? `🤝 ${p.quien} te debe ${pesos(m)}${p.cobrar ? `. Te recuerdo cobrar el ${fecha2(p.cobrar)}` : ''}` : `🧾 Le debes ${pesos(m)} a ${p.quien}`);
  },
  prCobro(v) {
    const p = S.prest.find(x => x.id === v); if (!p) return;
    const m = pedirMonto(`¿Cuánto te pagó ${p.quien}?`, pendiente$(p)); if (!m) return;
    cobrar(p, m); listo(); toast(p.hecho ? `🎉 ${p.quien} te pagó todo. Volvió a tus Gustos` : `💰 Te faltan ${pesos(pendiente$(p))} de ${p.quien}`);
  },
  prPague(v) {
    const p = S.prest.find(x => x.id === v); if (!p) return;
    const m = pedirMonto(`¿Cuánto le pagaste a ${p.quien}?`, pendiente$(p)); if (!m) return;
    pagarDeuda(p, m); listo(); toast(p.hecho ? `✅ Ya no le debes nada a ${p.quien}` : `✅ Te faltan ${pesos(pendiente$(p))} para ${p.quien}`);
  },
  // Mensaje amable para recordarle (WhatsApp o lo que elijas)
  async prRecordar(v) {
    const p = S.prest.find(x => x.id === v); if (!p) return;
    const txt = `Hola ${p.quien} 👋, te recuerdo los ${pesos(pendiente$(p))}${p.n ? ` de ${p.n}` : ''}. ¡Gracias!`;
    if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  }
});

// ---------- 👥 Gastos compartidos (en la hoja de anotar) ----------
function vCompartir() {
  if (!R.div) return `<label class="switch"><span><b>👥 Lo pagamos entre varios</b><br><span class="m">Anoto solo tu parte</span></span><input type="checkbox" id="rdiv"></label>`;
  return `<div class="caja compartir"><label class="switch"><span><b>👥 Lo pagamos entre varios</b><br><span class="m">Anoto solo tu parte</span></span><input type="checkbox" id="rdiv" checked></label>
    <span class="m">¿Entre cuántos? (contándote)</span><div class="chips">${[2, 3, 4, 5, 6, 8].map(n => `<button data-a="rentre" data-v="${n}" aria-pressed="${R.entre === n}">${n}</button>`).join('')}</div>
    <div class="seg"><button data-a="rquien" data-v="yo" aria-pressed="${R.quien === 'yo'}">💳 Pagué todo yo</button><button data-a="rquien" data-v="mio" aria-pressed="${R.quien !== 'yo'}">🪙 Pagué solo lo mío</button></div>
    ${R.quien === 'yo' ? `<label class="m">¿Quiénes te deben? (opcional, separa con coma)<input id="rnom" value="${html(R.nombres || '')}" placeholder="Ana, Juan"></label>` : ''}
    <p class="m" id="divprev">${previaCompartir()}</p></div>`;
}
function previaCompartir() {
  const total = num($('rm')?.value || R.m || '') || leerMonto(conMillones($('pago')?.value || R.n || ''));
  if (!total) return 'Escribe el valor total de la cuenta.';
  const parte = Math.round(total / R.entre);
  return `Tu parte: <b>${pesos(parte)}</b>${R.quien === 'yo' ? ` · te deben <b>${pesos(total - parte)}</b> (${pesos(parte)} cada uno)` : ''}.`;
}
function pagoCompartido() {
  const txt = $('pago').value, total = num($('rm')?.value || '') || leerMonto(conMillones(txt));
  if (!total) return toast('Escribe el valor total de la cuenta');
  const { n } = leerGasto(txt, { m: total }), parte = Math.round(total / R.entre), otros = total - parte, cat = R.cat, mp = R.mp;
  let deben = [];
  if (R.quien === 'yo') {
    const nombres = String(R.nombres || '').split(/\s*,\s*|\s+y\s+/i).map(s => s.trim()).filter(Boolean).slice(0, R.entre - 1);
    if (nombres.length) {
      const c = Math.floor(otros / nombres.length);
      deben = nombres.map((q, i) => prestar({ quien: q, n, m: i === nombres.length - 1 ? otros - c * (nombres.length - 1) : c, cobrar: sumar(hoyF(), 7) }));
    } else deben = [prestar({ quien: `${R.entre - 1 === 1 ? 'Tu acompañante' : `Los otros ${R.entre - 1}`}`, n, m: otros, cobrar: sumar(hoyF(), 7) })];
  }
  R = { ...R, div: false, nombres: '' };
  registrar(`${n} (tu parte)`, { m: parte, c: cat, mp });
  if (!cubrir) toast(`👥 Anoté tu parte: ${pesos(parte)}${deben.length ? ` · Te deben ${pesos(otros)}. Te recuerdo cobrar en una semana` : ''}`);
}

document.addEventListener('change', e => { if (e.target.id === 'rdiv') { R.div = e.target.checked; if (R.div) { R.entre = R.entre || 2; R.quien = R.quien || 'yo'; } pintar(); } });
document.addEventListener('input', e => {
  if (e.target.id === 'rnom') R.nombres = e.target.value;
  if (R.div && /^(rm|pago)$/.test(e.target.id) && $('divprev')) $('divprev').innerHTML = previaCompartir();
});
Object.assign(ACC, {
  rentre(v) { R.entre = Number(v); pintar(); },
  rquien(v) { R.quien = v; pintar(); },
  // ✕ de la hoja de anotar: borra lo escrito y cierra
  cancelarReg() { R = { ...R, n: '', m: '', cat: null, tr: false, rep: false, div: false, nombres: '' }; ACC.cerrarHoja(); }
});

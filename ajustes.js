const leerPref = (k, otro) => { try { return localStorage.getItem('rinde-' + k) || otro; } catch { return otro; } };
const guardarPref = (k, v) => { try { localStorage.setItem('rinde-' + k, v); } catch {} };

const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');
function aplicarTema() {
  const t = leerPref('tema', 'auto'), oscuro = t === 'oscuro' || (t === 'auto' && sistemaOscuro.matches);
  document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro';
  document.querySelector('meta[name=theme-color]').content = oscuro ? '#3A226B' : '#4A2A86';
}
sistemaOscuro.addEventListener('change', aplicarTema);
aplicarTema();

const oculto = () => leerPref('ocultar', 'no') === 'si';

function vAjustes() {
  const tema = leerPref('tema', 'auto'), [d1, d2] = diasPago(), mem = Object.entries(S.mem);
  const cu = id => S.cuentas.find(c => c.id === id) || { m: 0, d: '' };
  const plata = (id, t, v) => `<label class="m">${t}${dinero('aj_' + id, v)}</label>`;
  const dia = (id, t, v) => `<label class="m">${t}<input id="aj_${id}" inputmode="numeric" placeholder="1 a 31" value="${v}"></label>`;
  const fijo = (id, t) => `<div class="d">${plata(id, t, cu(id).m)}${dia(id + '_d', 'Día de pago', cu(id).d)}</div>`;
  const resp = leerPref('respaldo', ''), hace = resp ? Math.round((enFecha(hoyF()) - enFecha(resp)) / 864e5) : null;
  return `<div class="h"><h1>⚙️ Ajustes</h1><span class="m">Todo se guarda solo en este navegador</span></div>
  <div class="k"><h2>🌗 Apariencia</h2><div class="tema">${[['auto', '🌗 Automático'], ['claro', '☀️ Claro'], ['oscuro', '🌙 Oscuro']].map(([k, t]) => `<button data-aj="tema" data-v="${k}" aria-pressed="${k === tema}">${t}</button>`).join('')}</div></div>
  <div class="k"><div class="f"><span><b>🙈 Ocultar montos</b><br><span class="m">Tapa los valores en pantalla. Los campos para escribir sí se ven.</span></span><button data-aj="ocultar" aria-pressed="${oculto()}">${oculto() ? 'Mostrar' : 'Ocultar'}</button></div></div>
  <div class="k g"><h2>💼 Mi plan</h2><p class="m">Los montos van por mes. Al guardar se recalcula esta quincena y se deshace la plata que hayas movido.</p>
    ${plata('mes', '💵 Lo que gano', S.mes)}
    <div class="d">${dia('p1', '📅 Primer día de pago', d1)}${dia('p2', 'Segundo día de pago', d2)}</div>
    ${fijo('arriendo', '🏠 Arriendo')}${fijo('servicios', '💡 Servicios')}${fijo('otros', '📦 Otros fijos')}
    <div class="d">${plata('comida', '🍽️ Comida', S.comida)}${plata('pasajes', '🚌 Pasajes', S.pasajes)}</div>
    <label class="m">🐷 Qué tan fuerte ahorro<br><select id="aj_modo" style="width:100%">${Object.entries(MODOS).map(([k, m]) => `<option value="${k}" ${k === S.modo ? 'selected' : ''}>${m[0]}: ${m[2]}% ahorro, ${m[3]}% imprevistos, ${100 - m[2] - m[3]}% gustos</option>`).join('')}</select></label>
    <div class="d"><label class="m">🎯 Mi meta<input id="aj_meta" placeholder="Viaje" value="${html(S.meta.n)}"></label>${plata('metam', '¿Cuánto necesito?', S.meta.total)}</div>
    <button class="p" data-aj="plan">Guardar mi plan</button><button data-a="guia">Volver a hacer las preguntas</button></div>
  <div class="k"><h2>🧠 Lo que aprendí de ti</h2>${mem.map(([n, c]) => `<div class="f it"><span>${html(n)}<br><span class="m">${emo(CATS[c][0])} ${CATS[c][0]}</span></span><button data-aj="olvidar" data-v="${html(n)}">Olvidar</button></div>`).join('') || '<p class="m">Cuando cambies la categoría de un pago en Datos, la recordaré aquí.</p>'}</div>
  <div class="k g ${hace === null || hace > 15 ? 'ojo' : ''}"><h2>🔒 Respaldo</h2><p>${hace === null ? 'Todavía no has hecho un respaldo.' : hace === 0 ? 'Último respaldo: hoy.' : `Último respaldo: hace ${hace} ${hace === 1 ? 'día' : 'días'}.`} Guárdalo en Notas y no lo compartas, porque tiene tus montos.</p>
    <button class="p" data-a="copiar">Copiar mis datos</button><textarea id="datos" rows="2" placeholder="Pega aquí un respaldo" aria-label="Respaldo"></textarea><button data-a="restaurar">Restaurar</button></div>
  <div class="k g"><h2>🗑️ Empezar de cero</h2><p class="m">Borra tu plan, tus pagos y tus créditos de este navegador. No se puede deshacer.</p><button class="mal" data-aj="borrar">Borrar todos mis datos</button></div>
  <p class="k m">Rinde 4.0 · No se conecta a tu banco y nunca te pide claves.</p>`;
}

function guardarPlan() {
  const v = id => num($('aj_' + id).value), dias = [v('p1'), v('p2')].sort((a, b) => a - b);
  if (!v('mes')) return toast('Escribe cuánto ganas al mes');
  if (dias[0] < 1 || dias[1] > 31 || dias[0] === dias[1]) return toast('Escribe dos días de pago distintos, del 1 al 31');
  for (const id in NOMBRES) if (v(id) && (v(id + '_d') < 1 || v(id + '_d') > 31)) return toast(`Revisa el día de pago de ${NOMBRES[id]}`);
  abrirGuia();
  Object.assign(W.d, { mes: v('mes'), comida: v('comida'), pasajes: v('pasajes'), modo: $('aj_modo').value, meta: { n: $('aj_meta').value.trim(), total: v('metam') } });
  for (const id in NOMBRES) W.d[id] = { m: v(id), d: v(id + '_d') };
  S.dias = dias;
  cerrarGuia(); toast('✅ Plan guardado');
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-a="copiar"]')) guardarPref('respaldo', hoyF());
  const b = e.target.closest('[data-aj]'); if (!b) return;
  const { aj, v } = b.dataset;
  if (aj === 'tema') { guardarPref('tema', v); aplicarTema(); pintar(); }
  if (aj === 'ocultar') { guardarPref('ocultar', oculto() ? 'no' : 'si'); pintar(); }
  if (aj === 'plan') guardarPlan();
  if (aj === 'olvidar') { delete S.mem[v]; listo(); }
  if (aj === 'borrar') {
    if (!confirm('¿Borrar todos tus datos de este navegador?') || !confirm('¿Seguro? No se puede deshacer.')) return;
    S = vacio(); guardar(); guardarPref('respaldo', ''); abrirGuia(); pintar(); scrollTo(0, 0);
  }
});

VISTAS.ajustes = ['', vAjustes];
pintar = () => {
  let t = pintarColor(W ? vGuia() : VISTAS[vista][1]());
  if (oculto() && !W && vista !== 'ajustes') t = t.replace(/\$\d[\d.]*/g, () => '$•••');
  $('app').innerHTML = t;
  $('ojo').textContent = oculto() ? '🙈' : '👁️';
  $('nav').innerHTML = W ? '' : Object.entries(VISTAS).filter(([k]) => k !== 'ajustes').map(([k, v]) => `<button data-a="ver" data-v="${k}" aria-pressed="${k === vista}">${v[0]}</button>`).join('');
  $('nav').hidden = !!W;
};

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
  const cu = id => S.cuentas.find(c => c.id === id) || { m: 0, d: '', q: 0 };
  const plata = (id, t, v) => `<label class="m">${t}${dinero('aj_' + id, v)}</label>`;
  const dia = (id, t, v) => `<label class="m">${t}<input id="aj_${id}" inputmode="numeric" placeholder="1 a 31" value="${v}"></label>`;
  const fijo = (id, t) => `<div class="fijo"><div class="d">${plata(id, t, cu(id).m)}${dia(id + '_d', 'Día de pago', cu(id).d)}</div>${selPago('aj_' + id + '_q', cu(id).q, `aria-label="Cómo apartar ${NOMBRES[id]}"`)}</div>`;
  const resp = leerPref('respaldo', ''), hace = resp ? Math.round((enFecha(hoyF()) - enFecha(resp)) / 864e5) : null;
  // Cada opción es una fila como en Configuración del iPhone: cuadrito de color, título y, al tocarla, se despliega
  const fila = (id, color, e, t, sub, cuerpo) => `<details class="fila" id="aj-${id}"><summary><span class="ico ios" style="--cc:${color}">${e}</span><span class="t"><b>${t}</b>${sub ? `<span class="m">${sub}</span>` : ''}</span></summary><div class="g cuerpo">${cuerpo}</div></details>`;
  const enlace = (vista, color, e, t, sub) => `<button class="fila enlace" data-a="ver" data-v="${vista}"><span class="ico ios" style="--cc:${color}">${e}</span><span class="t"><b>${t}</b>${sub ? `<span class="m">${sub}</span>` : ''}</span><span class="flecha">›</span></button>`;
  const grupo = (t, filas) => `<p class="grupo-t">${t}</p><div class="k grupo">${filas.join('')}</div>`;
  const fijos = S.cuentas.filter(c => c.t === 'r' && !NOMBRES[c.id]), pin = !!leerPref('pin', '');
  return `<div class="h"><h1>Ajustes</h1><span class="m">Todo se guarda solo en este celular</span></div>
  ${grupo('Tu plata', [
    fila('plan', '#7b55c9', '💼', 'Mi plan', `${pesos(S.mes)} al mes · ${MODOS[S.modo][0]}`, `<p class="m">Los montos van por mes. En cada pago fijo eliges si lo apartas mitad y mitad o completo en una quincena. Al guardar se recalcula esta quincena y se deshace la plata que hayas movido.</p>
      ${plata('mes', '💵 Lo que gano', S.mes)}
      <div class="d">${dia('p1', '📅 Primer día de pago', d1)}${dia('p2', 'Segundo día de pago', d2)}</div>
      ${fijo('arriendo', '🏠 Arriendo')}${fijo('servicios', '💡 Servicios')}${fijo('otros', '📦 Otros fijos')}
      <div class="d">${plata('comida', '🍽️ Comida', S.comida)}${plata('pasajes', '🚌 Pasajes', S.pasajes)}</div>
      <label class="m">🐷 Qué tan fuerte ahorro<br><select id="aj_modo" style="width:100%">${Object.entries(MODOS).map(([k, m]) => `<option value="${k}" ${k === S.modo ? 'selected' : ''}>${m[0]}: ${m[2]}% ahorro, ${m[3]}% imprevistos, ${100 - m[2] - m[3]}% gustos</option>`).join('')}</select></label>
      <p class="m">🎯 Tus metas de ahorro se manejan en Hoy → Tus metas.</p>
      <button class="p" data-aj="plan">Guardar mi plan</button><button data-a="guia">Volver a hacer las preguntas</button>`),
    fila('fijos', '#e07b1a', '🧾', 'Otros pagos fijos', fijos.length ? fijos.map(c => c.n).join(', ') : 'Gimnasio, Netflix, celular…', `
      ${fijos.map(c => `<div class="f it">${ico(emo(c.n, '🧾'))}<span style="flex:1"><b>${html(c.n)}</b><br><span class="m">${pesos(c.m)} al mes · día ${c.d} · ${textoModo(c)}</span></span><button class="chico" data-aj="quitaFijo" data-v="${html(c.id)}" aria-label="Quitar ${html(c.n)}">🗑️</button></div>`).join('')}
      <div class="fijo"><label class="m">Nombre<input id="fx_n" placeholder="Gimnasio" maxlength="30"></label>
        <div class="d">${plata('fx_m', 'Valor al mes', 0)}${dia('fx_d', 'Día de pago', '')}</div>${selPago('aj_fx_q', 0, 'aria-label="Cómo apartarlo"')}
        <button class="p" data-aj="fijo">➕ Agregar pago fijo</button></div>`),
    fila('recur', '#2f8f55', '🔁', 'Ingresos que se repiten', S.recur.length ? `${S.recur.length} activo${S.recur.length > 1 ? 's' : ''}` : 'Ninguno todavía', `
      ${S.recur.map(r => `<div class="f it">${ico((FUENTES[r.t] || FUENTES.f_otro)[1], 'ok')}<span style="flex:1"><b>${html(r.n)}</b><br><span class="m">${pesos(r.m)} · ${r.fr === 'mes' ? `día ${r.d} de cada mes` : `cada quincena (día ${r.d})`}</span></span><button class="chico" data-aj="quitaRec" data-v="${html(r.id)}" aria-label="Quitar ${html(r.n)}">🗑️</button></div>`).join('') || '<p class="m">Para agregar uno: toca ＋, elige 💰 Ingreso y activa "Este ingreso se repite".</p>'}`),
    fila('cats', '#d9584f', '🏷️', 'Mis categorías', `${S.cats.length + S.fuentes.length} propias`, `<p class="m">Crea las tuyas para gastos y para ingresos. También puedes hacerlo con ＋ Agregar al anotar.</p>
      ${S.cats.map(c => `<div class="f it"><span class="ico" style="--cc:${c.col}">${c.e}</span><span style="flex:1"><b>${html(c.n)}</b><br><span class="m">Gasto · sale de ${NOMBRE_PARTE[c.p]}</span></span><button class="chico" data-aj="quitaCat" data-v="${c.id}" aria-label="Borrar ${html(c.n)}">🗑️</button></div>`).join('')}
      ${S.fuentes.map(f => `<div class="f it"><span class="ico" style="--cc:${f.col}">${f.e}</span><span style="flex:1"><b>${html(f.n)}</b><br><span class="m">Ingreso</span></span><button class="chico" data-aj="quitaFuente" data-v="${f.id}" aria-label="Borrar ${html(f.n)}">🗑️</button></div>`).join('')}
      <div class="d"><button data-a="nuevaCat" data-v="gasto">💸 Nueva de gasto</button><button data-a="nuevaCat" data-v="ingreso">💰 Nueva de ingreso</button></div>`),
    fila('mem', '#5b6bc0', '🧠', 'Lo que aprendí de ti', `${mem.length} palabra${mem.length === 1 ? '' : 's'}`, mem.map(([n, c]) => `<div class="f it"><span>${html(n)}<br><span class="m">${ecat(c)} ${CATS[c][0]}</span></span><button class="chico" data-aj="olvidar" data-v="${html(n)}">Olvidar</button></div>`).join('') || '<p class="m">Cuando cambies la categoría de un gasto, la recordaré aquí.</p>')
  ])}
  ${grupo('La app', [
    fila('emo', '#f7a03c', '😎', 'Emojis', emojisRinde() ? 'De Rinde' : 'Del celular', `<p class="m">Los de Rinde se ven iguales en iPhone y Android. Los del celular son los de tu teléfono (en iPhone, los de Apple).</p>
      <div class="emo-elige"><button data-aj="emojis" data-v="rinde" aria-pressed="${emojisRinde()}"><span class="muestra">🐷💰🍔</span><b>De Rinde</b></button><button data-aj="emojis" data-v="celular" aria-pressed="${!emojisRinde()}"><span class="muestra sin-dibujo">🐷💰🍔</span><b>Del celular</b></button></div>`),
    fila('tema', '#3fa7c4', '🌗', 'Apariencia', { auto: 'Automática', claro: 'Clara', oscuro: 'Oscura' }[tema], `<div class="tema">${[['auto', '🌗 Automático'], ['claro', '☀️ Claro'], ['oscuro', '🌙 Oscuro']].map(([k, t]) => `<button data-aj="tema" data-v="${k}" aria-pressed="${k === tema}">${t}</button>`).join('')}</div>`),
    `<div class="fila"><span class="ico ios" style="--cc:#8a6a2f">🙈</span><span class="t"><b>Ocultar montos</b><span class="m">Tapa los valores en pantalla</span></span><label class="switch"><input type="checkbox" data-aj-sw="ocultar" ${oculto() ? 'checked' : ''} aria-label="Ocultar montos"></label></div>`,
    `<div class="fila"><span class="ico ios" style="--cc:#c73e3a">🔒</span><span class="t"><b>Bloqueo con PIN</b><span class="m">${pin ? 'Activado: lo pide al abrir Rinde' : 'Desactivado'}</span></span><label class="switch"><input type="checkbox" data-aj-sw="pin" ${pin ? 'checked' : ''} aria-label="Bloqueo con PIN"></label></div>`,
    ...(pin ? [`<button class="fila enlace" data-a="pinCambiar"><span class="ico ios" style="--cc:#8a6a2f">🔢</span><span class="t"><b>Cambiar PIN</b><span class="m">Escribe el actual y luego el nuevo</span></span><span class="flecha">›</span></button>`] : []),
    fila('cal', '#d9584f', '🔔', 'Recordatorios', leerPref('cal', '') ? 'En tu calendario' : 'Agrégalos a tu calendario', vCalendarioRec()),
    fila('buzon', '#2f8f55', '📥', 'Buzón de Siri', buzon()?.token ? (buzon().error ? '⚠️ Revisa la conexión' : 'Conectado: Siri anota sin abrir Rinde') : 'Para anotar sin abrir Rinde (opcional)', vBuzonAjustes()),
    enlace('auto', '#f7a03c', '⚡', 'Automatizaciones', ANDROID ? 'Anotado automático y voz' : 'Atajos, Siri y anotado automático')
  ])}
  ${grupo('Tus datos', [
    fila('resp', hace === null || hace > 15 ? '#b3322b' : '#2f8f55', '💾', 'Respaldo', hace === null ? '⚠️ Nunca has hecho uno' : hace === 0 ? 'Último: hoy' : `Último: hace ${hace} ${hace === 1 ? 'día' : 'días'}`, `<p class="m">Un archivo con todos tus datos. Guárdalo en ${ANDROID ? 'Drive o en tu correo' : 'Archivos → iCloud Drive'} y no se lo mandes a nadie, porque tiene tus montos.</p>
      <p class="m">${typeof permanente !== 'undefined' && permanente ? '🛡️ Guardado permanente activado: el navegador no borra tus datos por su cuenta.' : '⚠️ Este navegador no dio guardado permanente. Instálala en la pantalla de inicio y haz respaldo seguido.'}</p>
      <button class="p" data-a="respaldoArchivo">💾 Guardar respaldo</button><button data-a="respaldoAbrir">📂 Recuperar desde un archivo</button>
      <details><summary class="m">Otra forma: copiar y pegar texto</summary><button data-a="copiar">Copiar mis datos</button><textarea id="datos" rows="2" placeholder="Pega aquí un respaldo" aria-label="Respaldo"></textarea><button data-a="restaurar">Restaurar</button></details>`),
    `<button class="fila enlace" data-a="exportar" data-v="todo"><span class="ico ios" style="--cc:#2f8f55">📥</span><span class="t"><b>Exportar todo a Excel</b><span class="m">Todos tus gastos e ingresos en un archivo</span></span><span class="flecha">›</span></button>`,
    fila('prueba', '#d9a21b', '🧪', 'Modo prueba', PRUEBA ? 'Activo' : 'Simula otra fecha sin dañar nada', `<p class="m">Simula que ya es otra fecha, registra sueldos y pagos de mentira y revisa que todo cuadre. Al salir vuelves a tus datos reales tal como estaban.</p>
      ${PRUEBA ? '<button class="p" data-aj="salirPrueba">Salir del modo prueba</button>' : '<button class="p" data-aj="probar">🧪 Entrar al modo prueba</button>'}`),
    fila('borrar', '#607d8b', '🗑️', 'Empezar de cero', '', `<p class="m">Borra tu plan, tus pagos y tus créditos de este celular. No se puede deshacer.</p><button class="mal" data-aj="borrar">Borrar todos mis datos</button>`)
  ])}
  <p class="k m" style="text-align:center;background:none;border:0;box-shadow:none">Rinde 12.9 · No se conecta a tu banco y nunca te pide claves.</p>`;
}

function guardarPlan() {
  const v = id => num($('aj_' + id).value), dias = [v('p1'), v('p2')].sort((a, b) => a - b);
  if (!v('mes')) return toast('Escribe cuánto ganas al mes');
  if (dias[0] < 1 || dias[1] > 31 || dias[0] === dias[1]) return toast('Escribe dos días de pago distintos, del 1 al 31');
  for (const id in NOMBRES) if (v(id) && (v(id + '_d') < 1 || v(id + '_d') > 31)) return toast(`Revisa el día de pago de ${NOMBRES[id]}`);
  abrirGuia();
  Object.assign(W.d, { mes: v('mes'), comida: v('comida'), pasajes: v('pasajes'), modo: $('aj_modo').value });
  for (const id in NOMBRES) W.d[id] = { m: v(id), d: v(id + '_d'), q: Number($('aj_' + id + '_q').value) || 0 };
  S.dias = dias;
  cerrarGuia(); toast('✅ Plan guardado');
}

// Modo prueba
const siguienteQ = () => { const k = mover(actual(), 1); return k.slice(0, 8) + (k.endsWith('1') ? '01' : '16'); };
function irA(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return;
  HOY = f; cubrir = null; calHoy(); aplicarRecurrentes(); pintar(); scrollTo(0, 0);
  const d = enFecha(f); toast(`🧪 Ahora es ${NOMBRE_DIA[d.getDay()].toLowerCase()} ${d.getDate()} de ${NOMBRE_MES[d.getMonth()].toLowerCase()}`);
}
function entrarPrueba() {
  if (!confirm('🧪 Modo prueba\n\nPuedes cambiar la fecha y registrar lo que quieras. NADA se guarda: al salir vuelves a tus datos reales.\n\n¿Entrar?')) return;
  PRUEBA = true; HOY = hoyF(); vista = 'hoy'; calHoy(); pintar(); scrollTo(0, 0);
  toast('🧪 Estás en modo prueba. Nada se guarda');
}
function salirPrueba() {
  let d = null;
  try { d = limpiar(JSON.parse(localStorage.getItem(CLAVE))); } catch {}
  PRUEBA = false; HOY = null; cubrir = null; S = d || vacio(); W = null; vista = 'hoy'; calHoy();
  if (!S.mes) abrirGuia();
  if (aplicarRecurrentes()) guardar();
  pintar(); scrollTo(0, 0); toast('👋 Volviste a tus datos reales');
}
function vPrueba() {
  const d = enFecha(hoyF());
  return `<div class="prueba"><div class="f"><span><b>🧪 Modo prueba</b> · nada se guarda<br>Hoy es <b>${NOMBRE_DIA[d.getDay()].toLowerCase()} ${d.getDate()} de ${NOMBRE_MES[d.getMonth()].toLowerCase()} ${d.getFullYear()}</b></span><button class="chico" data-aj="salirPrueba">Salir</button></div>
    <div class="botones3"><button data-aj="pdia">+1 día</button><button data-aj="pquin">⏭️ Otra quincena</button><input type="date" data-aj-fecha value="${hoyF()}" aria-label="Elegir fecha"></div></div>`;
}
document.addEventListener('change', e => { if (e.target.matches('[data-aj-fecha]')) irA(e.target.value); });
document.addEventListener('change', e => {
  const sw = e.target.dataset.ajSw;
  if (sw === 'ocultar') { guardarPref('ocultar', e.target.checked ? 'si' : 'no'); pintar(); }
  // Activar pide crear el PIN; desactivar pide el PIN actual
  if (sw === 'pin') e.target.checked ? ACC.pinCrear() : ACC.pinQuitar();
});

document.addEventListener('click', e => {
  if (e.target.closest('[data-a="copiar"]') && !PRUEBA) guardarPref('respaldo', hoyF());
  const b = e.target.closest('[data-aj]'); if (!b) return;
  const { aj, v } = b.dataset;
  if (aj === 'tema') { guardarPref('tema', v); aplicarTema(); pintar(); }
  if (aj === 'emojis') { usarEmojisRinde(v === 'rinde'); pintar(); toast(v === 'rinde' ? '😎 Emojis de Rinde' : '📱 Emojis del celular'); }
  if (aj === 'ocultar') { guardarPref('ocultar', oculto() ? 'no' : 'si'); pintar(); }
  if (aj === 'plan') guardarPlan();
  if (aj === 'olvidar') { delete S.mem[v]; listo(); }
  if (aj === 'probar') entrarPrueba();
  if (aj === 'fijo') {
    const n = $('fx_n').value.trim(), m = num($('aj_fx_m').value), d = num($('aj_fx_d').value);
    if (!n || !m) return toast('Escribe el nombre y el valor al mes');
    if (d < 1 || d > 31) return toast('Escribe el día de pago, del 1 al 31');
    const c = { id: uid(), t: 'r', n, m, d, q: Number($('aj_fx_q').value) || 0, faltan: 0, total: 0, tasa: 0, pag: {} };
    marcarViejas(c); S.cuentas.push(c); recalcular(); listo(); toast(`🧾 ${n} agregado a tus pagos fijos`);
  }
  if (aj === 'quitaRec') {
    const r = S.recur.find(x => x.id === v); if (!r || !confirm(`¿Dejar de anotar "${r.n}" automáticamente?\n\nLo que ya se anotó se queda.`)) return;
    S.recur = S.recur.filter(x => x !== r); listo();
  }
  if (aj === 'quitaFijo') {
    const c = cuentaDe(v); if (!c || !confirm(`¿Quitar ${c.n} de tus pagos fijos?`)) return;
    S.cuentas = S.cuentas.filter(x => x !== c); recalcular(); listo();
  }
  if (aj === 'quitaCat') {
    const c = S.cats.find(x => x.id === v); if (!c) return;
    const base = { comida: 'comida', pasajes: 'pasajes', gustos: 'otros', imprev: 'imprevistos' }[c.p], usos = S.pagos.filter(p => p.c === v).length;
    if (!confirm(`¿Borrar la categoría ${c.n}?${usos ? `\n\nSus ${usos} pagos pasan a ${CATS[base][0]}.` : ''}`)) return;
    S.pagos.forEach(p => { if (p.c === v) p.c = base; });
    for (const n in S.mem) if (S.mem[n] === v) delete S.mem[n];
    S.cats = S.cats.filter(x => x !== c); if (R.cat === v) R.cat = null; listo();
  }
  if (aj === 'quitaFuente') {
    const f = S.fuentes.find(x => x.id === v); if (!f || !confirm(`¿Borrar la fuente de ingreso ${f.n}?`)) return;
    S.ing.forEach(i => { if (i.t === v) i.t = 'f_otro'; });
    S.fuentes = S.fuentes.filter(x => x !== f); if (R.fuente === v) R.fuente = 'f_otro'; listo();
  }
  if (aj === 'salirPrueba') salirPrueba();
  if (aj === 'pdia') irA(sumar(hoyF(), 1));
  if (aj === 'pquin') irA(siguienteQ());
  if (aj === 'borrar') {
    if (!confirm('¿Borrar todos tus datos de este navegador?') || !confirm('¿Seguro? No se puede deshacer.')) return;
    S = vacio(); guardar(); if (!PRUEBA) guardarPref('respaldo', ''); abrirGuia(); pintar(); scrollTo(0, 0);
  }
});


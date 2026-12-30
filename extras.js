// ===== Rinde 9: toques de iPhone, emojis con vida, logros, editar, buscar, resumen y PIN =====

// ---------- 😎 Carita de tu control ----------
const carita = n => n === null || n === undefined ? '🤔' : n >= 85 ? '😎' : n >= 60 ? '🙂' : n >= 40 ? '😬' : '😱';

// ---------- 🎉 Confeti ----------
function confeti(emojis = ['🎉', '✨', '💜', '🧡', '💰']) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const caja = document.createElement('div');
  caja.className = 'confeti'; caja.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span');
    s.className = 'papel' + (i % 4 === 0 ? ' redondo' : ''); s.style.background = ['#F7A03C', '#7B55C9', '#2F8F55', '#E0683A', '#B79BE8', '#FFFFFF'][i % 6];
    s.style.setProperty('--x', Math.random() * 100 + 'vw');
    s.style.setProperty('--d', 1.8 + Math.random() * 1.4 + 's');
    s.style.setProperty('--r', Math.random() * 900 - 450 + 'deg');
    s.style.setProperty('--dl', Math.random() * .5 + 's');
    caja.appendChild(s);
  }
  document.body.appendChild(caja);
  setTimeout(() => caja.remove(), 4000);
}

// ---------- 🔥 Rachas ----------
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
function rachas() {
  const h = hoyF(), activos = new Set([...S.pagos.filter(p => !p.ini).map(p => p.f), ...S.ing.map(i => i.f), ...S.trans.map(t => t.f)]);
  const gastos = new Set(S.pagos.filter(p => !p.ini && !p.cu).map(p => p.f));
  const inicio = [...activos].sort()[0];
  if (!inicio) return { anota: 0, maxAnota: 0, sin: 0, maxSin: 0 };
  let anota = 0, maxAnota = 0, sin = 0, maxSin = 0, a = 0, z = 0;
  for (let f = inicio, i = 0; f <= h && i < 800; f = sumar(f, 1), i++) {
    a = activos.has(f) ? a + 1 : (f === h ? a : 0); maxAnota = Math.max(maxAnota, a);
    z = gastos.has(f) ? 0 : z + 1; maxSin = Math.max(maxSin, z);
  }
  // La racha de hoy sigue viva aunque todavía no hayas anotado nada hoy
  anota = activos.has(h) || activos.has(sumar(h, -1)) ? a : 0;
  sin = z;
  return { anota, maxAnota, sin, maxSin };
}

// ---------- 🏅 Logros ----------
const primerDia = () => [...S.pagos.filter(p => !p.ini).map(p => p.f), ...S.ing.map(i => i.f)].sort()[0];
const LOGROS = [
  ['primer', '📝', 'Primer gasto anotado', () => S.pagos.some(p => !p.ini)],
  ['racha7', '🔥', '7 días seguidos anotando', r => r.maxAnota >= 7],
  ['racha30', '🌋', '30 días seguidos anotando', r => r.maxAnota >= 30],
  ['zen', '🧘', '3 días seguidos sin gastos', r => r.maxSin >= 3 && S.pagos.some(p => !p.ini)],
  ['separa', '✂️', 'Separaste ahorro e imprevistos', () => Object.values(S.q).some(x => x.ok)],
  ['ingreso', '💰', 'Anotaste un ingreso extra', () => S.ing.length > 0],
  ['meta', '🎯', 'Creaste tu primera meta', () => S.metas.length > 0],
  ['cumplida', '🥇', 'Cumpliste una meta', () => S.metas.some(m => m.hecha)],
  ['millon', '🐷', 'Un millón ahorrado', () => ahorrado() >= 1e6],
  ['control', '🏆', 'Control de 85% o más', () => Object.keys(S.q).some(k => (control(k) ?? 0) >= 85)],
  ['mes', '📅', 'Un mes usando Rinde', () => { const f = primerDia(); return !!f && diasEntre(f, hoyF()) >= 30; }],
  ['atajo', '⚡', 'Un atajo funcionando', () => ['auto-pago', 'auto-tarjeta', 'auto-sueldo'].some(k => leerPref(k, ''))]
];
const logrosGanados = () => { const r = rachas(); return LOGROS.filter(l => l[3](r)).map(l => l[0]); };
function vLogros() {
  if (!S.mes) return '';
  const r = rachas(), g = logrosGanados();
  return `<div class="k"><div class="f"><h2>🏅 Tus logros</h2><span class="pill">${g.length} de ${LOGROS.length}</span></div>
    <div class="tres rachas"><div><span class="m">Anotando</span><b>🔥 ${r.anota} ${r.anota === 1 ? 'día' : 'días'}</b></div><div><span class="m">Sin gastos</span><b>🧘 ${r.sin} ${r.sin === 1 ? 'día' : 'días'}</b></div><div><span class="m">Mejor racha</span><b>⭐ ${r.maxAnota}</b></div></div>
    <div class="logros">${LOGROS.map(([id, e, t]) => `<div class="logro ${g.includes(id) ? 'si' : ''}" title="${t}"><span>${g.includes(id) ? e : '🔒'}</span><small>${t}</small></div>`).join('')}</div></div>`;
}

// ---------- Hoy: racha y aviso del resumen del mes ----------
function extraHoy(soloRacha) {
  if (!S.mes) return '';
  const r = rachas(), h = hoyF(), ant = mesAnterior(h.slice(0, 7)), dia = Number(h.slice(8));
  const resumen = dia <= 7 && S.pagos.some(p => !p.ini && p.f.startsWith(ant)) && leerPref('resumen-visto', '') !== ant
    ? `<div class="k g info"><b>📆 Ya está tu resumen de ${NOMBRE_MES[Number(ant.slice(5)) - 1].toLowerCase()}</b><span>Mira en qué se te fue la plata, cuánto ahorraste y tu mejor día.</span><button class="p" data-a="verResumen" data-v="${ant}">Ver mi resumen</button></div>` : '';
  const racha = r.anota >= 2 ? `<div class="racha-hoy"><span>🔥 <b>${r.anota} días</b> seguidos anotando</span>${r.sin >= 2 ? `<span>🧘 <b>${r.sin} días</b> sin gastos</span>` : ''}</div>` : '';
  return soloRacha ? racha : racha + resumen;
}
// El aviso del resumen del mes (va en los avisos de Hoy)
function avisoResumenMes() { const x = extraHoy(false), r = extraHoy(true); return x.slice(r.length); }

const mesAnterior = m => { const [a, n] = m.split('-').map(Number); return fecha(new Date(a, n - 2, 1)).slice(0, 7); };

// ---------- 🔍 Buscador ----------
function resultadosBusqueda() {
  const q = simple(busqueda.trim());
  if (!q) return '';
  const l = S.pagos.filter(p => !p.ini && (simple(p.n).includes(q) || simple(CATS[p.c][0]).includes(q))).sort((a, b) => b.f.localeCompare(a.f));
  if (!l.length) return `<p class="m">No encontré gastos con "${html(busqueda)}".</p>`;
  const mes = hoyF().slice(0, 7), esteMes = suma(l.filter(p => p.f.startsWith(mes)), p => p.m);
  return `<div class="tres"><div><span class="m">Veces</span><b>${l.length}</b></div><div><span class="m">En total</span><b>${pesos(suma(l, p => p.m))}</b></div><div><span class="m">Este mes</span><b>${pesos(esteMes)}</b></div></div>
    ${l.slice(0, 30).map(filaPago).join('')}${l.length > 30 ? `<p class="m">…y ${l.length - 30} más.</p>` : ''}`;
}

// ---------- ✏️ Editar un gasto ----------
function vEditar() {
  const p = S.pagos.find(x => x.id === ED?.id); if (!p) return '';
  const cu = p.cu && cuentaDe(p.cu);
  return `<div class="g"><div class="f"><h2>✏️ Editar gasto</h2><button class="redondo gris" data-a="cerrarHoja" aria-label="Cerrar">✕</button></div>
    <label class="m">¿En qué fue?<input id="ed_n" value="${html(p.n)}" maxlength="60"></label>
    <label class="plata"><span>$</span><input id="ed_m" class="din" inputmode="numeric" value="${miles(p.m)}" aria-label="Valor"></label>
    <label class="m">📅 Fecha<input type="date" id="ed_f" value="${p.f}" max="${hoyF()}"></label>
    ${cu ? `<p class="m">Es el pago de ${html(cu.n)}, por eso la categoría no se cambia.</p>` : `<span class="m">Categoría</span><div class="tiles">${[...PICKABLE, ...S.cats.map(c => c.id), 'ahorro'].map(c => tile('edcat', c, CATS[c][0], ecat(c), CATS[c][1], c === ED.c)).join('')}</div>`}
    <span class="m">¿Cómo pagaste?</span><div class="chips">${Object.entries(METODOS).map(([v, [t, e]]) => `<button data-a="edmp" data-v="${v}" aria-pressed="${v === ED.mp}">${e} ${t}</button>`).join('')}</div>
    <div class="d"><button class="mal" data-a="borrarEd">🗑️ Borrar</button><button class="p" data-a="guardarEd">💾 Guardar</button></div></div>`;
}
function vRestaurarHoja() {
  return `<div class="g"><div class="f"><h2>📥 Pegar mi respaldo</h2><button class="redondo gris" data-a="cerrarHoja" aria-label="Cerrar">✕</button></div>
    <p class="m">Si guardaste tu respaldo como archivo, búscalo aquí:</p><button class="p" data-a="respaldoAbrir">📂 Elegir mi archivo de respaldo</button>
    <p class="m" style="margin-top:12px">O, si lo copiaste como texto, pégalo aquí:</p>
    <textarea id="datos" rows="4" placeholder="Pega aquí tu respaldo" aria-label="Respaldo"></textarea><button data-a="restaurar">Restaurar mis datos</button></div>`;
}

// ---------- ➕ Botón flotante y hoja que sube desde abajo ----------
let ultimoDesliz = 0;
Object.assign(ACC, {
  abrirHoja(v) {
    if (v === 'restaurar' || v === 'empezar' || v === 'avisos') hoja = { tipo: v, anim: true };
    else { if (vista === 'nueva') return; hoja = { tipo: 'registro', anim: true }; }
    pintar();
    setTimeout(() => { if (hoja?.tipo === 'registro') $(R.tipo === 'gasto' ? 'pago' : 'ing')?.focus({ preventScroll: true }); }, 280);
  },
  cerrarHoja() {
    const p = document.querySelector('#hoja .panel');
    const fin = () => { hoja = null; ED = null; pintar(); };
    if (p && !matchMedia('(prefers-reduced-motion: reduce)').matches) { p.classList.add('sale'); document.querySelector('#hoja .fondo')?.classList.add('sale'); setTimeout(fin, 200); } else fin();
  },
  editarPago(v) {
    if (Date.now() - ultimoDesliz < 450) return;
    const abierto = document.querySelector('.desliza.abierto');
    if (abierto) { cerrarDeslices(); return; }
    const p = S.pagos.find(x => x.id === v); if (!p) return;
    ED = { id: v, c: p.c, mp: p.mp || '' }; hoja = { tipo: 'editar', anim: true }; pintar();
  },
  edcat(v) { ED.c = v; marcarTiles('edcat', v); },
  edmp(v) { ED.mp = ED.mp === v ? '' : v; marcarTiles('edmp', ED.mp); },
  guardarEd() {
    const p = S.pagos.find(x => x.id === ED.id); if (!p) return;
    const n = $('ed_n').value.trim(), m = num($('ed_m').value), f = $('ed_f').value;
    if (!n || !m) return toast('Escribe el nombre y el valor');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || f > hoyF()) return toast('La fecha no puede ser después de hoy');
    if (!p.cu && ED.c !== p.c) S.mem[simple(n)] = ED.c;
    Object.assign(p, { n, m, f }); if (!p.cu) p.c = ED.c;
    if (ED.mp) p.mp = ED.mp; else delete p.mp;
    hoja = null; ED = null; listo(); toast(`✏️ ${n} actualizado`);
  },
  borrarEd() {
    const id = ED.id, antes = S.pagos.length;
    ACC.quitaPago(id);
    if (S.pagos.length < antes) { hoja = null; ED = null; pintar(); toast('🗑️ Gasto borrado'); }
  },
});
// ---------- ← Deslizar para editar o borrar ----------
const cerrarDeslices = except => document.querySelectorAll('.desliza.abierto').forEach(d => { if (d !== except) { d.classList.remove('abierto'); d.querySelector('.frente').style.transform = ''; } });
let toque = null;
document.addEventListener('touchstart', e => {
  const fr = e.target.closest('.desliza .frente'); if (!fr) return;
  const t = e.touches[0], abierto = fr.parentElement.classList.contains('abierto');
  toque = { fr, x: t.clientX, y: t.clientY, base: abierto ? -132 : 0, dx: 0, eje: null };
  fr.style.transition = 'none';
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!toque) return;
  const t = e.touches[0], dx = t.clientX - toque.x, dy = t.clientY - toque.y;
  if (!toque.eje && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) toque.eje = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  if (toque.eje !== 'x') return;
  e.preventDefault();
  toque.dx = dx;
  toque.fr.style.transform = `translateX(${Math.min(0, Math.max(-150, toque.base + dx))}px)`;
}, { passive: false });
document.addEventListener('touchend', () => {
  if (!toque) return;
  const { fr, base, dx, eje } = toque; toque = null;
  fr.style.transition = '';
  if (eje !== 'x') { fr.style.transform = base ? 'translateX(-132px)' : ''; return; }
  ultimoDesliz = Date.now();
  const abrir = base + dx < -60, d = fr.parentElement;
  cerrarDeslices(d);
  d.classList.toggle('abierto', abrir); fr.style.transform = abrir ? 'translateX(-132px)' : '';
});

// Deslizar la hoja hacia abajo para cerrarla
let arrastre = null;
document.addEventListener('touchstart', e => {
  const asa = e.target.closest('#hoja .asa'); if (!asa) return;
  arrastre = { y: e.touches[0].clientY, p: asa.parentElement };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!arrastre) return;
  const dy = Math.max(0, e.touches[0].clientY - arrastre.y);
  arrastre.p.style.transform = `translateY(${dy}px)`; arrastre.dy = dy;
}, { passive: true });
document.addEventListener('touchend', () => {
  if (!arrastre) return;
  const { p, dy } = arrastre; arrastre = null;
  if (dy > 90) ACC.cerrarHoja(); else p.style.transform = '';
});

// ---------- 🔍 Buscar mientras escribes ----------
document.addEventListener('input', e => {
  if (e.target.id !== 'busca') return;
  busqueda = e.target.value;
  let t = pintarColor(resultadosBusqueda());
  if (oculto()) t = t.replace(/\$\d[\d.]*/g, () => '$•••');
  $('busres').innerHTML = t;
});

// ---------- 🔒 PIN ----------
let pinModo = null, pinTxt = '', pinPrimero = '', ocultoDesde = 0;
async function hashPin(p) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rinde:' + p));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch { return 'x' + btoa('rinde:' + p); }
}
const TEXTO_PIN = { abrir: 'Escribe tu PIN', crear: 'Crea un PIN de 4 números', repetir: 'Escríbelo otra vez', quitar: 'Escribe tu PIN para quitarlo', cambiar: 'Escribe tu PIN actual' };
function pintarCandado(error = '') {
  const c = $('candado'); c.hidden = !pinModo;
  document.documentElement.classList.toggle('bloqueado', pinModo === 'abrir');
  if (!pinModo) { c.innerHTML = ''; return; }
  c.innerHTML = `<div class="candado"><div class="logo" aria-hidden="true">r<span>ı<i></i></span>nde</div>
    <p class="${error ? 'error' : ''}">${error || TEXTO_PIN[pinModo]}</p>
    <div class="puntos ${error ? 'tiembla' : ''}">${[0, 1, 2, 3].map(i => `<i class="${i < pinTxt.length ? 'lleno' : ''}"></i>`).join('')}</div>
    <div class="teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-pin="${n}">${n}</button>`).join('')}
      <button data-pin="olvide" class="txt">${pinModo === 'abrir' ? '¿Olvidaste?' : 'Cancelar'}</button><button data-pin="0">0</button><button data-pin="borra" class="txt" aria-label="Borrar">⌫</button></div></div>`;
}
async function teclaPin(k) {
  if (k === 'borra') { pinTxt = pinTxt.slice(0, -1); return pintarCandado(); }
  if (k === 'olvide') {
    if (pinModo !== 'abrir') { pinModo = null; pinTxt = ''; pintarCandado(); return pintar(); }
    if (confirm('🔒 Sin el PIN no se pueden ver tus datos.\n\nPara quitarlo tengo que BORRAR todos los datos de este celular. Después puedes pegar tu último respaldo.\n\n¿Borrar todo y quitar el PIN?')) {
      try { localStorage.removeItem(CLAVE); localStorage.removeItem('rinde-pin'); } catch {}
      location.reload();
    }
    return;
  }
  if (pinTxt.length >= 4) return;
  pinTxt += k; pintarCandado();
  if (pinTxt.length < 4) return;
  const h = await hashPin(pinTxt), guardado = leerPref('pin', '');
  await new Promise(r => setTimeout(r, 120));
  if (pinModo === 'crear') { pinPrimero = pinTxt; pinTxt = ''; pinModo = 'repetir'; return pintarCandado(); }
  if (pinModo === 'repetir') {
    if (pinTxt !== pinPrimero) { pinTxt = ''; pinModo = 'crear'; return pintarCandado('No coinciden. Crea el PIN otra vez'); }
    guardarPref('pin', h); pinModo = null; pinTxt = ''; pintarCandado(); pintar(); return toast('🔒 PIN activado');
  }
  if (h !== guardado) { pinTxt = ''; return pintarCandado('PIN incorrecto'); }
  pinTxt = '';
  if (pinModo === 'abrir') { pinModo = null; pintarCandado(); return; }
  if (pinModo === 'quitar') { try { localStorage.removeItem('rinde-pin'); } catch {} pinModo = null; pintarCandado(); pintar(); return toast('🔓 PIN quitado'); }
  if (pinModo === 'cambiar') { pinModo = 'crear'; return pintarCandado(); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pin]'); if (b) teclaPin(b.dataset.pin); });
document.addEventListener('keydown', e => {
  if (!pinModo) return;
  if (/^\d$/.test(e.key)) teclaPin(e.key); else if (e.key === 'Backspace') teclaPin('borra');
});
Object.assign(ACC, {
  pinCrear() { pinModo = 'crear'; pinTxt = ''; pintarCandado(); },
  pinCambiar() { pinModo = 'cambiar'; pinTxt = ''; pintarCandado(); },
  pinQuitar() { pinModo = 'quitar'; pinTxt = ''; pintarCandado(); }
});
// Se vuelve a bloquear si sales de la app por más de un minuto
document.addEventListener('visibilitychange', () => {
  if (!leerPref('pin', '')) return;
  if (document.hidden) ocultoDesde = Date.now();
  else if (ocultoDesde && Date.now() - ocultoDesde > 60000 && !pinModo) { pinModo = 'abrir'; pinTxt = ''; pintarCandado(); }
});

// ---------- Pintar: hoja, botón ＋, título al bajar, confeti y logros ----------
let foto = null;
// Lo que se celebra: metas logradas, metas usadas, quincena separada completa y cierres con plata sobrante
function fotoEstado() {
  const k = actual(), x = S.q[k];
  return {
    lograda: S.metas.filter(m => !m.hecha && tieneMeta(m) >= m.total).length,
    hechas: S.metas.filter(m => m.hecha).length,
    separada: x ? suma(listaSeparar(x, k).filter(f => !separado(x)[f[0]]), f => f[2]) < 1 : false,
    sobra: Object.values(S.q).filter(q => q.mas && q.mas.ahorro + q.mas.gustos > 0).length
  };
}
function celebrar() {
  const f = fotoEstado();
  if (foto && (f.lograda > foto.lograda || f.hechas > foto.hechas || (f.separada && !foto.separada) || f.sobra > foto.sobra)) confeti();
  foto = f;
  if (PRUEBA || !S.mes) return;
  const g = logrosGanados(), antes = leerPref('logros', null);
  if (antes === null) return guardarPref('logros', JSON.stringify(g));
  const nuevos = g.filter(id => !JSON.parse(antes).includes(id));
  if (nuevos.length) {
    guardarPref('logros', JSON.stringify(g));
    const l = LOGROS.find(x => x[0] === nuevos[0]);
    // Espera a que se vaya el aviso de lo que acabas de hacer, para no taparlo
    const mostrar = () => { if ($('toast').textContent) return setTimeout(mostrar, 1500); toast(`🏅 ¡Nuevo logro! ${l[1]} ${l[2]}`); confeti([l[1], '🏅', '✨']); };
    setTimeout(mostrar, 600);
  }
}

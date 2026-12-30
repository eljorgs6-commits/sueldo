// ===== Datos: historias (una idea por pantalla) + selector Quincena / Mes / Año =====
let periodo = 'quincena', perAtras = 0, verTodos = false;

// El rango que estás mirando y el anterior, para comparar
function rango(p = periodo, atras = perAtras) {
  const h = hoyF();
  if (p === 'quincena') {
    let k = actual(); for (let i = 0; i < atras; i++) k = mover(k, -1);
    const [a, m, q] = k.split('-');
    return { p, k, prev: mover(k, -1), dentro: f => quin(f) === k, dentroPrev: f => quin(f) === mover(k, -1),
      nombre: `${q === '1' ? '1ra' : '2da'} quincena de ${NOMBRE_MES[Number(m) - 1].toLowerCase()}`, corto: atras ? 'Anterior' : 'Esta',
      dias: () => { const ini = `${a}-${m}-${q === '1' ? '01' : '16'}`, fin = q === '1' ? `${a}-${m}-15` : `${a}-${m}-${dd(ultimo(`${a}-${m}`))}`; return [ini, fin < h ? fin : h]; } };
  }
  if (p === 'mes') {
    let mm = h.slice(0, 7); for (let i = 0; i < atras; i++) mm = mesAnterior(mm);
    return { p, m: mm, dentro: f => f.startsWith(mm), dentroPrev: f => f.startsWith(mesAnterior(mm)), nombre: NOMBRE_MES[Number(mm.slice(5)) - 1].toLowerCase(), corto: atras ? 'Anterior' : 'Este',
      dias: () => { const fin = `${mm}-${dd(ultimo(mm))}`; return [`${mm}-01`, fin < h ? fin : h]; } };
  }
  const y = String(Number(h.slice(0, 4)) - atras);
  return { p, y, dentro: f => f.startsWith(y + '-'), dentroPrev: f => f.startsWith(Number(y) - 1 + '-'), nombre: y, corto: atras ? 'Anterior' : 'Este',
    dias: () => { const fin = `${y}-12-31`; return [`${y}-01-01`, fin < h ? fin : h]; } };
}

// Todo lo que se cuenta en un rango
function cifras(r) {
  const diaDia = c => DIA.includes(c) || IMPREV.includes(c);
  const l = S.pagos.filter(x => !x.ini && r.dentro(x.f)), lp = S.pagos.filter(x => !x.ini && r.dentroPrev(x.f));
  const dd2 = l.filter(x => diaDia(x.c)), gasto = suma(dd2, x => x.m), gastoPrev = suma(lp.filter(x => diaDia(x.c)), x => x.m);
  const porCat = {}, porCatPrev = {}, porDia = {}, porSem = [0, 0, 0, 0, 0, 0, 0], rep = {};
  dd2.forEach(x => { porCat[x.c] = (porCat[x.c] || 0) + x.m; porSem[new Date(x.f + 'T12:00').getDay()] += x.m; const k = simple(x.n); (rep[k] ??= { n: x.n, v: 0, t: 0 }).v++; rep[k].t += x.m; });
  lp.filter(x => diaDia(x.c)).forEach(x => porCatPrev[x.c] = (porCatPrev[x.c] || 0) + x.m);
  l.filter(x => !x.cu).forEach(x => porDia[x.f] = (porDia[x.f] || 0) + x.m);
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
  const [ini, fin] = r.dias(), p0 = primerDia() || hoyF(), desde = p0 > ini ? p0 : ini;
  const diasTotal = fin >= desde ? diasEntre(desde, fin) + 1 : 0, sinGastos = Math.max(0, diasTotal - Object.keys(porDia).filter(f => f >= desde).length);
  const qs = Object.entries(S.q).filter(([k]) => r.p === 'quincena' ? k === r.k : r.p === 'mes' ? k.startsWith(r.m) : k.startsWith(r.y + '-'));
  const separado2 = suma(qs.filter(([, x]) => separado(x).ahorro), ([, x]) => x.plan.ahorro) + suma(qs, ([, x]) => suma(Object.entries(x.plan.metas || {}).filter(([id]) => separado(x)['meta_' + id]), e => e[1]));
  const semMax = porSem.indexOf(Math.max(...porSem)), semProm = suma(porSem, v => v) / 7;
  const sube = cats.map(([c, v]) => [c, v - (porCatPrev[c] || 0), porCatPrev[c] || 0]).sort((a, b) => b[1] - a[1])[0];
  const repe = Object.values(rep).filter(x => x.v >= 3).sort((a, b) => b.t - a.t)[0];
  return { l, gasto, gastoPrev, cats, porDia, sinGastos, separado: separado2, semMax: gasto ? semMax : null, semVeces: semProm ? porSem[semMax] / semProm : 0, sube, repe,
    extra: suma(S.ing.filter(i => r.dentro(i.f)), i => i.m), fijos: suma(l.filter(x => x.c === 'recibos' || x.c === 'creditos'), x => x.m),
    control: r.p === 'quincena' ? control(r.k) : null, caro: Object.entries(porDia).sort((a, b) => b[1] - a[1])[0] };
}

const SEMANA = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
const FONDOS = ['#f7a03c', '#7b55c9', '#2f8f55', '#e0683a', '#5b6bc0', '#b0357a'];

// Las historias: cada una es [fondo, dibujo, título, texto, barra (0-100 o null)]
function historias(r, c) {
  const h = [], cambio = c.gastoPrev ? Math.round((c.gasto - c.gastoPrev) / c.gastoPrev * 100) : null;
  h.push(['#4a2a86', `<span class="big">${cambio === null ? '👋' : cambio <= 0 ? '🙌' : '👀'}</span>`,
    `En tu ${r.p === 'año' ? 'año ' : ''}${r.nombre} gastaste ${pesos(c.gasto)}`,
    cambio === null ? 'En el día a día: comida, pasajes, gustos e imprevistos.' : cambio <= 0 ? `¡Bien ahí! Es ${-cambio}% menos que el periodo anterior.` : `Ojo: es ${cambio}% más que el periodo anterior.`, null]);
  if (c.cats[0]) { const [k, v] = c.cats[0]; h.push([FONDOS[0], `<span class="big">${ecat(k)}</span>`, `${CATS[k][0]} se llevó ${pesos(v)}`, `Es el ${Math.round(v / Math.max(1, c.gasto) * 100)}% de lo que gastaste. Lo que más se te va.`, Math.round(v / Math.max(1, c.gasto) * 100)]); }
  if (c.sube && c.sube[1] > 0 && c.sube[2]) h.push([FONDOS[3], '<span class="big">📈</span>', `${CATS[c.sube[0]][0]} subió ${pesos(c.sube[1])}`, `Pasaste de ${pesos(c.sube[2])} a ${pesos(c.sube[2] + c.sube[1])}. Pilas ahí.`, null]);
  if (c.semMax !== null && c.semVeces >= 1.4) h.push([FONDOS[5], '<span class="big">🔥</span>', `Los ${SEMANA[c.semMax]} son tus días caros`, `Ese día gastas ${c.semVeces >= 1.95 ? 'el doble' : `${c.semVeces.toFixed(1).replace('.', ',')} veces`} de lo normal.`, null]);
  if (c.repe) h.push([FONDOS[4], `<span class="big">🔁</span>`, `${c.repe.n[0].toUpperCase() + c.repe.n.slice(1)}: ${c.repe.v} veces`, `Sumaron ${pesos(c.repe.t)}. Si lo bajas a la mitad te ahorras ${pesos(c.repe.t / 2)}.`, null]);
  if (c.sinGastos) h.push([FONDOS[2], '<span class="big">🧘</span>', `${c.sinGastos} ${c.sinGastos === 1 ? 'día' : 'días'} sin gastar`, c.sinGastos >= 5 ? '¡Qué disciplina! Esos días son los que hacen rendir la plata.' : 'Intenta tener al menos un día sin gastos cada semana.', null]);
  if (c.separado) h.push([FONDOS[1], '<span class="big">🐷</span>', `Separaste ${pesos(c.separado)}`, 'Entre tu ahorro y tus metas. Esa plata ya trabaja para ti.', null]);
  if (c.control !== null) h.push(['#4a2a86', `<span class="big">${carita(c.control)}</span>`, `Tu control: ${c.control}%`, c.control >= 85 ? 'Mandas sobre tu plata. Sigue así.' : c.control >= 60 ? 'Vas bien. Un ajuste pequeño y quedas arriba.' : 'Mira los consejos: ahí está lo que más ayuda.', c.control]);
  return h;
}

// Dona de categorías
function dona(cats, total) {
  if (!total) return '';
  let off = 0;
  const top = cats.slice(0, 5), resto = total - suma(top, x => x[1]), l = resto > 0 ? [...top, ['otros', resto]] : top;
  const arcos = l.map(([k, v]) => { const p = v / total * 100, col = k === 'otros' ? '#9a90ad' : CATS[k][1], a = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${col}" stroke-width="7" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${-off}" transform="rotate(-90 21 21)"/>`; off += p; return a; }).join('');
  return `<div class="k dona"><svg viewBox="0 0 42 42" width="120" height="120" aria-hidden="true"><circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--l)" stroke-width="7"/>${arcos}</svg>
    <div class="ley">${l.map(([k, v]) => `<div class="f"><span><i class="pt" style="background:${k === 'otros' ? '#9a90ad' : CATS[k][1]}"></i>${k === 'otros' ? '📦 Otras' : `${ecat(k)} ${CATS[k][0]}`}</span><b>${Math.round(v / total * 100)}%</b></div>`).join('')}</div></div>`;
}

function vDatos() {
  const r = rango(), c = cifras(r), hs = historias(r, c), k = actual(), p = quincena(k).plan;
  const caja = (e, v, t) => `<div class="res"><span class="e">${e}</span><b>${v}</b><span class="m">${t}</span></div>`;
  const pagos = [...S.pagos].filter(x => !x.ini).sort((a, b) => b.f.localeCompare(a.f));
  // Más detalles: lo que antes estaba suelto en Datos
  const a = enFechaV(hoyF()), anio = a.getFullYear();
  const seis = [5, 4, 3, 2, 1, 0].map(i => { const d = new Date(anio, a.getMonth() - i, 1), m = fecha(d).slice(0, 7); return [MESES[d.getMonth()], suma(Object.entries(S.q).filter(([j, x]) => j.startsWith(m) && separado(x).ahorro), ([, x]) => x.plan.ahorro)]; });
  const partes = [['Día a día', p.dia, '#6B46B5'], ['Recibos', p.rec, '#E07B1A'], ['Créditos', p.cred, '#C73E3A'], ['Metas', p.meta || 0, '#D9A21B'], ['Ahorro', p.ahorro, '#2F8F55'], ['Imprevistos', p.imprev, '#B0357A']], tot = Math.max(1, suma(partes, x => x[1]));
  const sem = [1, 2, 3, 4, 5, 6, 0].map(n => [['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][n], suma(S.pagos.filter(x => !x.ini && DIA.includes(x.c) && r.dentro(x.f) && new Date(x.f + 'T12:00').getDay() === n), x => x.m)]);
  const rep = {}; S.pagos.filter(x => !x.cu && !x.ini).forEach(x => { const q = rep[simple(x.n)] ??= { n: x.n, t: 0, ms: new Set() }; q.t += x.m; q.ms.add(x.f.slice(0, 7)); });
  const rec = Object.values(rep).filter(q => q.ms.size > 1).map(q => [q.n, q.t / q.ms.size]).sort((x, y) => y[1] - x[1]).slice(0, 8);
  return `<div class="h datos-h"><h1>Datos</h1>
    <div class="seg claro">${[['quincena', 'Quincena'], ['mes', 'Mes'], ['año', 'Año']].map(([v, t]) => `<button data-a="periodo" data-v="${v}" aria-pressed="${v === periodo}">${t}</button>`).join('')}</div>
    <div class="chips atras">${[0, 1].map(i => `<button data-a="perAtras" data-v="${i}" aria-pressed="${i === perAtras}">${periodo === 'año' ? rango(periodo, i).y : i ? (periodo === 'mes' ? `Mes anterior (${rango(periodo, i).nombre})` : 'Quincena anterior') : periodo === 'mes' ? `Este mes (${rango(periodo, i).nombre})` : 'Esta quincena'}</button>`).join('')}</div></div>
  ${c.l.length ? `<div class="historias" id="historias" aria-label="Historias de tu ${r.nombre}">
    <div class="barras-h">${hs.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <div class="carrusel">${hs.map(([fondo, dib, t, d, barra], i) => `<div class="historia" style="background:${fondo}" data-i="${i}">
      <div class="dib">${dib}</div><b>${html(t)}</b><span>${html(d)}</span>${barra !== null ? `<div class="bar"><i style="width:${barra}%;background:#fff"></i></div>` : ''}
      <small>${i + 1} de ${hs.length}${i < hs.length - 1 ? ' · desliza →' : ''}</small></div>`).join('')}</div></div>` :
    `<div class="k g" style="text-align:center"><span style="font-size:48px">📊</span><b>Todavía no hay gastos en tu ${r.nombre}</b><span class="m">Anota con el botón ＋ y aquí te cuento la historia de tu plata.</span></div>`}
  ${c.l.length ? `<div class="resumen cuatro">${caja('💸', pesos(c.gasto), 'día a día')}${caja('🐷', pesos(c.separado), 'separado')}${caja('🧘', c.sinGastos, c.sinGastos === 1 ? 'día sin gastos' : 'días sin gastos')}${c.control !== null ? caja(carita(c.control), c.control + '%', 'control') : caja('💰', pesos(c.extra), 'ingresos extra')}</div>
  ${dona(c.cats, c.gasto)}` : ''}
  <div class="k g"><h2>🧾 Movimientos</h2>
    ${pagos.length ? `<input id="busca" type="search" placeholder="🔍 Buscar: rappi, uber, mercado…" value="${html(busqueda)}" autocomplete="off" aria-label="Buscar gastos"><div id="busres">${resultadosBusqueda()}</div><span class="m">Toca un gasto para editarlo o deslízalo ←</span>` : ''}
    ${busqueda.trim() ? '' : (verTodos ? pagos.slice(0, 60) : pagos.slice(0, 6)).map(filaPago).join('') || '<p class="m">Todavía no hay gastos.</p>'}
    ${!busqueda.trim() && pagos.length > 6 ? `<button data-a="verTodos">${verTodos ? 'Ver menos' : `Ver más (${Math.min(60, pagos.length)})`}</button>` : ''}
    ${pagos.length ? `<button data-a="exportar" data-v="periodo">📥 Exportar a Excel (${r.p === 'año' ? 'año ' : ''}${r.nombre})</button>` : ''}</div>
  <details class="k" id="dMas"><summary><b>📊 Más detalles</b></summary><div class="g" style="margin-top:12px">
    <h2>🧭 A dónde va tu quincena</h2><div class="stack">${partes.map(x => `<i style="width:${x[1] / tot * 100}%;background:${x[2]}"></i>`).join('')}</div>
    ${partes.filter(x => x[1]).map(x => `<div class="f"><span><i class="pt" style="background:${x[2]}"></i>${emo(x[0])} ${x[0]}</span><span>${pesos(x[1])} <span class="m">${Math.round(x[1] / tot * 100)}%</span></span></div>`).join('')}
    <h2 style="margin-top:14px">🐷 Ahorro de los últimos 6 meses</h2>${barras(seis, 84)}
    <h2 style="margin-top:14px">🔥 Tus días más caros (${r.nombre})</h2>${barras(sem, 70)}
    <h2 style="margin-top:14px">🔁 Lo que se repite cada mes</h2>${rec.map(q => `<div class="f it"><span>${html(q[0])}</span><b>${pesos(q[1])} al mes</b></div>`).join('') || '<p class="m">Aquí saldrán los gastos que hagas en dos meses distintos.</p>'}
    <h2 style="margin-top:14px">🏅 Tu control en ${anio}</h2><div class="anio">${MESES.map((m, i) => `<div>${m}<div>${[1, 2].map(q => { const v = control(`${anio}-${dd(i + 1)}-${q}`); return `<b class="${v === null ? '' : v >= 80 ? 'bien' : v >= 50 ? 'ojo' : 'mal'}">${v === null ? '–' : v}</b>`; }).join('')}</div></div>`).join('')}</div>
    ${vMetodos(k)}
    ${S.trans.length ? `<h2 style="margin-top:14px">↔️ Entre tus cuentas</h2>${[...S.trans].reverse().slice(0, 15).map(x => `<div class="f it">${ico('↔️')}<span style="flex:1">${html(x.n)}<br><span class="m">${x.f.split('-').reverse().join('/')}</span></span><b>${pesos(x.m)}</b><button class="chico" data-a="quitaTrans" data-v="${html(x.id)}" aria-label="Borrar">🗑️</button></div>`).join('')}` : ''}
  </div></details>`;
}

// ---------- 📥 Exportar a Excel ----------
// Archivo .csv con punto y coma (así lo abre bien Excel en Colombia) y tildes correctas.
function exportar(todo = false) {
  const r = todo ? null : rango(), dentro = f => !r || r.dentro(f);
  const celda = v => { const t = String(v ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const filas = [
    ...S.pagos.filter(p => !p.ini && dentro(p.f)).map(p => [p.f, 'Gasto', p.n, CATS[p.c][0], (NOMBRE_PARTE[PARTE_CAT[p.c]] || (p.cu ? 'Pagos fijos' : '')).replace(/^\S+ /, ''), p.mp ? METODOS[p.mp][0] : '', -p.m]),
    ...S.ing.filter(i => dentro(i.f)).map(i => [i.f, 'Ingreso', i.n, (FUENTES[i.t] || FUENTES.f_otro)[0], [i.r.ahorro && 'Ahorro', i.r.imprev && 'Imprevistos', i.r.gustos && 'Gustos'].filter(Boolean).join(' y '), '', i.m]),
    ...S.trans.filter(x => dentro(x.f)).map(x => [x.f, 'Entre mis cuentas', x.n, '', '', '', 0])
  ].sort((a, b) => a[0].localeCompare(b[0]));
  if (!filas.length) return toast('No hay movimientos para exportar en ese periodo');
  const gastos = suma(filas.filter(f => f[1] === 'Gasto'), f => -f[6]), entradas = suma(filas.filter(f => f[1] === 'Ingreso'), f => f[6]);
  const lineas = [['Fecha', 'Tipo', 'Descripción', 'Categoría', 'Parte', 'Cómo pagué', 'Valor'], ...filas.map(f => [f[0].split('-').reverse().join('/'), ...f.slice(1)]),
    [], ['', '', 'Total gastos', '', '', '', -gastos], ['', '', 'Total ingresos extra', '', '', '', entradas]];
  const csv = '\ufeff' + lineas.map(l => l.map(celda).join(';')).join('\r\n');
  const nombre = `Rinde ${todo ? 'todo' : r.nombre} ${hoyF()}.csv`.replace(/\s+/g, ' ');
  const archivo = new File([csv], nombre, { type: 'text/csv' });
  // En el iPhone abre el menú de compartir: Guardar en Archivos, abrir en Excel, enviar...
  if (navigator.canShare?.({ files: [archivo] })) return navigator.share({ files: [archivo], title: nombre }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast(`📥 Listo: ${filas.length} movimientos en ${nombre}`);
}

Object.assign(ACC, {
  exportar(v) { exportar(v === 'todo'); },
  periodo(v) { periodo = v; perAtras = 0; pintar(); },
  perAtras(v) { perAtras = Number(v); pintar(); },
  verTodos() { verTodos = !verTodos; pintar(); },
  verResumen(v) { hoja = null; guardarPref('resumen-visto', v); periodo = 'mes'; perAtras = 1; vista = 'datos'; pintar(); scrollTo(0, 0); }
});

// Barritas de arriba de las historias: se mueven al deslizar; tocar la derecha pasa a la siguiente
document.addEventListener('scroll', e => {
  const c = e.target; if (!c.classList?.contains('carrusel')) return;
  const i = Math.round(c.scrollLeft / c.clientWidth);
  c.parentElement.querySelectorAll('.barras-h i').forEach((b, j) => b.classList.toggle('on', j <= i));
}, true);
document.addEventListener('click', e => {
  const h = e.target.closest('.historia'); if (!h) return;
  const c = h.parentElement, r = h.getBoundingClientRect(), der = e.clientX > r.left + r.width * .35;
  c.scrollBy({ left: der ? c.clientWidth : -c.clientWidth, behavior: 'smooth' });
});

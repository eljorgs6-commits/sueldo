// ===== 📥 Buzón de Siri =====
// Para que "Oye Siri, pago" registre SIN abrir Rinde.
// Siri deja el gasto en un buzón privado tuyo en GitHub (un comentario en un issue de un repositorio privado).
// Cuando abres Rinde, recoge lo que haya en el buzón, lo registra y lo borra del buzón.
// La clave del buzón se guarda solo en este celular: no va en el respaldo ni en el repositorio público.
// Es opcional: quien no lo configure usa Rinde normal.

const buzon = () => { try { return JSON.parse(localStorage.getItem('rinde-buzon') || 'null'); } catch { return null; } };
const guardarBuzon = b => { try { b ? localStorage.setItem('rinde-buzon', JSON.stringify(b)) : localStorage.removeItem('rinde-buzon'); } catch {} };
const API_GH = 'https://api.github.com/repos/';
const buzonURL = b => `${API_GH}${b.repo}/issues/${b.issue || 1}/comments`;
const cabeceras = b => ({ Authorization: `Bearer ${b.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });

// Lo que dejó Siri: "pago: almuerzo 15 mil", "ingreso: venta 80 mil", "tarjeta: <aviso del banco>" o "sueldo: <aviso del banco>"
function procesarBuzon(texto) {
  const h = String(texto || '').match(/^\s*(pago|tarjeta|ingreso|sueldo)\s*[:=]\s*([\s\S]+)$/i);
  const tipo = h ? h[1].toLowerCase() : 'pago', t = (h ? h[2] : String(texto || '')).trim();
  if (!t) return false;
  if (tipo === 'pago' || tipo === 'tarjeta') {
    if (!leerGasto(t).m) return false;
    registrar(t); return true;
  }
  if (tipo === 'ingreso') {
    const m = leerMonto(conMillones(t)); if (!m) return false;
    let n = leerNombre(conMillones(t)).replace(/^(me )?(entr[oó]|lleg[oó]|recib[ií]|ingreso)\s*/i, '');
    n = n && n !== 'Pago' ? n[0].toUpperCase() + n.slice(1, 60) : 'Otro ingreso';
    sumarIngreso({ n, m, f: hoyF(), k: actual(), t: 'f_otro', dest: 'repartir' }); return true;
  }
  const m = leerMonto(conMillones(t)); if (!m) return false;
  const d = new Date(hoyF() + 'T12:00'); d.setDate(d.getDate() + 4);
  recibir(quin(fecha(d)), m); return true;
}

let revisandoBuzon = false;
async function revisarBuzon(avisar) {
  const b = buzon();
  if (!b?.repo || !b?.token || revisandoBuzon || PRUEBA || !S.mes) return;
  if (navigator.onLine === false) { if (avisar) toast('📥 Sin internet: reviso el buzón cuando vuelva'); return; }
  revisandoBuzon = true;
  try {
    const r = await fetch(buzonURL(b) + '?per_page=100', { headers: cabeceras(b), cache: 'no-store' });
    if (!r.ok) { b.error = r.status; guardarBuzon(b); if (avisar || r.status === 401) toast(errorBuzon(r.status)); if (vista === 'ajustes') pintar(); return; }
    const lista = await r.json();
    let hechos = []; try { hechos = JSON.parse(leerPref('buzon-hechos', '[]')); } catch {}
    let n = 0; const raros = [];
    for (const c of lista) {
      // Si un comentario ya se registró pero no se alcanzó a borrar, no se vuelve a registrar
      if (!hechos.includes(c.id)) {
        if (procesarBuzon(c.body)) n++; else raros.push(String(c.body).slice(0, 40));
        hechos.push(c.id); guardarPref('buzon-hechos', JSON.stringify(hechos.slice(-300)));
      }
      await fetch(`${API_GH}${b.repo}/issues/comments/${c.id}`, { method: 'DELETE', headers: cabeceras(b) }).catch(() => {});
    }
    b.ult = new Date().toISOString(); delete b.error; guardarBuzon(b);
    if (n) { guardar(); pintar(); guardarPref('auto-buzon', hoyF()); }
    if (n || raros.length) toast(`📥 Siri: anoté ${n} ${n === 1 ? 'movimiento' : 'movimientos'}${raros.length ? ` · No entendí: "${raros[0]}"` : ''}`);
    else if (avisar) toast('📥 El buzón está vacío. Todo al día');
  } catch { if (avisar) toast('📥 No pude revisar el buzón. Revisa tu internet'); }
  finally { revisandoBuzon = false; }
}
const errorBuzon = s => s === 401 ? '📥 La clave del buzón no sirve o se venció. Crea una nueva en GitHub' : s === 404 ? '📥 No encuentro el buzón: revisa el nombre del repositorio y que exista el issue #1' : s === 403 ? '📥 La clave no tiene permiso de Issues (lectura y escritura)' : `📥 El buzón respondió con error ${s}`;

async function probarBuzon() {
  const repo = ($('bz_repo')?.value || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
  const token = ($('bz_token')?.value || '').trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast('Escribe el repositorio así: tuusuario/rinde-buzon');
  if (!token) return toast('Pega la clave que creaste en GitHub');
  const b = { repo, token, issue: 1 };
  try {
    const r = await fetch(`${API_GH}${repo}/issues/1`, { headers: cabeceras(b), cache: 'no-store' });
    if (!r.ok) return toast(errorBuzon(r.status));
    guardarBuzon(b); toast('✅ Buzón conectado. Ya puedes armar "Oye Siri, pago" sin abrir Rinde'); pintar(); revisarBuzon(false);
  } catch { toast('No pude conectarme. Revisa tu internet'); }
}

function vBuzonAjustes() {
  const b = buzon(), ok = b?.repo && b?.token;
  const ult = b?.ult ? new Date(b.ult) : null;
  return `<p class="m">Con el buzón, <b>"Oye Siri, pago"</b> registra el gasto <b>sin abrir Rinde</b>. Siri lo deja en un buzón privado tuyo en GitHub y Rinde lo recoge cuando lo abres. Es opcional.</p>
    ${ok ? `<p class="m">${b.error ? `⚠️ ${errorBuzon(b.error)}` : `✅ Conectado a <b>${html(b.repo)}</b>${ult ? ` · revisado ${ult.toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}`}</p>
      <div class="d"><button class="p" data-a="buzonRevisar">📥 Revisar ahora</button><button data-a="ver" data-v="auto">Armar en Siri</button></div>
      <button class="mal" data-a="buzonQuitar">Desconectar el buzón</button>`
    : `<details><summary><b>Cómo crear tu buzón (5 minutos, desde el computador)</b></summary><ol class="pasos">
        <li>Entra a <b>github.com/new</b>. En <b>Repository name</b> escribe <b>rinde-buzon</b>, marca <b>Private</b> y toca <b>Create repository</b>.</li>
        <li>En ese repositorio entra a <b>Issues</b> → <b>New issue</b>. Título: <b>Buzón</b>. Toca <b>Create</b> (queda como el #1).</li>
        <li>Entra a <b>github.com/settings/personal-access-tokens/new</b>. Nombre: <b>Rinde buzón</b>. En <b>Expiration</b> elige la fecha más lejana.</li>
        <li>En <b>Repository access</b> elige <b>Only select repositories</b> → <b>rinde-buzon</b>.</li>
        <li>En <b>Permissions</b> → <b>Repository permissions</b> → <b>Issues</b> → <b>Read and write</b>. Nada más.</li>
        <li>Toca <b>Generate token</b> y copia la clave (empieza por <b>github_pat_</b>). Mándatela al celular por un medio privado (por ejemplo, Notas de iCloud) y bórrala después.</li>
        <li>Pégala aquí abajo junto con el nombre del repositorio y toca <b>Guardar y probar</b>.</li></ol></details>
      <label class="m">Repositorio<input id="bz_repo" placeholder="tuusuario/rinde-buzon" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label class="m">Clave (token)<input id="bz_token" type="password" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <button class="p" data-a="buzonProbar">Guardar y probar</button>`}
    <p class="m">🔒 La clave queda solo en este celular. No va en el respaldo. No se la des a nadie: quien la tenga puede escribir en tu buzón.</p>`;
}

Object.assign(ACC, {
  buzonProbar: probarBuzon,
  buzonRevisar: () => revisarBuzon(true),
  buzonQuitar() { if (!confirm('¿Desconectar el buzón? Siri ya no podrá anotar sin abrir Rinde.')) return; guardarBuzon(null); pintar(); toast('Buzón desconectado'); }
});

// Revisa el buzón al abrir Rinde y cada vez que vuelves a la app
setTimeout(() => revisarBuzon(false), 1200);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') revisarBuzon(false); });
addEventListener('online', () => revisarBuzon(false));

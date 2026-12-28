// ===== Emojis propios de Rinde =====
// Rinde trae sus propios dibujos de emojis (carpeta emoji/) para que se vean IGUAL en iPhone, Android y computador.
// Cada vez que aparece un emoji en pantalla se cambia por su dibujo. Si alguno no tiene dibujo, se queda el del celular.
// Dónde NO se cambia: dentro de listas desplegables, cajas de texto y avisos del sistema (ahí el celular no deja poner dibujos).
const DIBUJOS = /*LISTA*/{"💰":"1f4b0","💰️":"1f4b0","🏠":"1f3e0","🏠️":"1f3e0","🍔":"1f354","🍔️":"1f354","🚌":"1f68c","🚌️":"1f68c","💳":"1f4b3","💳️":"1f4b3","🐷":"1f437","🐷️":"1f437","🎯":"1f3af","🎯️":"1f3af","🛡":"1f6e1","🛡️":"1f6e1","✅":"2705","✅️":"2705","🔥":"1f525","🔥️":"1f525","🎉":"1f389","🎉️":"1f389","📅":"1f4c5","📅️":"1f4c5","↔":"2194","↔️":"2194","↩":"21a9","↩️":"21a9","⏪":"23ea","⏪️":"23ea","⏭":"23ed","⏭️":"23ed","🔁":"1f501","🔁️":"1f501","🔢":"1f522","🔢️":"1f522","🅿":"1f17f","🅿️":"1f17f","➕":"2795","➕️":"2795","➗":"2797","➗️":"2797","⚪":"26aa","⚪️":"26aa","🔴":"1f534","🔴️":"1f534","❤":"2764","❤️":"2764","💜":"1f49c","💜️":"1f49c","🧡":"1f9e1","🧡️":"1f9e1","⭐":"2b50","⭐️":"2b50","✨":"2728","✨️":"2728","⚡":"26a1","⚡️":"26a1","⚠":"26a0","⚠️":"26a0","🛑":"1f6d1","🛑️":"1f6d1","🚨":"1f6a8","🚨️":"1f6a8","🔔":"1f514","🔔️":"1f514","⏰":"23f0","⏰️":"23f0","⌚":"231a","⌚️":"231a","⏳":"23f3","⏳️":"23f3","☀":"2600","☀️":"2600","🌙":"1f319","🌙️":"1f319","🌗":"1f317","🌗️":"1f317","🌎":"1f30e","🌎️":"1f30e","💧":"1f4a7","💧️":"1f4a7","🌋":"1f30b","🌋️":"1f30b","⌨":"2328","⌨️":"2328","⚖":"2696","⚖️":"2696","⚙":"2699","⚙️":"2699","⚽":"26bd","⚽️":"26bd","⛽":"26fd","⛽️":"26fd","✂":"2702","✂️":"2702","✈":"2708","✈️":"2708","✏":"270f","✏️":"270f","✍":"270d","✍️":"270d","☕":"2615","☕️":"2615","🔍":"1f50d","🔍️":"1f50d","🔑":"1f511","🔑️":"1f511","🔒":"1f512","🔒️":"1f512","🔓":"1f513","🔓️":"1f513","🔧":"1f527","🔧️":"1f527","🔨":"1f528","🔨️":"1f528","📶":"1f4f6","📶️":"1f4f6","💾":"1f4be","💾️":"1f4be","📆":"1f4c6","📆️":"1f4c6","📈":"1f4c8","📈️":"1f4c8","📊":"1f4ca","📊️":"1f4ca","📋":"1f4cb","📋️":"1f4cb","📌":"1f4cc","📌️":"1f4cc","📍":"1f4cd","📍️":"1f4cd","📚":"1f4da","📚️":"1f4da","📝":"1f4dd","📝️":"1f4dd","📥":"1f4e5","📥️":"1f4e5","📦":"1f4e6","📦️":"1f4e6","📱":"1f4f1","📱️":"1f4f1","📲":"1f4f2","📲️":"1f4f2","📺":"1f4fa","📺️":"1f4fa","💻":"1f4bb","💻️":"1f4bb","🗑":"1f5d1","🗑️":"1f5d1","🏷":"1f3f7","🏷️":"1f3f7","🧾":"1f9fe","🧾️":"1f9fe","💵":"1f4b5","💵️":"1f4b5","💸":"1f4b8","💸️":"1f4b8","💼":"1f4bc","💼️":"1f4bc","💡":"1f4a1","💡️":"1f4a1","💊":"1f48a","💊️":"1f48a","🩹":"1fa79","🩹️":"1fa79","🩺":"1fa7a","🩺️":"1fa7a","🧪":"1f9ea","🧪️":"1f9ea","🧭":"1f9ed","🧭️":"1f9ed","🧴":"1f9f4","🧴️":"1f9f4","🛞":"1f6de","🛞️":"1f6de","🎚":"1f39a","🎚️":"1f39a","🎟":"1f39f","🎟️":"1f39f","🎤":"1f3a4","🎤️":"1f3a4","🎧":"1f3a7","🎧️":"1f3a7","🎨":"1f3a8","🎨️":"1f3a8","🎬":"1f3ac","🎬️":"1f3ac","🎮":"1f3ae","🎮️":"1f3ae","🎲":"1f3b2","🎲️":"1f3b2","🎵":"1f3b5","🎵️":"1f3b5","🏅":"1f3c5","🏅️":"1f3c5","🥇":"1f947","🥇️":"1f947","🏆":"1f3c6","🏆️":"1f3c6","🎁":"1f381","🎁️":"1f381","🎂":"1f382","🎂️":"1f382","🎊":"1f38a","🎊️":"1f38a","🎓":"1f393","🎓️":"1f393","🕶":"1f576","🕶️":"1f576","👓":"1f453","👓️":"1f453","👕":"1f455","👕️":"1f455","👖":"1f456","👖️":"1f456","👛":"1f45b","👛️":"1f45b","👜":"1f45c","👜️":"1f45c","👟":"1f45f","👟️":"1f45f","💄":"1f484","💄️":"1f484","🧹":"1f9f9","🧹️":"1f9f9","🧺":"1f9fa","🧺️":"1f9fa","🧸":"1f9f8","🧸️":"1f9f8","🛋":"1f6cb","🛋️":"1f6cb","🛍":"1f6cd","🛍️":"1f6cd","🛒":"1f6d2","🛒️":"1f6d2","🌮":"1f32e","🌮️":"1f32e","🌱":"1f331","🌱️":"1f331","🍎":"1f34e","🍎️":"1f34e","🍕":"1f355","🍕️":"1f355","🍗":"1f357","🍗️":"1f357","🍜":"1f35c","🍜️":"1f35c","🍝":"1f35d","🍝️":"1f35d","🍟":"1f35f","🍟️":"1f35f","🍣":"1f363","🍣️":"1f363","🍦":"1f366","🍦️":"1f366","🍩":"1f369","🍩️":"1f369","🍰":"1f370","🍰️":"1f370","🍳":"1f373","🍳️":"1f373","🍷":"1f377","🍷️":"1f377","🍺":"1f37a","🍺️":"1f37a","🍻":"1f37b","🍻️":"1f37b","🍽":"1f37d","🍽️":"1f37d","🍿":"1f37f","🍿️":"1f37f","🥐":"1f950","🥐️":"1f950","🥗":"1f957","🥗️":"1f957","🥘":"1f958","🥘️":"1f958","🥩":"1f969","🥩️":"1f969","🧁":"1f9c1","🧁️":"1f9c1","🧃":"1f9c3","🧃️":"1f9c3","🪴":"1fab4","🪴️":"1fab4","🏡":"1f3e1","🏡️":"1f3e1","🏥":"1f3e5","🏥️":"1f3e5","🏦":"1f3e6","🏦️":"1f3e6","🏪":"1f3ea","🏪️":"1f3ea","🏖":"1f3d6","🏖️":"1f3d6","🛣":"1f6e3","🛣️":"1f6e3","🕳":"1f573","🕳️":"1f573","🚗":"1f697","🚗️":"1f697","🚕":"1f695","🚕️":"1f695","🚚":"1f69a","🚚️":"1f69a","🚆":"1f686","🚆️":"1f686","🚇":"1f687","🚇️":"1f687","🚲":"1f6b2","🚲️":"1f6b2","🛵":"1f6f5","🛵️":"1f6f5","🏍":"1f3cd","🏍️":"1f3cd","🚀":"1f680","🚀️":"1f680","🐶":"1f436","🐶️":"1f436","🐱":"1f431","🐱️":"1f431","🙂":"1f642","🙂️":"1f642","😌":"1f60c","😌️":"1f60c","😎":"1f60e","😎️":"1f60e","😬":"1f62c","😬️":"1f62c","😱":"1f631","😱️":"1f631","🤔":"1f914","🤔️":"1f914","🙈":"1f648","🙈️":"1f648","👀":"1f440","👀️":"1f440","👁":"1f441","👁️":"1f441","👆":"1f446","👆️":"1f446","👋":"1f44b","👋️":"1f44b","🤝":"1f91d","🤝️":"1f91d","🙌":"1f64c","🙌️":"1f64c","💪":"1f4aa","💪️":"1f4aa","💅":"1f485","💅️":"1f485","👶":"1f476","👶️":"1f476","🧒":"1f9d2","🧒️":"1f9d2","💇":"1f487","💇️":"1f487","🙅":"1f645","🙅️":"1f645","🤷":"1f937","🤷️":"1f937","🕺":"1f57a","🕺️":"1f57a","🧘":"1f9d8","🧘️":"1f9d8","🗣":"1f5e3","🗣️":"1f5e3","🦷":"1f9b7","🦷️":"1f9b7","🧠":"1f9e0","🧠️":"1f9e0","🍞":"1f35e","🍞️":"1f35e","🥤":"1f964","🥤️":"1f964","🧋":"1f9cb","🧋️":"1f9cb","🍫":"1f36b","🍫️":"1f36b","🍪":"1f36a","🍪️":"1f36a","🥑":"1f951","🥑️":"1f951","🍌":"1f34c","🍌️":"1f34c","🥛":"1f95b","🥛️":"1f95b","🧀":"1f9c0","🧀️":"1f9c0","🍲":"1f372","🍲️":"1f372","🍸":"1f378","🍸️":"1f378","🥂":"1f942","🥂️":"1f942","🏨":"1f3e8","🏨️":"1f3e8","🏋":"1f3cb","🏋️":"1f3cb","🏊":"1f3ca","🏊️":"1f3ca","🎾":"1f3be","🎾️":"1f3be","🚿":"1f6bf","🚿️":"1f6bf","🔌":"1f50c","🔌️":"1f50c","📞":"1f4de","📞️":"1f4de","🌐":"1f310","🌐️":"1f310","🏫":"1f3eb","🏫️":"1f3eb","🎒":"1f392","🎒️":"1f392","📖":"1f4d6","📖️":"1f4d6","🎸":"1f3b8","🎸️":"1f3b8","🎳":"1f3b3","🎳️":"1f3b3","💍":"1f48d","💍️":"1f48d","💐":"1f490","💐️":"1f490","🎈":"1f388","🎈️":"1f388","🐾":"1f43e","🐾️":"1f43e","🐟":"1f41f","🐟️":"1f41f","🌳":"1f333","🌳️":"1f333","🧳":"1f9f3","🧳️":"1f9f3","🗺":"1f5fa","🗺️":"1f5fa","🏧":"1f3e7","🏧️":"1f3e7","🪙":"1fa99","🪙️":"1fa99","🧮":"1f9ee","🧮️":"1f9ee","📉":"1f4c9","📉️":"1f4c9","🔋":"1f50b","🔋️":"1f50b","🛠":"1f6e0","🛠️":"1f6e0","🍼":"1f37c","🍼️":"1f37c","💉":"1f489","💉️":"1f489","📤":"1f4e4","📤️":"1f4e4","📂":"1f4c2","📂️":"1f4c2","🤖":"1f916","🤖️":"1f916","🔗":"1f517","🔗️":"1f517","🕘":"1f558","🕘️":"1f558","💬":"1f4ac","💬️":"1f4ac","👥":"1f465","👥️":"1f465"}/*FIN*/;
const DIBUJO_RE_TODOS = Object.keys(DIBUJOS).length ? new RegExp(Object.keys(DIBUJOS).sort((a, b) => b.length - a.length).map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gu') : null;
// En Ajustes → Emojis puedes elegir los del celular (en iPhone, los de Apple)
const emojisRinde = () => { try { return localStorage.getItem('rinde-emojis') !== 'celular'; } catch { return true; } };
let DIBUJO_RE = emojisRinde() ? DIBUJO_RE_TODOS : null;
function usarEmojisRinde(si) {
  try { localStorage.setItem('rinde-emojis', si ? 'rinde' : 'celular'); } catch {}
  DIBUJO_RE = si ? DIBUJO_RE_TODOS : null;
  if (si) dibujarEmojis(document.body); else document.querySelectorAll('img.emoji-r').forEach(i => i.replaceWith(i.alt));
}
const NO_DIBUJAR = 'script,style,textarea,option,select,title,svg,[contenteditable],.sin-dibujo';
function dibujarTexto(n) {
  const p = n.parentElement; if (!p || p.closest(NO_DIBUJAR)) return;
  const t = n.data; DIBUJO_RE.lastIndex = 0; if (!DIBUJO_RE.test(t)) return;
  const fr = document.createDocumentFragment(); let i = 0;
  t.replace(DIBUJO_RE, (m, pos) => {
    if (pos > i) fr.append(t.slice(i, pos));
    const im = document.createElement('img');
    im.className = 'emoji-r'; im.alt = m; im.draggable = false; im.decoding = 'sync';
    im.src = 'emoji/' + DIBUJOS[m] + '.svg';
    im.onerror = () => im.replaceWith(m);
    fr.append(im); i = pos + m.length;
  });
  if (i < t.length) fr.append(t.slice(i));
  n.replaceWith(fr);
}
function dibujarEmojis(raiz) {
  if (!DIBUJO_RE || !raiz) return;
  if (raiz.nodeType === 3) return dibujarTexto(raiz);
  if ((raiz.nodeType !== 1 && raiz.nodeType !== 11) || raiz.closest?.(NO_DIBUJAR)) return;
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), lista = [];
  while (w.nextNode()) lista.push(w.currentNode);
  lista.forEach(dibujarTexto);
}
// Vigila la pantalla: todo lo nuevo que aparece (pestañas, hoja, avisos) se dibuja solo
if (DIBUJO_RE_TODOS) {
  dibujarEmojis(document.body);
  new MutationObserver(ms => DIBUJO_RE && ms.forEach(m => m.type === 'characterData' ? dibujarTexto(m.target) : m.addedNodes.forEach(dibujarEmojis)))
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}

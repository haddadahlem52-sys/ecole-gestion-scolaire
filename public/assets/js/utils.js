// Utilitaires : esc, $, toast, today, journal, doc()
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const live = k => db[k].filter(x => !x.del && vis(k, x));
const nom = (k, id) => (db[k].find(x => x.id == id) || {}).nom || '—';
const $ = s => document.querySelector(s);
const today = () => new Date().toISOString().slice(0, 10);
function toast(t) { const el = $('#toast'); el.textContent = t; el.style.display = 'block'; setTimeout(() => el.style.display = 'none', 3200); }
const journal = (u, ent, avant, apres) => db.log.unshift({d: new Date().toLocaleString('fr-FR'), u: ROLES[role], ent, avant, apres});


// ---------- Documents imprimables (bulletin, reçu, accès) ----------
function doc(html) { $('#frm').innerHTML = `<div>${html}</div><div class="bar noprint"><button class="btn alt" value="x" formnovalidate>Fermer</button><button class="btn" type="button" onclick="window.print()">Imprimer / enregistrer en PDF</button></div>`; $('#dlg').showModal(); }

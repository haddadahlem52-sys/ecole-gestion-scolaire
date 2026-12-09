// Navigation (menus, routeur go) et démarrage
// ---------- Navigation ----------
const IC = {dash:'🏠',eleves:'🧒',classes:'🏫',matieres:'📚',notes:'⭐',paiements:'💰',devoirs:'✏️',messages:'💌',enseignants:'👩‍🏫',salles:'🚪',edt:'🗓️',absences:'📝',preins:'🎒',enfants:'👨‍👩‍👧'};
IC.users = '🔑'; IC.demandes = '📨'; IC.liens = '🔗'; IC.mesnotes = '⭐'; IC.mesbulletins = '📄'; IC.mesabsences = '📝';
const LBL = {parent: {notes: 'Notes et bulletins'}, enseignant: {matieres: 'Mes matières', notes: 'Notes et évaluations', edt: 'Mon emploi du temps', devoirs: 'Mes devoirs'}}; // libellés propres à chaque rôle
const nbAtt = () => db.demandes.filter(x => !x.del && x.statut == 'En attente').length;
const nbCpt = () => db.users.filter(u => !u.del && u.statut == 'En attente').length, nbDem = () => nbAtt() + nbLiens() + nbCpt(); // demandes en attente : enseignants + parents + comptes
function go(t) {
  if (!TABS[t][1].split(' ').includes(role)) t = 'dash';
  tab = t;
  document.body.classList.add('app');
  $('#nav').innerHTML = `<div class="nav-title">Menu<b>Espace ${ROLES[role]}</b></div>` + Object.entries(TABS).filter(([, v]) => v[1].split(' ').includes(role)).map(([k, v]) => `<button data-t="${k}" aria-current="${k == t}"><span class="ic" aria-hidden="true">${IC[k] || '•'}</span><span class="tx">${(LBL[role] || {})[k] || v[0]}</span>${k == 'demandes' && nbDem() ? `<span class="cnt">${nbDem()}</span>` : ''}</button>`).join('') + `<div class="nav-foot">Année scolaire ${AN}</div>`;
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go(b.dataset.t));
  if (role == 'parent') enfantCourant();
  VIEWS[t]();
  const lb = (LBL[role] || {})[t]; if (lb && $('#main h2')) $('#main h2').textContent = lb;
  if (role == 'parent') barreEnfant(t);
}
function barreEnfant(t) { // choix de l’enfant concerné (si plusieurs) en haut de chaque page de l’espace Parent
  const L = mesEnfants(), e = enfantCourant(); if (!e || t == 'enfants' || t == 'messages' || t == 'preins') return;
  const cn = x => (db.classes.find(c => c.id == x.classe) || {}).nom || '';
  $('#main').insertAdjacentHTML('afterbegin', `<div class="msg noprint">${L.length > 1 ? `<label>Enfant concerné<select id="selEnf">${L.map(x => `<option value="${x.id}" ${x.id == e.id ? 'selected' : ''}>${esc(x.nom)} – ${esc(cn(x))}</option>`).join('')}</select></label>` : `<b>${esc(e.nom)}</b> · ${esc(cn(e))}`}</div>`);
  if ($('#selEnf')) $('#selEnf').onchange = ev => { ENF = +ev.target.value; go(tab); };
}

showChoice();

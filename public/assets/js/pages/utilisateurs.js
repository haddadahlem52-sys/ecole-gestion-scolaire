// Page : utilisateurs
// ---------- Gestion des utilisateurs : catégories, recherche, filtres, pagination ----------
const CATS = [['admin','🧑‍💼','Administration'],['enseignant','👨‍🏫','Enseignants'],['parent','👨‍👩‍👧','Parents'],['eleve','👦','Élèves'],['comptable','💰','Comptables']];
let USEC = 'enseignant', UQ = '', UF = {}, UPAGE = 1, DEMSEC = 'ens'; const UPER = 10;
const statutU = u => u.statut == 'En attente' ? 'En attente' : u.statut == 'Désactivé' ? 'Désactivé' : 'Actif';
const profEns = u => db.enseignants.find(x => !x.del && x.id == u.ens) || db.enseignants.find(x => !x.del && norm(x.nom) == norm(u.par));
const eleveU = u => db.eleves.find(e => !e.del && (u.el ? e.id == u.el : e.nom == u.par));
const enfantsU = u => u.liens ? u.liens.map(l => ({e: db.eleves.find(x => x.id == l.eleve), st: l.statut, lien: l.lien})).filter(x => x.e) : db.eleves.filter(e => !e.del && e.parent == u.par).map(e => ({e, st: 'Acceptée', lien: '—'}));
const nomU = u => u.r == 'enseignant' ? ((profEns(u) || {}).nom || u.par || u.u) : u.r == 'eleve' ? ((eleveU(u) || {}).nom || u.par || u.u) : u.r == 'parent' ? (u.par || u.u) : (u.nomc || u.par || u.u);
const chipU = st => st == 'Actif' ? '<span class="ok">Actif</span>' : st == 'Désactivé' ? '<span class="ko">Désactivé</span>' : 'En attente';
function ligneU(u) { // une ligne = données réelles du compte et de son dossier
  const st = statutU(u), b = {u, st, nom: nomU(u)};
  if (u.r == 'enseignant') { const P = profEns(u), A = P ? affectations(P) : [], M = [...new Set(A.map(a => a.matiere).filter(Boolean))], C = [...new Set(A.map(a => a.classe).filter(Boolean))];
    return {...b, mat: M, cls: C, cells: [esc(b.nom), esc(u.u), M.map(m => esc(nom('matieres', m))).join(', ') || '—', C.map(c => esc(nom('classes', c))).join(', ') || '—'], hay: [b.nom, u.u, ...M.map(m => nom('matieres', m)), ...C.map(c => nom('classes', c))].join(' ')}; }
  if (u.r == 'parent') { const E = enfantsU(u);
    return {...b, enf: E.filter(x => x.st == 'Acceptée').map(x => x.e.id), cells: [esc(b.nom), esc(u.u), esc(u.tel || '—'), E.map(x => esc(x.e.nom) + (x.st == 'Acceptée' ? '' : ' <small>(' + (x.st == 'Refusée' ? 'refusé' : 'en attente') + ')</small>')).join('<br>') || '—'], hay: [b.nom, u.u, u.tel, u.email, ...E.map(x => x.e.nom)].join(' ')}; }
  if (u.r == 'eleve') { const e = eleveU(u) || {}, c = db.classes.find(x => x.id == e.classe) || {};
    return {...b, niv: c.niveau || '', cls: [e.classe], cells: [esc(b.nom), esc(u.u), esc(c.niveau || '—'), esc(c.nom || '—')], hay: [b.nom, u.u, c.nom].join(' ')}; }
  if (u.r == 'admin') return {...b, fonc: u.fonction || '', cells: [esc(b.nom), esc(u.u), esc(u.fonction || '—')], hay: [b.nom, u.u, u.fonction].join(' ')};
  return {...b, cells: [esc(b.nom), esc(u.u)], hay: [b.nom, u.u].join(' ')};
}
const HEADS_U = {admin: ['Nom','Identifiant','Fonction'], enseignant: ['Nom complet','Identifiant','Matières','Classes affectées'], parent: ['Nom','Identifiant','Téléphone','Enfants associés'], eleve: ['Nom','Identifiant','Niveau','Classe'], comptable: ['Nom','Identifiant']};
function filtresU(R) { // filtres adaptés à chaque catégorie, construits à partir des données réelles
  const st = ['st', 'Statut', ['Actif', 'En attente', 'Désactivé'].map(x => [x, x])], cl = ['cls', 'Classe', db.classes.filter(c => !c.del).map(c => [c.id, c.nom])];
  if (USEC == 'enseignant') return [['mat', 'Matière', matieresActives().map(m => [m.id, m.nom])], cl, st];
  if (USEC == 'eleve') return [['niv', 'Niveau', NIVEAUX.map(n => [n, n])], cl, st];
  if (USEC == 'parent') { const seen = new Map(); R.forEach(r => (r.enf || []).forEach(id => seen.set(id, nom('eleves', id)))); return [['enf', 'Enfant associé', [...seen]], st]; }
  if (USEC == 'admin') return [['fonc', 'Fonction', [...new Set(R.map(r => r.fonc).filter(Boolean))].map(f => [f, f])], st];
  return [st];
}
const okF = r => (!UF.mat || (r.mat || []).includes(+UF.mat)) && (!UF.cls || (r.cls || []).includes(+UF.cls)) && (!UF.niv || r.niv == UF.niv) && (!UF.enf || (r.enf || []).includes(+UF.enf)) && (!UF.fonc || r.fonc == UF.fonc) && (!UF.st || r.st == UF.st);
function usersView() {
  const U = db.users.filter(u => !u.del), cnt = r => U.filter(u => u.r == r).length;
  $('#main').innerHTML = `<div class="bar"><div><h2>Gestion des utilisateurs</h2><p class="hello" style="margin:0">Gérer les comptes et les accès à l’application.</p></div><button class="btn" id="add">+ Ajouter un utilisateur</button></div>
    <div class="stats"><div class="stat"><b>${U.length}</b><span>Total utilisateurs</span></div><div class="stat"><b>${U.filter(u => statutU(u) == 'Actif').length}</b><span>Comptes actifs</span></div><div class="stat"><b>${nbDem()}</b><span>Demandes en attente</span>${nbDem() ? '<button class="btn alt" id="godem" style="margin-top:6px">Voir les demandes</button>' : ''}</div></div>
    <label>Rechercher un utilisateur<input id="uq" type="search" placeholder="Nom, identifiant, téléphone…" value="${esc(UQ)}"></label>
    <h3>Catégories d’utilisateurs</h3><div class="stats">${CATS.map(([k, i, l]) => `<button class="stat" data-cat="${k}" aria-pressed="${k == USEC}" style="cursor:pointer;font:inherit;color:inherit;text-align:center${k == USEC ? ';border-color:var(--sun);background:var(--bg)' : ''}"><b>${i}</b><strong>${l}</strong><span>${cnt(k)} utilisateur${cnt(k) > 1 ? 's' : ''}</span></button>`).join('')}</div><div id="ulist"></div>`;
  $('#add').onclick = () => form('users');
  if ($('#godem')) $('#godem').onclick = () => go('demandes');
  $('#uq').oninput = e => { UQ = e.target.value; UPAGE = 1; listeU(); };
  document.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { USEC = b.dataset.cat; UF = {}; UPAGE = 1; go('users'); });
  listeU();
}
function listeU() {
  const q = norm(UQ), cat = CATS.find(c => c[0] == USEC);
  const tous = db.users.filter(u => !u.del && u.r == USEC).map(ligneU), F = filtresU(tous);
  const R = tous.filter(okF).filter(r => !q || norm(r.hay).includes(q));
  const pages = Math.max(1, Math.ceil(R.length / UPER)); UPAGE = Math.min(UPAGE, pages);
  const vue = R.slice((UPAGE - 1) * UPER, UPAGE * UPER);
  const acts = r => { const u = r.u, moi = u.id == ME.id;
    return `<button class="btn alt" data-uv="${u.id}">Consulter</button>` + (u.r != 'eleve' ? `<button class="btn alt" data-ue="${u.id}">Modifier</button>` : '')
      + (r.st == 'En attente' ? `<button class="btn" data-uo="${u.id}">Valider</button>` : moi ? '' : `<button class="btn alt" data-ut="${u.id}">${r.st == 'Désactivé' ? 'Activer' : 'Désactiver'}</button>`)
      + (u.r != 'eleve' && !moi ? `<button class="btn del" data-ud="${u.id}">Supprimer</button>` : ''); };
  const sansCompte = USEC == 'eleve' ? db.eleves.filter(e => !e.del && !compteEleve(e.id)).length : 0;
  $('#ulist').innerHTML = `<h3>${cat[1]} ${cat[2]}</h3><div>${F.map(([k, l, opts]) => `<label style="display:inline-block;min-width:170px;margin-right:10px">${l}<select data-f="${k}"><option value="">Tous</option>${opts.map(([v, t]) => `<option value="${esc(v)}" ${UF[k] == v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="wrap"><table><thead><tr>${HEADS_U[USEC].map(h => `<th>${h}</th>`).join('')}<th>Statut</th><th>Actions</th></tr></thead><tbody>${vue.map(r => `<tr>${r.cells.map(c => `<td>${c}</td>`).join('')}<td>${chipU(r.st)}</td><td class="act">${acts(r)}</td></tr>`).join('') || `<tr><td colspan="${HEADS_U[USEC].length + 2}">${tous.length ? 'Aucun résultat pour cette recherche.' : 'Aucun utilisateur dans cette catégorie.'}</td></tr>`}</tbody></table></div>
    ${pages > 1 ? `<div class="bar noprint" style="margin-top:10px"><small>${(UPAGE - 1) * UPER + 1}–${(UPAGE - 1) * UPER + vue.length} sur ${R.length}</small><span><button class="btn alt" data-pg="-1" ${UPAGE <= 1 ? 'disabled' : ''}>←</button> Page ${UPAGE} / ${pages} <button class="btn alt" data-pg="1" ${UPAGE >= pages ? 'disabled' : ''}>→</button></span></div>` : ''}
    ${sansCompte ? `<p class="note">${sansCompte} élève(s) n’ont pas encore de compte : créez leur accès depuis la page « Élèves ».</p>` : ''}`;
  document.querySelectorAll('[data-f]').forEach(s => s.onchange = () => { UF[s.dataset.f] = s.value; UPAGE = 1; listeU(); });
  document.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { UPAGE += +b.dataset.pg; listeU(); });
  document.querySelectorAll('[data-uv]').forEach(b => b.onclick = () => voirU(b.dataset.uv));
  document.querySelectorAll('[data-ue]').forEach(b => b.onclick = () => form('users', b.dataset.ue));
  document.querySelectorAll('[data-ud]').forEach(b => b.onclick = () => suppr('users', b.dataset.ud));
  document.querySelectorAll('[data-ut]').forEach(b => b.onclick = () => basculerU(b.dataset.ut));
  document.querySelectorAll('[data-uo]').forEach(b => b.onclick = () => validerU(b.dataset.uo));
}
function basculerU(id) { // activer / désactiver un compte (jamais le sien, jamais le dernier administrateur actif)
  const u = db.users.find(x => x.id == id); if (role != 'admin' || !u || u.id == ME.id) return;
  const off = statutU(u) == 'Actif';
  if (off && u.r == 'admin' && !db.users.some(x => !x.del && x.r == 'admin' && x.id != u.id && statutU(x) == 'Actif')) return toast('Il doit rester au moins un administrateur actif.');
  if (off && !confirm('Désactiver le compte de ' + nomU(u) + ' ? Il ne pourra plus se connecter.')) return;
  if (off) u.statut = 'Désactivé'; else delete u.statut;
  journal(0, 'users', '', (off ? 'Compte désactivé : ' : 'Compte activé : ') + u.u); save(); toast(off ? 'Compte désactivé.' : 'Compte activé.'); go('users');
}
function validerU(id) {
  const u = db.users.find(x => x.id == id); if (role != 'admin' || !u || u.statut != 'En attente') return;
  delete u.statut; journal(0, 'users', '', 'Compte validé : ' + u.u); save(); toast('Compte validé.'); go(tab);
}
function refuserU(id) {
  const u = db.users.find(x => x.id == id); if (role != 'admin' || !u || u.statut != 'En attente') return;
  if (!confirm('Refuser et supprimer la demande de compte « ' + u.u + ' » ?')) return;
  u.del = true; journal(0, 'users', '', 'Demande de compte refusée : ' + u.u); save(); go(tab);
}
function comptesAttente() {
  const L = db.users.filter(u => !u.del && u.statut == 'En attente');
  $('#main').innerHTML = `<h2>Comptes en attente</h2><div class="wrap"><table><thead><tr><th>Identifiant</th><th>Rôle</th><th>Décision</th></tr></thead><tbody>${L.map(u => `<tr><td>${esc(u.u)}</td><td>${ROLES[u.r]}</td><td class="act"><button class="btn" data-uo="${u.id}">Valider</button><button class="btn del" data-ur="${u.id}">Refuser</button></td></tr>`).join('') || '<tr><td colspan="3">Aucun compte en attente.</td></tr>'}</tbody></table></div>`;
  document.querySelectorAll('[data-uo]').forEach(b => b.onclick = () => validerU(b.dataset.uo));
  document.querySelectorAll('[data-ur]').forEach(b => b.onclick = () => refuserU(b.dataset.ur));
}
function voirU(id) { // fiche d’un utilisateur (le mot de passe n’est pas affiché)
  const u = db.users.find(x => x.id == id); if (!u) return;
  const L = (k, v) => `<tr><th>${k}</th><td>${v || '—'}</td></tr>`; let rows = L('Nom complet', esc(nomU(u))) + L('Identifiant', esc(u.u)) + L('Rôle', ROLES[u.r]) + L('Statut', statutU(u));
  if (u.r == 'enseignant') { const P = profEns(u) || {}; rows += L('E-mail', esc(P.email)) + L('Téléphone', esc(P.tel)) + L('Spécialité', esc(P.specialite)) + L('Affectations', P.id ? affectations(P).map(a => esc(nom('classes', a.classe)) + ' – ' + esc(nom('matieres', a.matiere))).join('<br>') : ''); }
  if (u.r == 'parent') rows += L('CIN', esc(u.cin)) + L('Téléphone', esc(u.tel)) + L('E-mail', esc(u.email)) + L('Enfants', enfantsU(u).map(x => esc(x.e.nom) + ' (' + esc(x.lien || '—') + ', ' + x.st.toLowerCase() + ')').join('<br>'));
  if (u.r == 'eleve') { const e = eleveU(u) || {}, c = db.classes.find(x => x.id == e.classe) || {}; rows += L('Niveau', esc(c.niveau)) + L('Classe', esc(c.nom)) + L('Parent / tuteur', esc(e.parent)) + L('Téléphone du parent', esc(e.tel)); }
  if (u.r == 'admin' || u.r == 'comptable') rows += L('Fonction', esc(u.fonction));
  $('#frm').innerHTML = `<h3>Fiche utilisateur</h3><table><tbody>${rows}</tbody></table><div class="bar"><button class="btn alt" value="x" formnovalidate>Fermer</button></div>`; $('#dlg').showModal();
}

VIEWS.users = () => { usersView(); };
VIEWS.mesnotes = () => { notesEleve(); };
VIEWS.mesbulletins = () => { bulletinsEleve(); };
VIEWS.mesabsences = () => { absencesEleve(); };

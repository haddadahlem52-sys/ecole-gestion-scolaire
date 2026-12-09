// Page : parents
VIEWS.liensParents = function () {
    const R = []; db.users.filter(u => !u.del && u.r == 'parent').forEach(u => (u.liens || []).forEach((l, i) => R.push({u, l, i})));
    R.sort((a, b) => (a.l.statut == 'En attente' ? 0 : 1) - (b.l.statut == 'En attente' ? 0 : 1) || (b.l.date || '').localeCompare(a.l.date || ''));
    const stat = l => l.statut == 'Acceptée' ? '<span class="ok">Acceptée</span>' : l.statut == 'Refusée' ? '<span class="ko">Refusée</span>' : 'En attente';
    const acts = ({u, l, i}) => l.statut == 'En attente' ? `<button class="btn" data-lk="acc:${u.id}:${i}">Accepter</button><button class="btn del" data-lk="ref:${u.id}:${i}">Refuser</button>` : l.statut == 'Acceptée' ? `<button class="btn del" data-lk="ret:${u.id}:${i}">Retirer</button>` : '';
    const row = r => { const e = db.eleves.find(x => x.id == r.l.eleve) || {}; return `<tr><td>${esc(r.u.par)}<br><small>${esc([r.u.tel, r.u.email].filter(Boolean).join(' · '))}${r.u.cin ? '<br>CIN : ' + esc(r.u.cin) : ''}</small></td><td>${esc(e.nom || '—')}<br><small>${esc(nom('classes', e.classe))} · id : ${esc((compteEleve(e.id) || {}).u || '—')}</small></td><td>${esc(e.parent || '—')}<br><small>${esc(e.tel || '')}</small></td><td>${esc(r.l.lien || '—')}</td><td>${esc(r.l.date || '—')}</td><td>${stat(r.l)}</td><td class="act">${acts(r)}</td></tr>`; };
    $('#main').innerHTML = `<h2>Associations parents ↔ enfants</h2><div class="wrap"><table><thead><tr><th>Parent</th><th>Enfant demandé</th><th>Parent inscrit au dossier</th><th>Lien</th><th>Date</th><th>Statut</th><th>Décision</th></tr></thead><tbody>${R.map(row).join('') || '<tr><td colspan="7">Aucune demande.</td></tr>'}</tbody></table></div><p class="note">Comparez le parent et le téléphone du dossier de l’élève avec les informations saisies avant d’accepter.</p>`;
    document.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => { const [a, u, i] = b.dataset.lk.split(':'); decideLien(a, +u, +i); });
  };

VIEWS.enfants = function () {
    const L = mesEnfants(); let rows = ''; TOUS = true;
    try { rows = L.map(e => { const cl = db.classes.find(c => c.id == e.classe) || {}, ab = live('absences').filter(a => a.eleve == e.id), nA = ab.filter(a => (a.type || 'Absence') == 'Absence').length;
      return `<tr><td>${esc(e.nom)}</td><td>${esc(cl.niveau || '—')}</td><td>${esc(cl.nom || '—')}</td><td>${moyenne(e.id)} / 20</td><td>${nA} / ${ab.length - nA}</td><td>${solde(e.id)} DT</td><td class="act"><button class="btn" data-sel="${e.id}">Voir le suivi</button></td></tr>`; }).join(''); } finally { TOUS = false; }
    $('#main').innerHTML = `<h2>Mes enfants</h2><div class="wrap"><table><thead><tr><th>Enfant</th><th>Niveau</th><th>Classe</th><th>Moyenne</th><th>Absences / retards</th><th>Solde</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="7">Aucun enfant rattaché à votre compte. Contactez l’administration.</td></tr>'}</tbody></table></div><p class="note">Choisissez un enfant pour consulter ses notes, absences, emploi du temps, devoirs et paiements. Vous pouvez changer d’enfant à tout moment depuis chaque page.</p>`;
    const u = db.users.find(x => x.id == ME.id), LL = (u && u.liens) || [], nm = l => { const e = db.eleves.find(x => x.id == l.eleve); return e ? (l.statut == 'Acceptée' ? e.nom : masque(e.nom)) : '—'; };
    $('#main').insertAdjacentHTML('beforeend', `<h3>Associer un enfant</h3><p><button class="btn" id="assoc">+ Associer un autre enfant</button></p>${LL.length ? `<div class="wrap"><table><thead><tr><th>Enfant</th><th>Lien</th><th>Date</th><th>Statut</th></tr></thead><tbody>${LL.map(l => `<tr><td>${esc(nm(l))}</td><td>${esc(l.lien || '—')}</td><td>${esc(l.date || '—')}</td><td>${l.statut == 'Acceptée' ? '<span class="ok">Acceptée</span>' : l.statut == 'Refusée' ? '<span class="ko">Refusée</span>' : 'En attente de vérification'}</td></tr>`).join('')}</tbody></table></div>` : ''}`);
    $('#assoc').onclick = assocForm;
    document.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { if (mesEnfants().some(x => x.id == b.dataset.sel)) { ENF = +b.dataset.sel; go('dash'); } });
  };

// Espace parent : demander l’association d’un autre enfant
function assocForm() {
  const u = role == 'parent' && ME && db.users.find(x => x.id == ME.id); if (!u) return;
  $('#frm').innerHTML = `<h3>Associer un enfant</h3><label>Identifiant de l’élève *<input name="eid" maxlength="20" autocomplete="off"><small class="err" id="e-eid" role="alert"></small></label><p class="note" id="nm">Nom de l’élève : —</p><label>Lien de parenté *<select name="lien">${LIENS.map(l => `<option>${l}</option>`).join('')}</select></label><p class="note">Votre demande sera vérifiée par l’administration.</p><div class="bar"><button class="btn alt" value="x" formnovalidate>Annuler</button><button class="btn" id="oka" value="ok">Envoyer la demande</button></div>`;
  const f = $('#frm'); f.elements.eid.oninput = () => { const e = eleveParIdentifiant(f.elements.eid.value), v = f.elements.eid.value.trim(); $('#nm').textContent = 'Nom de l’élève : ' + (e ? masque(e.nom) + ' – ' + nom('classes', e.classe) : v ? 'identifiant inconnu' : '—'); };
  $('#dlg').showModal();
  $('#oka').onclick = ev => { ev.preventDefault(); const e = eleveParIdentifiant(f.elements.eid.value), er = $('#e-eid');
    if (!e) return er.textContent = '⚠ Identifiant introuvable : vérifiez-le auprès de l’école.';
    if (!u.liens) u.liens = db.eleves.filter(x => !x.del && x.parent == u.par).map(x => ({eleve: x.id, lien: '—', statut: 'Acceptée', date: today()})); // ancien compte : on garde ses enfants actuels
    if (u.liens.some(l => l.eleve == e.id && l.statut != 'Refusée')) return er.textContent = '⚠ Cet enfant est déjà associé ou en attente de vérification.';
    u.liens.push({eleve: e.id, lien: f.elements.lien.value, statut: 'En attente', date: today()});
    journal(0, 'users', '', 'Demande d’association : ' + e.nom); save(); $('#dlg').close(); toast('Demande envoyée à l’administration.'); go('enfants'); };
}
// Administration : accepter, refuser ou retirer une association parent ↔ enfant
function decideLien(act, uid, i) {
  if (role != 'admin') return;
  const u = db.users.find(x => x.id == uid), l = u && u.liens && u.liens[i]; if (!l) return;
  const e = db.eleves.find(x => x.id == l.eleve);
  if (act == 'ret') { if (!confirm('Retirer l’association de ' + u.par + ' avec ' + (e ? e.nom : 'cet enfant') + ' ?')) return; u.liens.splice(i, 1); journal(0, 'users', '', 'Association retirée : ' + u.par); }
  else { const ok = act == 'acc'; l.statut = ok ? 'Acceptée' : 'Refusée';
    db.messages.push({id: ++db.n, de: 'admin', a: 'parent', pour: u.u, eleve: l.eleve, objet: 'Association ' + (ok ? 'acceptée' : 'refusée') + ' – ' + (e ? e.nom : ''), corps: ok ? 'Votre demande est acceptée : vous pouvez suivre la scolarité de votre enfant dans votre espace.' : 'Votre demande n’a pas pu être validée. Contactez l’administration de l’école.', date: today(), masque: []});
    journal(0, 'users', '', 'Association ' + (ok ? 'acceptée' : 'refusée') + ' : ' + u.par); }
  save(); DEMSEC = 'par'; go('demandes');
}

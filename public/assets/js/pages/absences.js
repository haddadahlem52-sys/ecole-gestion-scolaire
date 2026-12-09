// Page : absences
VIEWS.absences = function () {
    const dj = a => live('justifs').filter(j => j.absence == a.id).slice(-1)[0], att = a => { const j = dj(a); return j && j.statut == 'En attente' ? j : null; };
    const statut = a => a.just == 'Oui' ? '<span class="ok">Justifiée</span>' : att(a) ? 'Demande envoyée' : dj(a) ? '<span class="ko">Justification refusée</span>' : '<span class="ko">Non justifiée</span>';
    const prof = role == 'admin' || role == 'enseignant';
    page('absences', 'Absences et retards', ['Élève','Type','Date','Durée','Justification','Motif'], [r => esc(nom('eleves', r.eleve)), r => r.type || 'Absence', r => r.date, r => r.type == 'Retard' && r.minutes ? r.minutes + ' min' : '—', statut, r => esc((dj(r) || {}).motif || '—')],
      r => role == 'parent' && r.just != 'Oui' && !att(r) ? `<button class="btn" data-j="${r.id}">Justifier</button>` : prof && att(r) ? `<button class="btn" data-ja="${att(r).id}">Accepter</button><button class="btn del" data-jr="${att(r).id}">Refuser</button>` : '');
    document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => justifier(b.dataset.j));
    document.querySelectorAll('[data-ja]').forEach(b => b.onclick = () => decideJustif(b.dataset.ja, true));
    document.querySelectorAll('[data-jr]').forEach(b => b.onclick = () => decideJustif(b.dataset.jr, false));
  };

function justifier(id) { // le parent envoie une demande ; seule l’école modifie le dossier
  if (role != 'parent') return;
  const a = live('absences').find(x => x.id == id); if (!a) return toast('Absence introuvable.');
  $('#frm').innerHTML = `<h3>Justifier – ${esc(a.type || 'Absence')} du ${esc(a.date)}</h3><label>Motif<textarea name="motif" rows="3" maxlength="300"></textarea><small class="err" id="e-motif" role="alert"></small></label><p class="note">Votre demande est envoyée à l’administration, qui l’accepte ou la refuse.</p><div class="bar"><button class="btn alt" value="x" formnovalidate>Annuler</button><button class="btn" id="okj" value="ok">Envoyer</button></div>`;
  $('#dlg').showModal();
  $('#okj').onclick = ev => { ev.preventDefault(); const m = ($('#frm').elements.motif.value || '').trim().replace(/\s+/g, ' ');
    if (m.length < 5) return $('#e-motif').textContent = '⚠ Indiquez un motif (5 caractères minimum).';
    db.justifs.push({id: ++db.n, absence: a.id, eleve: a.eleve, motif: m, date: today(), statut: 'En attente'});
    db.messages.push({id: ++db.n, de: 'parent', a: 'admin', pu: ME.u, eleve: a.eleve, objet: 'Justification – ' + nom('eleves', a.eleve), corps: `${a.type || 'Absence'} du ${a.date}\nMotif : ${m}`, date: today(), masque: []});
    journal(0, 'justifs', '', 'Demande de justification : ' + nom('eleves', a.eleve)); save(); $('#dlg').close(); toast('Demande de justification envoyée.'); go('absences'); };
}
function decideJustif(id, ok) {
  if (role != 'admin' && role != 'enseignant') return;
  const j = live('justifs').find(x => x.id == id); if (!j || j.statut != 'En attente') return;
  j.statut = ok ? 'Acceptée' : 'Refusée';
  if (ok) { const a = db.absences.find(x => x.id == j.absence); if (a) a.just = 'Oui'; }
  db.messages.push({id: ++db.n, de: role, a: 'parent', eleve: j.eleve, objet: 'Justification ' + (ok ? 'acceptée' : 'refusée') + ' – ' + nom('eleves', j.eleve), corps: `Votre demande du ${j.date} a été ${ok ? 'acceptée' : 'refusée'}.`, date: today(), masque: []});
  journal(0, 'justifs', '', 'Justification ' + (ok ? 'acceptée' : 'refusée') + ' : ' + nom('eleves', j.eleve)); save(); go('absences');
}

function absencesEleve() {
  const e = eleveCourant(); if (!e) return aucunDossier('Mes absences');
  const ab = live('absences').slice().sort((a, b) => b.date.localeCompare(a.date));
  const nA = ab.filter(a => (a.type || 'Absence') == 'Absence'), nR = ab.length - nA.length, nonJ = nA.filter(a => a.just != 'Oui').length;
  const dj = a => live('justifs').filter(j => j.absence == a.id).slice(-1)[0];
  const statut = a => a.just == 'Oui' ? '<span class="ok">Justifiée</span>' : dj(a) && dj(a).statut == 'En attente' ? 'En cours d’examen' : dj(a) ? '<span class="ko">Justification refusée</span>' : '<span class="ko">Non justifiée</span>';
  const rows = ab.map(a => `<tr><td>${esc(a.type || 'Absence')}</td><td>${esc(a.date)}</td><td>${a.type == 'Retard' && a.minutes ? esc(a.minutes) + ' min' : '—'}</td><td>${statut(a)}</td></tr>`).join('') || '<tr><td colspan="4">Aucune absence ni retard.</td></tr>';
  $('#main').innerHTML = `<h2>Mes absences</h2>
    <div class="stats">
      <div class="stat"><b>${nA.length}</b><strong>Absences</strong><span>enregistrées</span></div>
      <div class="stat"><b>${nR}</b><strong>Retards</strong><span>enregistrés</span></div>
      <div class="stat"><b>${nonJ}</b><strong>Non justifiées</strong><span>absences</span></div></div>
    <div class="wrap"><table><thead><tr><th>Type</th><th>Date</th><th>Durée</th><th>Justification</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">Consultation seule : la justification d’une absence est demandée par vos parents à l’école.</p>`;
}

// Page : notes
VIEWS.notes = function () {
    if (role == 'parent') return notesParent();
    page('notes', 'Notes et bulletin', ['Élève','Matière','Note /20','Évaluation','Période'], [r => esc(nom('eleves', r.eleve)), r => esc(nom('matieres', r.matiere)), r => r.note, r => r.type || 'Contrôle continu', r => esc(r.periode || PERIODES[0])]);
    $('#main').insertAdjacentHTML('beforeend', `<h3>${role == 'enseignant' ? 'Moyennes dans mes matières' : 'Moyennes pondérées (coefficients)'}</h3><div class="wrap"><table><tbody>${live('eleves').map(e => `<tr><td>${esc(e.nom)}</td><td class="ok">${moyenne(e.id)} / 20</td><td>${role == 'enseignant' ? '' : `<button class="btn alt" data-b="${e.id}">Bulletin PDF</button>`}</td></tr>`).join('')}</tbody></table></div>`);
  };

function notesParent() {
  const e = enfantCourant(); if (!e) return aucunEnfant('Notes et bulletins');
  const M = matieresActives(), th = t => `<th>${t}</th>`;
  const rows = M.map(m => `<tr><td>${esc(m.nom)}</td><td>${m.coef}</td>${PERIODES.map(q => `<td>${fmt(moyMat(e.id, m.id, q))}</td>`).join('')}<td><b>${fmt(moyMat(e.id, m.id))}</b></td></tr>`).join('');
  const gen = `<tr><th>Moyenne générale</th><th></th>${PERIODES.map(q => th(moyenne(e.id, q))).join('')}${th(moyenne(e.id))}</tr>`;
  const det = live('notes').filter(n => n.eleve == e.id).slice().reverse().map(n => `<tr><td>${esc(nom('matieres', n.matiere))}</td><td>${esc(n.type || 'Contrôle continu')}</td><td>${esc(n.periode || PERIODES[0])}</td><td>${n.note} / 20</td></tr>`).join('') || '<tr><td colspan="4">Aucune note enregistrée.</td></tr>';
  $('#main').innerHTML = `<h2>Notes et bulletins</h2><h3>Résultats par période</h3><div class="wrap"><table><thead><tr><th>Matière</th><th>Coef.</th>${PERIODES.map(th).join('')}<th>Moyenne</th></tr></thead><tbody>${rows}${gen}</tbody></table></div>
    <h3>Bulletins</h3><p>${PERIODES.map(q => `<button class="btn alt" data-b="${e.id}" data-p="${q}">Bulletin ${q}</button>`).join(' ')} <button class="btn" data-b="${e.id}">Bulletin annuel</button></p>
    <h3>Détail des notes</h3><div class="wrap"><table><thead><tr><th>Matière</th><th>Évaluation</th><th>Période</th><th>Note</th></tr></thead><tbody>${det}</tbody></table></div><p class="note">Consultation seule : les notes et bulletins sont saisis par l’école.</p>`;
}

function notesEleve() {
  const e = eleveCourant(); if (!e) return aucunDossier('Mes notes');
  const M = matieresActives(), th = t => `<th>${t}</th>`;
  const rows = M.map(m => `<tr><td>${esc(m.nom)}</td><td>${m.coef}</td>${PERIODES.map(q => `<td>${fmt(moyMat(e.id, m.id, q))}</td>`).join('')}<td><b>${fmt(moyMat(e.id, m.id))}</b></td></tr>`).join('');
  const gen = `<tr><th>Moyenne générale</th><th></th>${PERIODES.map(q => th(moyenne(e.id, q))).join('')}${th(moyenne(e.id))}</tr>`;
  const det = live('notes').slice().reverse().map(n => `<tr><td>${esc(nom('matieres', n.matiere))}</td><td>${esc(n.type || 'Contrôle continu')}</td><td>${esc(n.periode || PERIODES[0])}</td><td>${n.note} / 20</td></tr>`).join('') || '<tr><td colspan="4">Aucune note enregistrée.</td></tr>';
  $('#main').innerHTML = `<h2>Mes notes</h2><h3>Résultats par période</h3><div class="wrap"><table><thead><tr><th>Matière</th><th>Coef.</th>${PERIODES.map(th).join('')}<th>Moyenne</th></tr></thead><tbody>${rows}${gen}</tbody></table></div>
    <h3>Détail de mes notes</h3><div class="wrap"><table><thead><tr><th>Matière</th><th>Évaluation</th><th>Période</th><th>Note</th></tr></thead><tbody>${det}</tbody></table></div><p class="note">Consultation seule : les notes sont saisies par l’école.</p>`;
}

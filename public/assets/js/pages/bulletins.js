// Page : bulletins
function bulletin(id, per) { // per = 'Trimestre n' ou vide (bulletin annuel) ; toujours les 4 matières
  const e = live('eleves').find(x => x.id == id); if (!e) return toast('Accès refusé : bulletin indisponible.');
  const cl = db.classes.find(c => c.id == e.classe) || {}, M = matieresActives(), cell = (m, q) => fmt(moyMat(e.id, m.id, q));
  const head = per ? '<th>Matière</th><th>Coef.</th><th>Note /20</th>' : '<th>Matière</th><th>Coef.</th>' + PERIODES.map(q => `<th>${esc(q)}</th>`).join('') + '<th>Moyenne</th>';
  const rows = M.map(m => per ? `<tr><td>${esc(m.nom)}</td><td>${m.coef}</td><td>${cell(m, per)}</td></tr>` : `<tr><td>${esc(m.nom)}</td><td>${m.coef}</td>${PERIODES.map(q => `<td>${cell(m, q)}</td>`).join('')}<td><b>${cell(m)}</b></td></tr>`).join('');
  const ab = live('absences').filter(a => a.eleve == e.id && (!per || periodeDe(a.date) == per)), nA = ab.filter(a => (a.type || 'Absence') == 'Absence').length;
  doc(`<h3>Bulletin ${per ? '– ' + esc(per) : 'annuel'} – ${esc(e.nom)}</h3><p>${esc(cl.nom || '')} · ${AN}</p><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table><p><b>Moyenne générale : ${moyenne(e.id, per)} / 20</b><br>Absences : ${nA} · Retards : ${ab.length - nA}</p>`);
}

function bulletinsEleve() {
  const e = eleveCourant(); if (!e) return aucunDossier('Mes bulletins');
  const cl = db.classes.find(c => c.id == e.classe) || {};
  $('#main').innerHTML = `<h2>Mes bulletins</h2><p class="hello">${esc(e.nom)} · ${esc(cl.nom || '—')} · ${AN}</p>
    <div class="wrap"><table><thead><tr><th>Période</th><th>Moyenne générale</th><th></th></tr></thead><tbody>${PERIODES.map(q => `<tr><td>${esc(q)}</td><td>${surVingt(moyenne(e.id, q))}</td><td class="act"><button class="btn alt" data-b="${e.id}" data-p="${esc(q)}">Voir le bulletin</button></td></tr>`).join('')}<tr><td><b>Année ${AN}</b></td><td><b>${surVingt(moyenne(e.id))}</b></td><td class="act"><button class="btn" data-b="${e.id}">Bulletin annuel</button></td></tr></tbody></table></div>
    <p class="note">Consultation seule. Dans le bulletin, utilisez « Imprimer / enregistrer en PDF » pour en garder une copie.</p>`;
}

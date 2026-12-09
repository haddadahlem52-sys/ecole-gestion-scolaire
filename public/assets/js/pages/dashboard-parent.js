// Page : dashboard-parent
function dashParent() {
  const e = enfantCourant(); if (!e) return aucunEnfant('Tableau de bord');
  const cl = db.classes.find(c => c.id == e.classe) || {};
  const notes = live('notes').filter(n => n.eleve == e.id).slice().reverse().slice(0, 5);
  const ab = live('absences').filter(a => a.eleve == e.id).slice().sort((a, b) => b.date.localeCompare(a.date));
  const nA = ab.filter(a => (a.type || 'Absence') == 'Absence').length, nonJ = ab.filter(a => (a.type || 'Absence') == 'Absence' && a.just != 'Oui').length;
  const dv = live('devoirs').filter(d => !d.rendus.includes(e.id) && d.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const ul = (items, empty) => `<div class="wrap"><ul class="lst">${items.join('') || `<li>${empty}</li>`}</ul></div>`;
  $('#main').innerHTML = `<h2>Bienvenue, ${esc(ME.par || ME.u)} 👋</h2><p class="hello">Suivi de ${esc(e.nom)}</p>
    <div class="stats">
      <div class="stat"><b>${moyenne(e.id)}</b><strong>Moyenne générale</strong><span>sur 20</span></div>
      <div class="stat"><b>${nA}</b><strong>Absences</strong><span>${nonJ} non justifiée(s)</span></div>
      <div class="stat"><b>${ab.length - nA}</b><strong>Retards</strong><span>enregistrés</span></div>
      <div class="stat"><b>${solde(e.id)} DT</b><strong>Reste à payer</strong><span>frais de scolarité</span></div></div>
    <h3>Informations de l’enfant</h3><div class="wrap"><table><tbody><tr><th>Nom</th><td>${esc(e.nom)}</td></tr><tr><th>Niveau</th><td>${esc(cl.niveau || '—')}</td></tr><tr><th>Classe</th><td>${esc(cl.nom || '—')}</td></tr><tr><th>Année scolaire</th><td>${AN}</td></tr><tr><th>Date de naissance</th><td>${esc(e.naissance || '—')}</td></tr></tbody></table></div>
    <h3>Dernières notes</h3>${ul(notes.map(n => `<li><span>${esc(nom('matieres', n.matiere))} – ${esc(n.type || 'Contrôle continu')} (${esc(n.periode || PERIODES[0])})</span><b>${n.note} / 20</b></li>`), 'Aucune note pour le moment.')}
    <h3>Absences et retards récents</h3>${ul(ab.slice(0, 5).map(a => `<li><span>${a.type || 'Absence'} du ${a.date}${a.type == 'Retard' && a.minutes ? ' (' + a.minutes + ' min)' : ''}</span><small>${a.just == 'Oui' ? 'Justifiée' : 'Non justifiée'}</small></li>`), 'Aucune absence ni retard.')}
    <h3>Devoirs à rendre</h3>${ul(dv.map(d => `<li><span>${esc(d.titre)} – ${esc(nom('matieres', d.matiere))}</span><small>pour le ${d.date}</small></li>`), 'Aucun devoir à rendre.')}`;
}

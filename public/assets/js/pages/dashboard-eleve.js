// Page : dashboard-eleve
// ---------- Espace élève : l’élève ne voit que SES données (étape 2) ----------
// Liste blanche : tout ce qui n’est pas explicitement autorisé est refusé (paiements, enseignants, salles, comptes, demandes…).
function visEleve(k, x) {
  const me = db.eleves.find(e => !e.del && e.id == ME.el); if (!me) return false;
  if (k == 'eleves') return x.id == me.id;
  if (k == 'notes' || k == 'absences' || k == 'justifs') return x.eleve == me.id;
  if (k == 'devoirs' || k == 'creneaux') return x.classe == me.classe;
  if (k == 'classes') return x.id == me.classe;
  if (k == 'matieres') return true; // les 4 matières communes ne sont pas sensibles
  return false;
}
const eleveCourant = () => (ME && role == 'eleve') ? (db.eleves.find(e => !e.del && e.id == ME.el) || null) : null;
const aucunDossier = t => { $('#main').innerHTML = `<h2>${t}</h2><div class="msg">Votre dossier élève est introuvable : contactez l’administration.</div>`; };
const surVingt = v => v === '—' ? '—' : v + ' / 20';
function dashEleve() {
  const e = eleveCourant(); if (!e) return aucunDossier('Tableau de bord');
  const cl = db.classes.find(c => c.id == e.classe) || {};
  const ab = live('absences'), nA = ab.filter(a => (a.type || 'Absence') == 'Absence'), nR = ab.length - nA.length, nonJ = nA.filter(a => a.just != 'Oui').length;
  const dv = live('devoirs').filter(d => !d.rendus.includes(e.id) && d.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
  const notes = live('notes').slice().reverse().slice(0, 5);
  const cr = live('creneaux').slice().sort((a, b) => a.debut.localeCompare(b.debut));
  const now = new Date(), dj = JOURS[now.getDay()], hm = now.toTimeString().slice(0, 5), auj = cr.filter(c => c.jour == dj);
  let nx = auj.find(c => c.fin > hm), quand = '';
  for (let i = 1; i <= 7 && !nx; i++) { quand = JOURS[(now.getDay() + i) % 7]; nx = cr.find(c => c.jour == quand); }
  if (!nx) quand = '';
  const ann = db.messages.filter(m => !m.brouillon && (m.a == 'eleve' || m.a == 'tous') && !m.masque.includes('eleve:' + ME.u)).slice(-3).reverse();
  const ul = (items, empty) => `<div class="wrap"><ul class="lst">${items.join('') || `<li>${empty}</li>`}</ul></div>`;
  $('#main').innerHTML = `<h2>Bienvenue, ${esc(e.nom)} 👋</h2><p class="hello">${esc(cl.nom || '—')} · Année scolaire ${AN}</p>
    <div class="stats">
      <div class="stat"><b>${moyenne(e.id)}</b><strong>Ma moyenne générale</strong><span>sur 20</span></div>
      <div class="stat"><b>${nA.length}</b><strong>Absences</strong><span>${nonJ} non justifiée(s)</span></div>
      <div class="stat"><b>${nR}</b><strong>Retards</strong><span>enregistrés</span></div>
      <div class="stat"><b>${dv.length}</b><strong>Devoirs à rendre</strong><span>à venir</span></div></div>
    <div class="next">Mon prochain cours<br><b>${nx ? `${nx.debut} – ${esc(nom('matieres', nx.matiere))}` : 'Aucun cours programmé'}</b>${nx ? `<br>Enseignant : ${esc(nom('enseignants', nx.ens))} · Salle : ${esc(nom('salles', nx.salle))}${quand ? ' · ' + quand : nx.debut <= hm ? ' · en cours' : ''}` : ''}</div>
    <h3>Mon emploi du temps aujourd’hui</h3>${ul(auj.map(c => `<li><span>${c.debut} – ${c.fin} : ${esc(nom('matieres', c.matiere))}</span><small>${esc(nom('salles', c.salle))}</small></li>`), 'Aucun cours aujourd’hui.')}
    <h3>Mes devoirs à rendre</h3>${ul(dv.slice(0, 3).map(d => `<li><span>${esc(d.titre)} – ${esc(nom('matieres', d.matiere))} (pour le ${esc(d.date)})</span><button class="btn alt" data-go="devoirs">Ouvrir</button></li>`), 'Aucun devoir à rendre.')}
    <h3>Mes dernières notes</h3>${ul(notes.map(n => `<li><span>${esc(nom('matieres', n.matiere))} – ${esc(n.type || 'Contrôle continu')} (${esc(n.periode || PERIODES[0])})</span><b>${n.note} / 20</b></li>`), 'Aucune note pour le moment.')}
    <p><button class="btn alt" data-go="mesnotes">Voir toutes mes notes</button> <button class="btn alt" data-go="mesabsences">Voir mes absences</button></p>
    <h3>Dernières annonces</h3>${ul(ann.map(m => `<li><span>💌 ${esc(ROLES[m.de])} : ${esc(m.objet)}</span><small>${esc(m.date)}</small></li>`), 'Aucune annonce.')}`;
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
}

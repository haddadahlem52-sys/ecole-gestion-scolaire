// Page : paiements
VIEWS.paiements = function () {
    page('paiements', 'Paiements', ['Élève','Montant','Mode','Date','Solde restant','Reçu'], [r => esc(nom('eleves', r.eleve)), r => r.montant + ' DT', r => r.mode, r => r.date, r => solde(r.eleve) + ' DT', r => `<button class="btn alt" data-rc="${r.id}">REC-${r.id} (PDF)</button>`]);
    $('#main').insertAdjacentHTML('beforeend', `<p class="note">Grille tarifaire ${AN} : scolarité ${TARIF} DT. Chaque paiement enregistré envoie automatiquement un message au parent.</p>`);
    if (role == 'parent') { const e = enfantCourant(); if (e) $('#main .wrap').insertAdjacentHTML('beforebegin', `<div class="stats"><div class="stat"><b>${TARIF} DT</b><span>Frais de scolarité ${AN}</span></div><div class="stat"><b>${paye(e.id)} DT</b><span>Déjà payé</span></div><div class="stat"><b>${solde(e.id)} DT</b><span>Reste à payer</span></div></div>`); }
  };

// Notification automatique après paiement (§8.2)
function notifPaiement(p) {
  db.messages.push({id: ++db.n, de:'admin', a:'parent', eleve: p.eleve, objet:'Paiement reçu – ' + nom('eleves', p.eleve),
    corps:`Montant payé : ${p.montant} DT\nDate : ${p.date} – Mode : ${p.mode}\nSolde restant : ${solde(p.eleve)} DT\nReçu n° REC-${p.id} disponible dans le dossier de l’élève.`, date: p.date, masque: []});
  journal(0, 'messages', '', 'Message de paiement envoyé (statut : envoyé)');
  toast('Paiement enregistré, message envoyé au parent.');
}

function relance(id) { if (role == 'eleve') return; db.messages.push({id: ++db.n, de:'admin', a:'parent', eleve: id, objet:'Relance de paiement – ' + nom('eleves', id), corps:`Solde restant à régler : ${solde(id)} DT.`, date: today(), masque: []}); journal(0, 'messages', '', 'Relance envoyée'); save(); toast('Relance envoyée au parent.'); }
function recu(id) {
  if (role == 'eleve') return toast('Accès refusé.'); // aucun accès aux paiements pour l’élève
  const p = db.paiements.find(x => x.id == id);
  doc(`<h3>Reçu REC-${p.id}</h3><p>École Abou el Kacem Chebbi</p><p>Élève : ${esc(nom('eleves', p.eleve))}<br>Montant : ${p.montant} DT<br>Mode : ${p.mode}<br>Date : ${p.date}<br>Solde restant : ${solde(p.eleve)} DT</p>`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-b]'), r = e.target.closest('[data-rc]'); if (b) bulletin(b.dataset.b, b.dataset.p || ''); if (r) recu(r.dataset.rc);
  const v = e.target.closest('[data-vu]'), rl = e.target.closest('[data-rl]');
  if (v) { const d = live('devoirs').find(x => x.id == v.dataset.vu), k = enfantCourant(); if (d && k) { d.vus = d.vus || []; if (!d.vus.includes(k.id)) { d.vus.push(k.id); save(); } } go('devoirs'); }
  if (rl) relance(rl.dataset.rl); });


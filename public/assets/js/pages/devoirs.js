// Page : devoirs
VIEWS.devoirs = function () {
    const me = ME.el || db.eleves[0].id, kid = role == 'parent' ? (enfantCourant() || {}).id : null;
    page('devoirs', 'Devoirs', ['Titre','Matière','Classe','Remise','Statut','Correction'], [r => esc(r.titre), r => esc(nom('matieres', r.matiere)), r => esc(nom('classes', r.classe)), r => r.date,
      r => role == 'parent' || role == 'eleve' ? (r.rendus.includes(role == 'parent' ? kid : me) ? '<span class="ok">Rendu</span>' : r.date < today() ? '<span class="ko">En retard</span>' : '<span class="ko">À rendre</span>') : r.rendus.length ? `<span class="ok">${r.rendus.length} rendu(s)</span>` : r.date < today() ? '<span class="ko">En retard</span>' : '<span class="ko">Non rendu</span>', r => r.date <= today() ? esc(r.correction || '—') : 'Visible après la remise'],
      r => role == 'eleve' ? `<button class="btn" data-r="${r.id}">${r.rendus.includes(me) ? 'Retirer mon dépôt' : 'Déposer mon travail'}</button>` : role == 'parent' ? ((r.vus || []).includes(kid) ? '<span class="ok">Vu</span>' : `<button class="btn" data-vu="${r.id}">Marquer vu</button>`) : '');
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const d = db.devoirs.find(x => x.id == b.dataset.r); d.rendus = d.rendus.includes(me) ? d.rendus.filter(x => x != me) : [...d.rendus, me];
      if (d.rendus.includes(me)) db.messages.push({id: ++db.n, de:'eleve', eu: ME.u, a:'enseignant', ens: d.ens, objet:'Travail déposé', corps:`Nouveau dépôt pour « ${d.titre} ».`, date: today(), masque: []}); save(); go('devoirs'); });
  };

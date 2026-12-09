// Page : preinscriptions
VIEWS.preins = function () {
    page('preins', 'Pré-inscriptions', ['Enfant','Classe souhaitée','Parent','Statut'], [r => esc(r.nom), r => esc(nom('classes', r.classe)), r => esc(r.parent), r => r.statut],
      r => role == 'admin' && r.statut != 'Validée' ? `<button class="btn" data-v="${r.id}">Valider</button>` : '');
    document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const p = db.preins.find(x => x.id == b.dataset.v); p.statut = 'Validée'; const ne = {id: ++db.n, nom: p.nom, classe: p.classe, parent: p.parent}; db.eleves.push(ne); const a = creerAcces(ne); journal(0, 'eleves', '', 'Pré-inscription validée'); save(); go('preins'); ficheAcces(ne, a.u, a.pw); });
  };

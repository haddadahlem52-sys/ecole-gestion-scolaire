// Page : dashboard-admin
VIEWS.dash = function () {
    if (role == 'enseignant') return dashEns();
    if (role == 'parent') return dashParent();
    if (role == 'eleve') return dashEleve();
    const imp = live('eleves').filter(e => solde(e.id) > 0);
    $('#main').innerHTML = `<h2>Tableau de bord</h2><div class="stats">
      <div class="stat"><b>${live('eleves').length}</b><span>élèves inscrits</span></div>
      <div class="stat"><b>${live('classes').length}</b><span>classes</span></div>
      <div class="stat"><b>${live('paiements').reduce((a, p) => a + +p.montant, 0)} DT</b><span>encaissés</span></div>
      <div class="stat"><b>${imp.length}</b><span>soldes à régler</span></div></div>
      ${role == 'admin' || role == 'comptable' ? `<h3>Impayés</h3><div class="wrap"><table><tbody>${imp.map(e => `<tr><td>${esc(e.nom)}</td><td>${esc(e.parent)}</td><td class="ko">${solde(e.id)} DT</td><td><button class="btn alt" data-rl="${e.id}">Relancer</button></td></tr>`).join('') || '<tr><td>Aucun impayé.</td></tr>'}</tbody></table></div>` : ''}
      ${role == 'admin' ? `<h3>Journal des modifications</h3><div class="wrap"><table><tbody>${db.log.slice(0, 6).map(l => `<tr><td>${l.d}</td><td>${l.u}</td><td>${l.ent}</td></tr>`).join('') || '<tr><td>Aucune modification pour le moment.</td></tr>'}</tbody></table></div>` : ''}
      <p class="note">Démo : les données restent dans ce navigateur. ${role == 'admin' ? `<button class="btn alt" id="tf">Modifier le tarif (${TARIF} DT)</button> ` : ''}${role == 'admin' ? '<button class="btn alt" id="rst">Réinitialiser la démo</button>' : ''}</p>`;
    if ($('#tf')) $('#tf').onclick = () => { const v = +prompt('Nouveau tarif de scolarité (DT) :', TARIF); if (v >= 100 && v <= 5000) { TARIF = db.tarif = v; journal(0, 'tarif', '', v + ' DT'); save(); go('dash'); } else if (v) toast('Tarif invalide : saisissez un montant entre 100 et 5000 DT.'); };
    if ($('#rst')) $('#rst').onclick = () => { if (confirm('Effacer les données de démonstration ?')) { const adm = db.users.filter(x => x.r == 'admin'); db = seed(); db.users = adm; db.demandes = []; TARIF = 900; save(); go('dash'); } };
  };

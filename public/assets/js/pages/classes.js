// Page : classes
VIEWS.classes = function () {
    page('classes', 'Classes', ['Classe','Effectif','Année','Enseignants'], [r => esc(r.nom), r => live('eleves').filter(e => e.classe == r.id).length + ' / ' + r.cap, r => r.annee,
      r => db.enseignants.filter(e => !e.del).map(e => affectations(e).filter(a => a.classe == r.id).map(a => esc(e.nom) + ' (' + esc(nom('matieres', a.matiere)) + ')')).flat().join('<br>') || '—'],
      r => `<button class="btn" data-affc="${r.id}">Affecter enseignants</button>`);
    document.querySelectorAll('[data-affc]').forEach(b => b.onclick = () => affecterClasse(b.dataset.affc));
  };

function affecterClasse(cid) { // depuis une classe : ajouter / retirer des enseignants
  if (role != 'admin') return;
  const cl = db.classes.find(x => x.id == cid); if (!cl) return;
  const dessiner = () => {
    const f = $('#frm'), L = [];
    db.enseignants.filter(e => !e.del).forEach(e => (e.affect || []).forEach((a, i) => { if (a.classe == cid) L.push(rowAff(esc(e.nom) + ' – ' + esc(nom('matieres', a.matiere)), e.id + ':' + i)); }));
    f.innerHTML = `<h3>Enseignants de ${esc(cl.nom)}</h3><ul style="padding:0;list-style:none">${L.join('') || '<li>Aucun enseignant affecté.</li>'}</ul>
      <label>Enseignant<select name="e">${optList('enseignants')}</select></label><label>Matière<select name="m">${optList('matieres')}</select></label><small class="err" id="e-aff" role="alert"></small>
      <div class="bar"><button class="btn alt" value="x" formnovalidate>Fermer</button><button class="btn" type="button" id="addaff">Ajouter</button></div><p class="note">Les enseignants liés par l’emploi du temps apparaissent dans la colonne « Enseignants » de la page.</p>`;
    f.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const [eid, i] = b.dataset.rm.split(':'); db.enseignants.find(x => x.id == eid).affect.splice(+i, 1); journal(0, 'enseignants', '', 'Affectation retirée : ' + cl.nom); save(); dessiner(); });
    $('#addaff').onclick = () => { const e = db.enseignants.find(x => x.id == +f.elements.e.value), m = +f.elements.m.value, er = f.querySelector('#e-aff');
      if (!e || !m) return er.textContent = '⚠ Créez d’abord un enseignant et une matière.';
      e.affect = e.affect || [];
      if (e.affect.some(a => a.classe == cid && a.matiere == m)) return er.textContent = '⚠ Cette affectation existe déjà.';
      e.affect.push({classe: cid, matiere: m}); journal(0, 'enseignants', '', 'Affectation ajoutée : ' + e.nom + ' → ' + cl.nom); save(); dessiner(); };
  };
  dessiner(); $('#dlg').addEventListener('close', () => go(tab), {once: true}); $('#dlg').showModal();
}

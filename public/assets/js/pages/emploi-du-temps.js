// Page : emploi-du-temps
VIEWS.edt = function () {
    page('creneaux', 'Emploi du temps', ['Jour','Horaire','Classe','Matière','Enseignant','Salle'], [r => r.jour, r => r.debut + ' – ' + r.fin, r => esc(nom('classes', r.classe)), r => esc(nom('matieres', r.matiere)), r => esc(nom('enseignants', r.ens)), r => esc(nom('salles', r.salle))]);
    const J = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
    $('#main').insertAdjacentHTML('beforeend', `<h3>Vue semaine</h3><div class="week">${J.map(j => `<div><h4>${j}</h4>${live('creneaux').filter(c => c.jour == j).sort((a, b) => a.debut.localeCompare(b.debut)).map(c => `<p><b>${c.debut}–${c.fin}</b><br>${esc(nom('matieres', c.matiere))} · ${esc(nom('classes', c.classe))}<br>${esc(nom('salles', c.salle))}</p>`).join('') || '<small>Libre</small>'}</div>`).join('')}</div>`);
  };

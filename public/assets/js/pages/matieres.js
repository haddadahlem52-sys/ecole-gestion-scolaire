// Page : matieres
VIEWS.matieres = function () {
    page('matieres', 'Matières', ['Matière','Coefficient'], [r => esc(r.nom), r => r.coef]);
    $('#main').insertAdjacentHTML('beforeend', '<p class="note">Ces 4 matières sont communes aux 6 niveaux de l’école. Seul le coefficient peut être modifié.</p>');
  };

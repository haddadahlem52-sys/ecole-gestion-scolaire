// Page : salles
VIEWS.salles = () => page('salles', 'Salles', ['Salle','Capacité','Disponible'], [r => esc(r.nom), r => r.cap, r => r.dispo]);

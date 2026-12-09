// Règles de saisie (check) – à répliquer côté serveur
// ---------- Contrôle de saisie ----------
const NOM = /^[\p{L}][\p{L}\s'’.\-]{1,59}$/u;            // noms de personnes
const LIB = /^[\p{L}\p{N}][\p{L}\p{N}\s'’.\-–]{1,59}$/u;  // libellés (classe, matière, salle)
const M_NOM = 'Lettres uniquement (espaces, tiret et apostrophe autorisés).', M_LIB = 'Lettres, chiffres, espaces et tirets uniquement.';
function check(ent, d, id) {
  const e = {};
  const txt = (k, re, m) => { if (!d[k]) e[k] = 'Ce champ est obligatoire.'; else if (d[k].length < 2) e[k] = 'Minimum 2 caractères.'; else if (!re.test(d[k])) e[k] = m; };
  const nb = (k, min, max, int) => { if (isNaN(d[k])) e[k] = 'Saisissez un nombre.'; else if (d[k] < min || d[k] > max) e[k] = `Valeur comprise entre ${min} et ${max}.`; else if (int && !Number.isInteger(d[k])) e[k] = 'Saisissez un nombre entier.'; };
  const sel = k => { if (isNaN(d[k])) e[k] = 'Faites un choix dans la liste.'; };
  const dup = f => live(ent).some(x => x.id != id && f(x));
  const same = (a, b) => String(a).toLowerCase() == String(b).toLowerCase();
  const eff = c => live('eleves').filter(x => x.classe == c).length;
  if (ent == 'eleves') { txt('nom', NOM, M_NOM); txt('parent', NOM, M_NOM); sel('classe');
    if (!d.naissance) e.naissance = 'Ce champ est obligatoire.'; else if (d.naissance >= today()) e.naissance = 'La date de naissance doit être dans le passé.'; else { const a = (Date.now() - new Date(d.naissance)) / 31557600000; if (a < 3 || a > 18) e.naissance = 'Âge attendu : entre 3 et 18 ans.'; }
    if (!['Fille','Garçon'].includes(d.sexe)) e.sexe = 'Faites un choix dans la liste.';
    d.tel = (d.tel || '').replace(/\s+/g, ' ').trim(); if (!d.tel) e.tel = 'Ce champ est obligatoire.'; else if (!/^\+?\d{8,15}$/.test(d.tel.replace(/\s/g, ''))) e.tel = 'Numéro invalide (8 à 15 chiffres).';
    if (!e.nom && dup(x => same(x.nom, d.nom) && x.classe == d.classe)) e.nom = 'Cet élève existe déjà dans cette classe.'; }
  if (ent == 'classes') { if (!NIVEAUX.includes(d.niveau)) e.niveau = 'Choisissez un niveau dans la liste.';
    d.groupe = (d.groupe || '').trim().toUpperCase(); if (d.groupe && !/^[A-Z0-9]{1,2}$/.test(d.groupe)) e.groupe = '1 ou 2 caractères (ex. A, B).';
    nb('cap', 1, 40, true);
    const m = /^(\d{4})-(\d{4})$/.exec(d.annee || ''); if (!m || +m[2] != +m[1] + 1) e.annee = 'Format attendu : 2026-2027.';
    if (!e.niveau && !e.groupe) { d.nom = labelClasse(d.niveau, d.groupe); if (dup(x => same(x.nom, d.nom) && x.annee == d.annee)) e.niveau = 'Cette classe existe déjà pour cette année.'; }
    if (id && !e.cap && d.cap < eff(id)) e.cap = `Capacité inférieure à l’effectif actuel (${eff(id)}).`; }
  if (ent == 'matieres') nb('coef', 0.5, 10, false);
  if (ent == 'notes') { sel('eleve'); sel('matiere'); nb('note', 0, 20, false); if (!PERIODES.includes(d.periode)) e.periode = 'Choisissez une période.';
    if (role == 'enseignant' && !e.eleve && !e.matiere) { const el = db.eleves.find(x => x.id == d.eleve); if (!el || !affectations(monProfil() || {id: 0}).some(a => a.classe == el.classe && a.matiere == d.matiere)) e.matiere = 'Vous n’enseignez pas cette matière dans la classe de cet élève.'; }
    if (!e.note && Math.round(d.note * 4) != d.note * 4) e.note = 'Utilisez des pas de 0,25 (ex. 14 ou 14,5).';
    if (!e.eleve && !e.matiere && dup(x => x.eleve == d.eleve && x.matiere == d.matiere && (x.type || 'Contrôle continu') == d.type && (x.periode || PERIODES[0]) == d.periode)) e.note = 'Une note existe déjà pour cette évaluation.'; }
  if (ent == 'paiements') { sel('eleve'); nb('montant', 1, 100000, false);
    if (!e.eleve && !e.montant) { const reste = solde(d.eleve) + (id ? +db.paiements.find(x => x.id == id).montant : 0);
      if (reste <= 0) e.eleve = 'Cet élève a déjà tout payé.'; else if (d.montant > reste) e.montant = `Le montant dépasse le solde restant (${reste} DT).`; } }
  if (ent == 'devoirs') { if (!d.titre) e.titre = 'Ce champ est obligatoire.'; else if (d.titre.length < 3) e.titre = 'Minimum 3 caractères.'; sel('matiere'); sel('classe');
    if (role == 'enseignant' && !e.matiere && !e.classe && !affectations(monProfil() || {id: 0}).some(a => a.classe == d.classe && a.matiere == d.matiere)) e.matiere = 'Vous n’enseignez pas cette matière dans cette classe.';
    if (!d.date) e.date = 'Ce champ est obligatoire.'; else if (!id && d.date < today()) e.date = 'La date de remise ne peut pas être dans le passé.'; }
  if (ent == 'enseignants') { txt('nom', NOM, M_NOM);
    if (!e.nom && dup(x => same(x.nom, d.nom))) e.nom = 'Cet enseignant existe déjà.'; }
  if (ent == 'salles') { txt('nom', LIB, M_LIB); nb('cap', 1, 60, true);
    if (!e.nom && dup(x => same(x.nom, d.nom))) e.nom = 'Cette salle existe déjà.'; }
  if (ent == 'creneaux') { ['classe','matiere','ens','salle'].forEach(sel);
    if (!d.debut) e.debut = 'Ce champ est obligatoire.'; if (!d.fin) e.fin = 'Ce champ est obligatoire.';
    if (d.debut && d.fin) { if (d.debut < '07:30' || d.fin > '18:00') e.debut = 'Les cours ont lieu entre 07:30 et 18:00.'; else if (d.debut >= d.fin) e.fin = 'L’heure de fin doit suivre le début.';
      else { const c = live('creneaux').filter(x => x.id != id && x.jour == d.jour && x.debut < d.fin && d.debut < x.fin);
        if (c.some(x => x.ens == d.ens)) e.ens = 'Cet enseignant a déjà un cours sur ce créneau.';
        if (c.some(x => x.salle == d.salle)) e.salle = 'Cette salle est déjà occupée sur ce créneau.';
        if (c.some(x => x.classe == d.classe)) e.classe = 'Cette classe a déjà un cours à cette heure.'; } }
    const s = db.salles.find(x => x.id == d.salle);
    if (s && !e.salle) { if (s.dispo != 'Oui') e.salle = 'Cette salle n’est pas disponible.'; else if (s.cap < eff(d.classe)) e.salle = 'Capacité de la salle insuffisante pour cette classe.'; } }
  if (ent == 'absences') { sel('eleve'); if (!['Absence','Retard'].includes(d.type)) e.type = 'Choisissez un type.'; if (d.type == 'Retard') nb('minutes', 1, 240, true); else d.minutes = null;
    if (!d.date) e.date = 'Ce champ est obligatoire.'; else if (d.date > today()) e.date = 'La date ne peut pas être dans le futur.'; else if (d.date < '2026-09-01') e.date = 'Date antérieure à la rentrée scolaire.';
    if (!e.eleve && !e.date && dup(x => x.eleve == d.eleve && x.date == d.date && (x.type || 'Absence') == d.type)) e.date = 'Déjà enregistré pour cette date.'; }
  if (ent == 'preins') { txt('nom', NOM, M_NOM); txt('parent', NOM, M_NOM); sel('classe');
    if (!e.nom && dup(x => same(x.nom, d.nom) && x.classe == d.classe)) e.nom = 'Une pré-inscription existe déjà pour cet enfant.'; }
  if (ent == 'users') { d.u = (d.u || '').toLowerCase();
    if (d.r == 'eleve') e.r = 'Les comptes élèves sont créés par l’administration depuis la page Élèves.';
    if (!d.u) e.u = 'Ce champ est obligatoire.'; else if (!/^[a-z0-9._-]{3,20}$/.test(d.u)) e.u = '3 à 20 caractères : lettres, chiffres, point, tiret.'; else if (dup(x => x.u == d.u)) e.u = 'Cet identifiant existe déjà.';
    if (!d.p || d.p.length < 6) e.p = 'Minimum 6 caractères.'; else if (!/[A-Za-z]/.test(d.p) || !/\d/.test(d.p)) e.p = 'Le mot de passe doit contenir des lettres et des chiffres.';
    if (d.r == 'parent' && id && (db.users.find(x => x.id == id) || {}).liens) d.par = db.users.find(x => x.id == id).par;
    else if (d.r == 'parent') { const m = live('eleves').find(x => same(x.parent, d.par || ''));
      if (!d.par) e.par = 'Indiquez le parent lié à ses enfants.'; else if (!m) e.par = 'Aucun élève n’a ce parent : vérifiez le nom exact.'; else d.par = m.parent; } else if (d.r == 'enseignant') { const m = live('enseignants').find(x => same(x.nom, d.par || '')); if (!d.par) e.par = 'Indiquez le profil enseignant lié (page Enseignants).'; else if (!m) e.par = 'Aucun enseignant ne porte ce nom : vérifiez le nom exact.'; else { d.par = m.nom; d.ens = m.id; } } else d.par = '';
    if (d.r == 'admin' || d.r == 'comptable') { if (d.nomc && !NOM.test(d.nomc)) e.nomc = M_NOM; if (d.fonction && !LIB.test(d.fonction)) e.fonction = M_LIB; } else { d.nomc = ''; d.fonction = ''; }
    if (id && db.users.find(x => x.id == id).u == ME.u && d.r != 'admin') e.r = 'Vous ne pouvez pas retirer votre propre rôle administrateur.'; }
  return e;
}

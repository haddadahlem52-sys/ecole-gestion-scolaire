// Rôles, droits par menu (TABS / WRITE) et champs des formulaires
// ---------- Rôles (RBAC) ----------
const ROLES = {admin:'Administrateur', enseignant:'Enseignant', parent:'Parent', eleve:'Élève', comptable:'Comptable'};
const TABS = {
  dash:['Tableau de bord','admin enseignant parent eleve comptable'], enfants:['Mes enfants','parent'],
  mesnotes:['Mes notes','eleve'], mesbulletins:['Mes bulletins','eleve'], mesabsences:['Mes absences','eleve'],
  eleves:['Élèves','admin comptable'], classes:['Classes','admin'], matieres:['Matières','admin enseignant'],
  notes:['Notes et bulletin','admin enseignant parent'], paiements:['Paiements','admin comptable parent'],
  enseignants:['Enseignants','admin'], salles:['Salles','admin'], edt:['Emploi du temps','admin enseignant parent eleve'], absences:['Absences et retards','admin enseignant parent'], preins:['Pré-inscription','admin parent'], users:['Utilisateurs','admin'], demandes:['Demandes d’inscription','admin'],
  devoirs:['Devoirs','admin enseignant parent eleve'], messages:['Messagerie','admin enseignant parent eleve comptable']
};
const WRITE = {eleves:'admin',classes:'admin',matieres:'admin',notes:'admin enseignant',paiements:'admin comptable',devoirs:'admin enseignant',enseignants:'admin',salles:'admin',creneaux:'admin',absences:'admin enseignant',preins:'admin parent',users:'admin'};
const NOADD = ['matieres'], NODEL = ['matieres']; // les 4 matières sont fixes : modification du coefficient uniquement
let role = 'admin', tab = 'dash', ME = null, ENF = null, TOUS = false; // ENF : enfant sélectionné (parent) ; TOUS : vue « tous mes enfants »
const can = e => (WRITE[e] || '').split(' ').includes(role);

// ---------- Entités : champs des formulaires ----------
const E = {
  eleves:[['nom','Nom et prénom','text'],['naissance','Date de naissance','date'],['sexe','Sexe','Fille,Garçon'],['classe','Classe','classes'],['parent','Parent / tuteur (nom et prénom)','text'],['tel','Téléphone du parent','tel'],['adresse','Adresse (facultatif)','text'],['medical','Autres informations (facultatif)','text']],
  classes:[['niveau','Niveau','' + NIVEAUX.join(',')],['groupe','Groupe (facultatif, ex. A)','text'],['cap','Capacité maximale','number'],['annee','Année scolaire','text']],
  matieres:[['coef','Coefficient','number']], // nom fixe : seul le coefficient est modifiable
  notes:[['eleve','Élève','eleves'],['matiere','Matière','matieres'],['periode','Période',PERIODES.join(',')],['note','Note sur 20','number'],['type','Évaluation','Contrôle continu,Examen trimestriel']],
  paiements:[['eleve','Élève','eleves'],['montant','Montant (DT)','number'],['mode','Mode de paiement','Espèces,Virement,Mobile money']],
  devoirs:[['titre','Titre','text'],['matiere','Matière','matieres'],['classe','Classe','classes'],['date','Date de remise','date'],['correction','Correction (facultatif)','text']],
  enseignants:[['nom','Nom et prénom','text']], // classes et matières : bouton « Affecter classes »
  salles:[['nom','Nom de la salle','text'],['cap','Capacité','number'],['dispo','Disponible','Oui,Non']],
  creneaux:[['classe','Classe','classes'],['matiere','Matière','matieres'],['ens','Enseignant','enseignants'],['salle','Salle','salles'],['jour','Jour','Lundi,Mardi,Mercredi,Jeudi,Vendredi,Samedi'],['debut','Début','time'],['fin','Fin','time']],
  absences:[['eleve','Élève','eleves'],['type','Type','Absence,Retard'],['date','Date','date'],['minutes','Durée du retard en minutes (retard uniquement)','number'],['just','Justifiée','Non,Oui']],
  preins:[['nom','Nom de l’enfant','text'],['classe','Classe souhaitée','classes'],['parent','Parent / tuteur','text']],
  // Les comptes élèves ne se créent pas ici : ils sont générés depuis la page « Élèves » (bouton « Créer l’accès »)
  users:[['u','Identifiant','text'],['p','Mot de passe (6 caractères minimum)','text'],['r','Rôle','admin,enseignant,parent,comptable'],['par','Parent ou enseignant lié (nom exact ; rôles parent et enseignant)','text'],['nomc','Nom complet (administration et comptabilité)','text'],['fonction','Fonction (facultatif)','text']]
};
const SEL = ['classes','eleves','matieres','enseignants','salles'];
const OPT = ['correction','medical','par','adresse','groupe','minutes','nomc','fonction']; // champs facultatifs

const VIEWS = {}; // une entrée par page, définie dans assets/js/pages/*.js

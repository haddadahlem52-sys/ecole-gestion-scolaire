// Données et stockage (démo : localStorage) – sera remplacé par des appels fetch vers /api
// ---------- Données (démo : stockées dans le navigateur) ----------
let TARIF = 900; const KEY = 'ecole-v2', AN = '2026-2027';
// Organisation pédagogique : 6 niveaux du primaire, 4 matières communes à tous les niveaux
const PERIODES = ['Trimestre 1','Trimestre 2','Trimestre 3']; // 3 trimestres : sept.–déc., janv.–mars, avr.–juin
const NIVEAUX = ['1ère année primaire','2ème année primaire','3ème année primaire','4ème année primaire','5ème année primaire','6ème année primaire'];
const MATIERES = [{id:3,nom:'Arabe',coef:3},{id:4,nom:'Français',coef:3},{id:5,nom:'Mathématiques',coef:2},{id:15,nom:'Anglais',coef:2}];
const seed = () => ({
  n: 40,
  v: 4,
  classes: NIVEAUX.map((nv, i) => ({id: [1,2,16,17,18,19][i], nom: nv, niveau: nv, groupe: '', cap: 25, annee: AN})),
  matieres: MATIERES.map(m => ({...m})),
  eleves: [{id:6,nom:'Yassine Ben Salah',classe:1,parent:'Mme Ben Salah'},{id:7,nom:'Lina Trabelsi',classe:1,parent:'M. Trabelsi'},{id:8,nom:'Amir Gharbi',classe:2,parent:'Mme Gharbi'},{id:27,nom:'Sarra Ben Salah',classe:2,parent:'Mme Ben Salah'}],
  notes: [{id:9,eleve:6,matiere:3,note:16,periode:PERIODES[0]},{id:10,eleve:6,matiere:4,note:14,periode:PERIODES[0]},{id:11,eleve:6,matiere:5,note:18,periode:PERIODES[0]},{id:26,eleve:6,matiere:15,note:15,periode:PERIODES[0]}],
  paiements: [{id:12,eleve:6,montant:300,mode:'Espèces',date:'2026-09-15'}],
  devoirs: [{id:13,titre:'Copier la lettre « ب »',matiere:3,classe:1,date:'2026-11-02',rendus:[],vus:[]}],
  messages: [{id:14,de:'admin',a:'tous',objet:'Rentrée scolaire',corps:'Bienvenue à tous pour la nouvelle année.',date:'2026-09-14',masque:[]}],
  enseignants:[{id:20,nom:'Mme Hamdi',matiere:3,classe:1,annee:AN},{id:21,nom:'M. Jaziri',matiere:5,classe:2,annee:AN}],
  salles:[{id:22,nom:'Salle 1',cap:25,dispo:'Oui'},{id:23,nom:'Salle 2',cap:25,dispo:'Oui'}],
  creneaux:[{id:24,classe:1,matiere:3,ens:20,salle:22,jour:'Lundi',debut:'08:00',fin:'09:00',annee:AN}],
  absences:[{id:25,eleve:6,date:'2026-10-12',just:'Non',type:'Absence',annee:AN},{id:28,eleve:6,date:'2026-11-09',just:'Non',type:'Retard',minutes:15,annee:AN}],
  justifs:[],
  preins:[],
  log: []
});
let db; try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { db = seed(); }
if (db.tarif) TARIF = db.tarif;
if (!db.users) db.users = [{id:30,u:'admin',p:'admin123',r:'admin'}]; // un seul compte au départ : l’administrateur
if (!db.demandes) db.demandes = []; // demandes d’accès des enseignants
db.enseignants.forEach(p => { if (!p.affect) p.affect = []; if (p.classe && p.matiere) { p.affect.push({classe: p.classe, matiere: p.matiere}); p.classe = null; p.matiere = null; } }); // affectations (classe + matière)
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };

// ---------- Migration des anciennes données vers l’organisation « école primaire » ----------
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const labelClasse = (niv, g) => niv + (g ? ' – ' + g : '');
function niveauDe(nm) { // ancien libellé de classe -> numéro de niveau (0 si inconnu)
  const s = norm(nm);
  for (const [k, v] of [['cp',1],['ce1',2],['ce2',3],['cm1',4],['cm2',5]]) if (new RegExp('\\b' + k + '\\b').test(s)) return v;
  const m = /^\s*([1-6])/.exec(s); return m ? +m[1] : 0;
}
function migrer() {
  const remap = {}; // ancien id de matière -> id conservé (0 = matière hors des 4, retirée)
  MATIERES.forEach(M => { // 4 matières communes, sans niveau
    const same = db.matieres.filter(x => !x.del && norm(x.nom) == norm(M.nom));
    let keep = same[0];
    if (!keep) { keep = {id: M.id, nom: M.nom, coef: M.coef}; if (db.matieres.some(x => x.id == keep.id)) keep.id = ++db.n; db.matieres.push(keep); }
    delete keep.niveau; keep.nom = M.nom;
    same.slice(1).forEach(x => { remap[x.id] = keep.id; x.del = true; });
  });
  const garde = new Set(MATIERES.map(m => norm(m.nom)));
  db.matieres.forEach(x => { if (!x.del && !garde.has(norm(x.nom))) { x.del = true; remap[x.id] = 0; } });
  const rm = m => (m in remap ? remap[m] : m);
  ['notes','devoirs','creneaux'].forEach(k => db[k].forEach(x => { const m = rm(x.matiere); if (m === 0) x.del = true; else x.matiere = m; }));
  db.enseignants.forEach(p => { p.affect = (p.affect || []).map(a => ({...a, matiere: rm(a.matiere)})).filter(a => a.matiere); });
  db.classes.forEach(c => { // classes : un niveau du primaire + un groupe facultatif
    if (c.del) return; const n = niveauDe(c.nom); if (!n) return;
    const g = ((/[–-]\s*([A-Za-z0-9]{1,2})\s*$/.exec(c.nom) || [])[1] || '').toUpperCase();
    c.niveau = NIVEAUX[n - 1]; c.groupe = g; c.nom = labelClasse(c.niveau, g);
  });
  NIVEAUX.forEach(n => { if (!db.classes.some(c => !c.del && c.niveau == n)) db.classes.push({id: ++db.n, nom: n, niveau: n, groupe: '', cap: 25, annee: AN}); });
  db.v = 3;
}
function migrer4() { // espace Parent : périodes, retards, justifications, messages ciblés
  db.notes.forEach(n => { if (!n.periode) n.periode = PERIODES[0]; });
  db.absences.forEach(a => { if (!a.type) a.type = 'Absence'; });
  db.devoirs.forEach(d => { if (!d.vus) d.vus = []; });
  if (!db.justifs) db.justifs = [];
  db.messages.forEach(m => { if (m.a == 'parent' && !m.eleve && !m.pour) { const t = /^(?:Paiement reçu|Relance de paiement) – (.+)$/.exec(m.objet || ''), e = t && db.eleves.find(x => x.nom == t[1]); if (e) m.eleve = e.id; } });
  db.v = 4;
}
if ((db.v || 0) < 4) { if ((db.v || 0) < 3) migrer(); migrer4(); save(); }


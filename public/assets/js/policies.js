// Règles « qui voit quoi » (parent) – deviendra api/policies côté serveur
// Un parent ne voit que les données de ses propres enfants
const vis = (k, x) => { if (ME && role == 'enseignant') return visEns(k, x); if (ME && role == 'eleve') return visEleve(k, x);
  if (!ME || role != 'parent') return true;
  const cur = TOUS ? mesEnfants() : mesEnfants().filter(e => e.id == ENF), ids = cur.map(e => e.id); // un parent ne voit que ses propres enfants (l’enfant choisi)
  return k == 'eleves' ? ids.includes(x.id) : ['notes','paiements','absences','justifs'].includes(k) ? ids.includes(x.eleve) : ['devoirs','creneaux'].includes(k) ? cur.some(e => e.classe == x.classe) : k == 'classes' ? cur.some(e => e.classe == x.id) : k == 'preins' ? x.pu == ME.u : true; };
const LIENS = ['Père','Mère','Tuteur légal'];
function mesEnfants() { // enfants dont l’association a été acceptée par l’administration (anciens comptes : rattachement par le nom du parent)
  if (!ME || role != 'parent') return [];
  const u = db.users.find(x => x.id == ME.id);
  if (u && u.liens) { const ok = u.liens.filter(l => l.statut == 'Acceptée').map(l => l.eleve); return db.eleves.filter(e => !e.del && ok.includes(e.id)); }
  return db.eleves.filter(e => !e.del && e.parent == ME.par);
}
const eleveParIdentifiant = id => { const u = db.users.find(x => !x.del && x.r == 'eleve' && x.u == String(id || '').trim().toLowerCase()); return u ? (db.eleves.find(e => !e.del && (u.el ? e.id == u.el : e.nom == u.par)) || null) : null; };
const masque = n => { const t = String(n || '').trim().split(/\s+/); return t[0] + (t.length > 1 ? ' ' + t.slice(1).map(x => x[0].toUpperCase() + '.').join('') : ''); }; // « Yassine B.S. » : le nom complet reste privé
const nbLiens = () => db.users.reduce((a, u) => a + (u.del || u.r != 'parent' ? 0 : (u.liens || []).filter(l => l.statut == 'En attente').length), 0);
function enfantCourant() { const L = mesEnfants(); let e = L.find(x => x.id == ENF); if (!e) { e = L[0] || null; ENF = e ? e.id : null; } return e; }
function msgParent(m) { // messages visibles par un parent : les siens, ceux qui concernent ses enfants, les annonces
  const ids = mesEnfants().map(e => e.id);
  if (m.de == 'parent') return m.pu == ME.u;
  if (m.a == 'parent') return m.pour ? m.pour == ME.u : m.eleve ? ids.includes(m.eleve) : true;
  return m.a == 'tous';
}
const aucunEnfant = t => { const u = ME && db.users.find(x => x.id == ME.id), att = u && (u.liens || []).some(l => l.statut == 'En attente');
  $('#main').innerHTML = `<h2>${t}</h2><div class="msg">${att ? 'Votre demande d’association est en cours de vérification par l’administration. Vous aurez accès au suivi de votre enfant dès qu’elle sera acceptée.' : 'Aucun enfant n’est associé à votre compte. Rendez-vous dans « Mes enfants » pour envoyer une demande d’association.'}</div>`; };

// Moyennes, coefficients, soldes
// ---------- Calculs ----------
const periodeDe = d => { const m = +String(d || '').slice(5, 7); return m >= 9 ? PERIODES[0] : m >= 1 && m <= 3 ? PERIODES[1] : PERIODES[2]; };
const matieresActives = () => db.matieres.filter(m => !m.del);
const fmt = v => v === null ? '—' : v.toFixed(2);
function moyMat(id, mat, per) { // moyenne d’un élève dans une matière : une période, ou l’année (moyenne des périodes notées)
  if (!per) { const v = PERIODES.map(q => moyMat(id, mat, q)).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
  const L = live('notes').filter(n => n.eleve == id && n.matiere == mat && (n.periode || PERIODES[0]) == per);
  return L.length ? L.reduce((a, n) => a + +n.note, 0) / L.length : null;
}
function moyenne(id, per) { // moyenne générale pondérée par les coefficients des 4 matières
  let s = 0, c = 0;
  matieresActives().forEach(m => { const v = moyMat(id, m.id, per); if (v !== null) { s += v * m.coef; c += +m.coef; } });
  return c ? (s / c).toFixed(2) : '—';
}
const paye = id => live('paiements').filter(p => p.eleve == id).reduce((a, p) => a + +p.montant, 0);
const solde = id => TARIF - paye(id);


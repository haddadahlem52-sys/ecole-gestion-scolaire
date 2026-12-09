// Page : enseignants
VIEWS.enseignants = function () {
    page('enseignants', 'Enseignants', ['Nom','Contact','Classes et matières affectées'], [r => esc(r.nom), r => esc([r.email, r.tel].filter(Boolean).join(' · ') || '—'),
      r => affectations(r).map(a => esc(nom('classes', a.classe)) + ' – ' + esc(nom('matieres', a.matiere))).join('<br>') || '<span class="ko">Aucune affectation</span>'],
      r => `<button class="btn" data-aff="${r.id}">Affecter classes</button>`);
    document.querySelectorAll('[data-aff]').forEach(b => b.onclick = () => affecter(b.dataset.aff));
  };

// ---------- Espace enseignant : données limitées à ses propres classes et matières ----------
const JOURS = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const monProfil = () => (ME && role == 'enseignant') ? db.enseignants.find(x => !x.del && x.id == ME.ens) : null;
// Affectations d’un enseignant : couples (classe, matière) définis par l’admin + ceux de ses créneaux
function affectations(p) {
  const L = (p.affect || []).slice();
  if (p.classe || p.matiere) L.push({classe: p.classe, matiere: p.matiere});
  db.creneaux.filter(c => !c.del && c.ens == p.id).forEach(c => L.push({classe: c.classe, matiere: c.matiere}));
  const vu = new Set();
  return L.filter(a => { const k = a.classe + '-' + a.matiere; if (vu.has(k) || !(a.classe || a.matiere)) return false; vu.add(k); return true; });
}
function mesClasses() {
  const p = monProfil(), s = new Set(); if (!p) return s;
  affectations(p).forEach(a => { if (a.classe) s.add(+a.classe); }); return s;
}
function mesMatieres() {
  const p = monProfil(), s = new Set(); if (!p) return s;
  affectations(p).forEach(a => { if (a.matiere) s.add(+a.matiere); }); return s;
}
function visEns(k, x) {
  const p = monProfil(), C = mesClasses(), M = mesMatieres();
  const cls = id => C.has(+id), el = id => { const e = db.eleves.find(y => y.id == id); return !!e && cls(e.classe); };
  if (k == 'eleves') return cls(x.classe);
  if (k == 'classes') return cls(x.id);
  if (k == 'matieres') return M.has(+x.id);
  const P = p ? affectations(p) : [], pr = (c, m) => P.some(a => a.classe == c && a.matiere == m);
  if (k == 'notes') { const e = db.eleves.find(y => y.id == x.eleve); return !!e && pr(e.classe, x.matiere); }
  if (k == 'absences' || k == 'justifs') return el(x.eleve);
  if (k == 'devoirs') return pr(x.classe, x.matiere) && (!x.ens || !p || x.ens == p.id);
  if (k == 'creneaux') return !!p && x.ens == p.id;
  if (k == 'enseignants') return !!p && x.id == p.id;
  return true;
}

// ---------- Affectations (administrateur) : relier enseignants, classes et matières ----------
const optList = k => live(k).map(o => `<option value="${o.id}">${esc(o.nom)}</option>`).join('');
const rowAff = (txt, rm) => `<li style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin:4px 0"><span>${txt}</span><button type="button" class="btn del" data-rm="${rm}">Retirer</button></li>`;
function affecter(id) { // depuis la fiche d’un enseignant : ajouter / retirer des (classe, matière)
  if (role != 'admin') return;
  const p = db.enseignants.find(x => x.id == id); if (!p) return; p.affect = p.affect || [];
  const dessiner = () => {
    const f = $('#frm');
    f.innerHTML = `<h3>Affectations de ${esc(p.nom)}</h3><ul style="padding:0;list-style:none">${p.affect.map((a, i) => rowAff(esc(nom('classes', a.classe)) + ' – ' + esc(nom('matieres', a.matiere)), i)).join('') || '<li>Aucune affectation.</li>'}</ul>
      <label>Classe<select name="c">${optList('classes')}</select></label><label>Matière<select name="m">${optList('matieres')}</select></label><small class="err" id="e-aff" role="alert"></small>
      <div class="bar"><button class="btn alt" value="x" formnovalidate>Fermer</button><button class="btn" type="button" id="addaff">Ajouter l’affectation</button></div><p class="note">Les créneaux de l’emploi du temps ajoutent aussi des classes à l’enseignant.</p>`;
    f.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { p.affect.splice(+b.dataset.rm, 1); journal(0, 'enseignants', '', 'Affectation retirée : ' + p.nom); save(); dessiner(); });
    $('#addaff').onclick = () => { const c = +f.elements.c.value, m = +f.elements.m.value, er = f.querySelector('#e-aff');
      if (!c || !m) return er.textContent = '⚠ Créez d’abord une classe et une matière.';
      if (p.affect.some(a => a.classe == c && a.matiere == m)) return er.textContent = '⚠ Cette affectation existe déjà.';
      p.affect.push({classe: c, matiere: m}); journal(0, 'enseignants', '', 'Affectation ajoutée : ' + p.nom); save(); dessiner(); };
  };
  dessiner(); $('#dlg').addEventListener('close', () => go(tab), {once: true}); $('#dlg').showModal();
}

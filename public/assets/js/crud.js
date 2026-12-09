// Formulaire Ajouter/Modifier, suppression, tableaux génériques
// ---------- Formulaire Ajouter / Modifier ----------
function form(ent, id) {
  const it = id ? db[ent].find(x => x.id == id) : {};
  if (ent == 'users' && it.r == 'eleve') return toast('Les accès élèves se gèrent depuis la page Élèves (bouton « Réinitialiser l’accès »).');
  $('#frm').noValidate = true; // les messages d’erreur sont gérés par check()
  $('#frm').innerHTML = `<h3>${id ? 'Modifier' : 'Ajouter'}${ent == 'matieres' ? ' – ' + esc(it.nom) : ''}</h3>` + E[ent].map(([k, l, t]) => {
    let inp;
    if (SEL.includes(t)) inp = `<select name="${k}" required>${live(t).map(o => `<option value="${o.id}" ${it[k] == o.id ? 'selected' : ''}>${esc(o.nom)}</option>`).join('')}</select>`;
    else if (t.includes(',')) inp = `<select name="${k}">${t.split(',').map(o => `<option ${it[k] == o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
    else inp = `<input name="${k}" type="${t}" value="${esc(it[k] ?? '')}" ${OPT.includes(k) ? '' : 'required'} ${t == 'number' ? 'step="any"' : 'maxlength="80"'}>`;
    return `<label>${l}${inp}<small class="err" id="e-${k}" role="alert"></small></label>`;
  }).join('') + `<div class="bar"><button class="btn alt" value="x" formnovalidate>Annuler</button><button class="btn" id="ok" value="ok">Enregistrer</button></div>`;
  $('#dlg').showModal();
  $('#ok').onclick = ev => {
    const f = $('#frm'); ev.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    E[ent].forEach(([k,, t]) => { if (t == 'text' || t == 'tel') d[k] = d[k].trim().replace(/\s+/g, ' '); if (t == 'number' || SEL.includes(t)) d[k] = d[k] === '' ? NaN : +d[k]; });
    const errs = check(ent, d, id); f.querySelectorAll('.err').forEach(s => s.textContent = '');
    const first = Object.keys(errs)[0];
    if (first) { Object.entries(errs).forEach(([k, m]) => { const s = f.querySelector('#e-' + k); if (s) s.textContent = '⚠ ' + m; }); if (f.elements[first]) f.elements[first].focus(); return toast('Corrigez les champs signalés.'); }
    d.annee = d.annee || it.annee || AN;
    if (ent == 'notes' && (d.note > 20)) return toast('La note doit être comprise entre 0 et 20.');
    if (ent == 'creneaux') { if (d.debut >= d.fin) return toast('L’heure de fin doit suivre l’heure de début.');
      if (live('creneaux').find(x => x.id != id && x.jour == d.jour && x.debut < d.fin && d.debut < x.fin && (x.ens == d.ens || x.salle == d.salle))) return toast('Conflit : l’enseignant ou la salle est déjà occupé(e) sur ce créneau.'); }
    if (ent == 'eleves') { const eff = live('eleves').filter(e => e.classe == d.classe && e.id != id).length, c = db.classes.find(c => c.id == d.classe); if (c && eff >= c.cap) return toast('Effectif maximal atteint pour cette classe.'); }
    if (id) {
      journal(0, ent, JSON.stringify(it), JSON.stringify(d)); Object.assign(it, d);
      // Si le nom de l’élève change, le compte lié suit
      if (ent == 'eleves') db.users.forEach(u => { if (u.r == 'eleve' && u.el == it.id) u.par = it.nom; });
    }
    else {
      const o = {id: ++db.n, ...d}; if (ent == 'devoirs') { o.rendus = []; o.vus = []; if (role == 'enseignant') o.ens = ME.ens; } if (ent == 'paiements') o.date = today(); if (ent == 'notes') o.date = today(); if (ent == 'preins') { o.statut = 'En attente'; if (role == 'parent') o.pu = ME.u; }
      db[ent].push(o); journal(0, ent, '', JSON.stringify(d));
      if (ent == 'paiements') notifPaiement(o);
      // Création d’un élève : identifiant unique + mot de passe temporaire générés automatiquement
      if (ent == 'eleves') { const a = creerAcces(o); journal(0, 'users', '', 'Accès élève créé : ' + o.nom); save(); $('#dlg').close(); go(tab); return ficheAcces(o, a.u, a.pw); }
    }
    save(); $('#dlg').close(); go(tab);
  };
}

// Suppression contrôlée + suppression logique (§3)
function suppr(ent, id) {
  const bloque = {classes: () => live('eleves').some(e => e.classe == id) && 'Cette classe contient encore des élèves : réaffectez-les d’abord.' || (db.classes.filter(c => !c.del && c.niveau == db.classes.find(x => x.id == id).niveau).length < 2 && 'Chaque niveau doit conserver au moins une classe.'),
    matieres: () => 'Les 4 matières sont communes à tous les niveaux et ne peuvent pas être supprimées.',
    devoirs: () => db.devoirs.find(d => d.id == id).rendus.length && 'Des travaux ont déjà été déposés.',
    users: () => { const u = db.users.find(x => x.id == id); return u.u == ME.u ? 'Vous ne pouvez pas supprimer votre propre compte.' : u.r == 'admin' && !db.users.some(x => !x.del && x.r == 'admin' && x.id != id && statutU(x) == 'Actif') ? 'Il doit rester au moins un administrateur actif.' : false; }}[ent];
  const r = bloque && bloque(); if (r) return toast(r);
  if (!confirm('Confirmer la suppression ?')) return;
  const it = db[ent].find(x => x.id == id); it.del = true; journal(0, ent, JSON.stringify(it), 'supprimé (logique)');
  // Supprimer un élève désactive aussi son compte de connexion
  if (ent == 'eleves') db.users.forEach(u => { if (u.r == 'eleve' && u.el == it.id) u.del = true; });
  if (ent == 'enseignants') db.users.forEach(u => { if (u.r == 'enseignant' && u.ens == it.id) u.del = true; });
  save(); go(tab);
}


// ---------- Tableaux ----------
function table(ent, cols, extra) {
  const w = can(ent);
  const rows = live(ent).map(r => `<tr>${cols.map(c => `<td>${c(r)}</td>`).join('')}<td class="act">${extra ? extra(r) : ''}${w ? `<button class="btn alt" data-e="${r.id}">Modifier</button>${NODEL.includes(ent) ? '' : `<button class="btn del" data-d="${r.id}">Supprimer</button>`}` : ''}</td></tr>`).join('');
  return rows || '<tr><td>Aucun enregistrement. Utilisez « Ajouter » pour commencer.</td></tr>';
}
function page(ent, titre, heads, cols, extra) {
  $('#main').innerHTML = `<div class="bar"><h2>${titre}</h2>${can(ent) && !NOADD.includes(ent) ? '<button class="btn" id="add">Ajouter</button>' : ''}</div>
  <div class="wrap"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}<th>Actions</th></tr></thead><tbody>${table(ent, cols, extra)}</tbody></table></div>`;
  if ($('#add')) $('#add').onclick = () => form(ent);
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => form(ent, b.dataset.e));
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => suppr(ent, b.dataset.d));
}


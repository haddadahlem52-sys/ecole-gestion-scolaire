// Page : eleves
VIEWS.eleves = function () {
    const adm = role == 'admin';
    page('eleves', 'Dossiers élèves', ['Nom','Naissance','Classe','Parent','Tél. parent','Solde'].concat(adm ? ['Identifiant'] : []),
      [r => esc(r.nom) + (r.sexe ? ` <small>(${r.sexe})</small>` : ''), r => esc(r.naissance || '—'), r => esc(nom('classes', r.classe)), r => esc(r.parent), r => esc(r.tel || '—'), r => solde(r.id) + ' DT'].concat(adm ? [r => esc((compteEleve(r.id) || {}).u || '—')] : []),
      r => adm ? `<button class="btn alt" data-acc="${r.id}">${compteEleve(r.id) ? 'Réinitialiser l’accès' : 'Créer l’accès'}</button>` : '');
    document.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => accesEleve(b.dataset.acc));
    if (!adm) return;
    $('.bar').insertAdjacentHTML('beforeend', '<button class="btn alt" id="csv">Import / export CSV</button>');
    $('#csv').onclick = () => {
      $('#frm').innerHTML = `<h3>Import / export CSV</h3><p class="note">Format : nom;classe;parent (une ligne par élève). Copiez le contenu pour exporter, ou collez des lignes pour importer.</p><textarea id="cv" rows="8" style="width:100%">${esc(live('eleves').map(e => [e.nom, nom('classes', e.classe), e.parent].join(';')).join('\n'))}</textarea><div class="bar"><button class="btn alt" value="x" formnovalidate>Fermer</button><button class="btn" type="button" id="imp">Importer</button></div>`;
      $('#dlg').showModal();
      $('#imp').onclick = () => { let n = 0; $('#cv').value.split('\n').forEach(l => { const [a, c, p] = l.split(';').map(s => s.trim()); const cl = db.classes.find(x => x.nom == c && !x.del); if (a && NOM.test(a) && cl && NOM.test(p || '') && !db.eleves.some(e => !e.del && e.nom == a)) { db.eleves.push({id: ++db.n, nom: a, classe: cl.id, parent: p || ''}); n++; } }); journal(0, 'eleves', '', n + ' élève(s) importé(s)'); save(); const tot = $('#cv').value.split('\n').filter(s => s.trim()).length; $('#dlg').close(); toast(`${n} importé(s), ${tot - n} ligne(s) rejetée(s) (format, classe inconnue ou doublon).`); go('eleves'); };
    };
  };

// ---------- Accès élèves : générés par l’administrateur ----------
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
function genId(p = 'el') { let u; do { u = p + (10000 + rnd(90000)); } while (db.users.some(x => x.u == u)); return u; }
function genPwd() {
  const L = 'abcdefghjkmnpqrstuvwxyz', D = '23456789', c = [];
  for (let i = 0; i < 5; i++) c.push(L[rnd(L.length)]);
  for (let i = 0; i < 3; i++) c.push(D[rnd(D.length)]);
  for (let i = c.length - 1; i > 0; i--) { const j = rnd(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
  return c.join('');
}
const mdpCompte = u => (db.users.find(x => !x.del && x.u == u) || {}).p; // mot de passe du compte (démo : stocké en clair)
const compteEleve = id => db.users.find(x => !x.del && x.r == 'eleve' && x.el == id);
function accesEleve(id) {
  if (role != 'admin') return;
  const e = db.eleves.find(x => x.id == id); if (!e || e.del) return;
  if (compteEleve(e.id) && !confirm('Cet élève a déjà un accès. Générer un nouveau mot de passe ? L’ancien ne fonctionnera plus.')) return;
  const existe = !!compteEleve(e.id), a = creerAcces(e);
  journal(0, 'users', existe ? 'Accès élève ' + e.nom : '', existe ? 'mot de passe régénéré' : 'Accès élève créé : ' + e.nom);
  save(); go('eleves'); ficheAcces(e, a.u, a.pw);
}
// Crée (ou réinitialise) le compte d’un élève : identifiant unique et mot de passe temporaire aléatoires
function creerAcces(e) {
  let u = compteEleve(e.id); const pw = genPwd();
  if (u) u.p = pw; else { u = {id: ++db.n, u: genId(), p: pw, r: 'eleve', par: e.nom, el: e.id}; db.users.push(u); }
  u.temp = true; return {u, pw};
}
// Fiche à communiquer à l’élève ou à ses parents
function ficheAcces(e, u, pw) {
  doc(`<h3>Accès de ${esc(e.nom)}</h3><p>${esc(nom('classes', e.classe))} · ${AN}</p>
    <div class="cred">Identifiant : <code>${esc(u.u)}</code><br>Mot de passe temporaire : <code>${esc(pw)}</code></div>
    <p class="note">À communiquer à l’élève ou à ses parents (impression conseillée). Le mot de passe ne sera plus affiché : en cas de perte, utilisez « Réinitialiser l’accès ». L’élève se connecte depuis « Espace Élève ».</p>`);
}


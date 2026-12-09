// Connexion, inscription, changement de mot de passe
// ---------- Connexion (démo : comptes stockés côté navigateur) ----------
function showLogin(choice) {
  ME = null; $('#who').innerHTML = ''; $('#nav').innerHTML = ''; document.body.classList.remove('app');
  const note = choice == 'admin' ? 'Compte administrateur : admin / admin123.' : choice == 'eleve' ? 'Votre identifiant et votre mot de passe vous sont remis par l’école. Il n’est pas possible de créer un compte élève soi-même.' : choice == 'enseignant' ? 'Pas encore de compte ? Envoyez une demande d’accès : l’administration l’étudiera et vous communiquera vos identifiants.' : '';
  $('#main').innerHTML = `<h2>${ESP[choice][0]} Espace ${ESP[choice][1]}</h2><form id="lf" class="msg"><label>Identifiant<input name="u" required autocomplete="username"></label><label>Mot de passe<input name="p" type="password" required autocomplete="current-password"></label><button class="btn">Se connecter</button></form><p class="note">${note}</p><p><button type="button" class="btn alt" id="back">← Changer d’espace</button> ${choice == 'enseignant' ? '<button type="button" class="btn alt" id="dem">Faire une demande d’accès</button> <button type="button" class="btn alt" id="sui">Suivre ma demande</button>' : choice != 'admin' && choice != 'eleve' ? '<button type="button" class="btn alt" id="reg">Créer un compte</button>' : ''}</p>`;
  $('#lf').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); d.u = d.u.trim().toLowerCase(); const u = db.users.find(x => !x.del && x.u == d.u && x.p == d.p);
    if (d.p.length < 6) return toast('Le mot de passe doit contenir au moins 6 caractères.');
    if (!u) return toast('Identifiant ou mot de passe incorrect.');
    if (u.r != choice) return toast('Ce compte n’appartient pas à cet espace.');
    if (u.statut == 'En attente') return toast('Compte en attente de validation par l’administration.');
    if (u.statut == 'Désactivé') return toast('Ce compte est désactivé : contactez l’administration.');
    const el = u.r == 'eleve' ? (db.eleves.find(e => !e.del && (u.el ? e.id == u.el : e.nom == u.par)) || {}).id : undefined;
    if (u.r == 'eleve' && !el) return toast('Le dossier de cet élève n’existe plus : contactez l’administration.');
    ME = {...u, el, ens: u.r == 'enseignant' ? (u.ens || (db.enseignants.find(x => !x.del && x.nom.toLowerCase() == String(u.par || '').toLowerCase()) || {}).id) : undefined}; role = u.r; $('#who').innerHTML = `${ROLES[role]} <button class="btn alt" id="pw" style="background:#fff">Mot de passe</button> <button class="btn alt" id="out" style="background:#fff">Déconnexion</button>`; $('#out').onclick = showChoice; $('#pw').onclick = changerMdp; go('dash');
    if (u.temp) toast('Mot de passe temporaire : pensez à le changer (bouton « Mot de passe »).'); };
  $('#back').onclick = showChoice; if ($('#reg')) $('#reg').onclick = () => showSignup(choice);
  if ($('#dem')) $('#dem').onclick = showDemande; if ($('#sui')) $('#sui').onclick = showSuivi;
}
// ---------- Choix de l’espace et création de compte ----------
const ESP = {admin:['🧑‍💼','Administration'],enseignant:['👩‍🏫','Enseignant'],parent:['👨‍👩‍👧','Parent'],eleve:['🧒','Élève'],comptable:['💰','Comptable']};
function showChoice() {
  ME = null; role = 'admin'; $('#who').innerHTML = ''; $('#nav').innerHTML = ''; document.body.classList.remove('app');
  const INFO = {admin:['#ff6b6b','Gérer l’école, les comptes, les inscriptions et les affectations.'], enseignant:['#4cc38a','Saisir les notes, publier les devoirs et consulter votre emploi du temps.'], parent:['#f5a623','Suivre les notes, absences, devoirs et paiements de votre enfant.'], eleve:['#a56bff','Retrouver vos devoirs, votre emploi du temps et vos résultats.'], comptable:['#2f9bff','Enregistrer les paiements, éditer les reçus et relancer les impayés.']};
  $('#main').innerHTML = `<section class="hero"><span class="badge">Année scolaire ${AN}</span><h2>Bienvenue à l’école<br>Abou el Kacem Chebbi 🎒</h2><p>Choisissez votre espace pour vous connecter ou créer votre compte.</p></section>
    <div class="roles">${Object.entries(ESP).map(([k, v]) => `<button class="role-card" data-esp="${k}" style="--c:${INFO[k][0]}"><span class="role-top"><span class="role-ico">${v[0]}</span></span><strong>${v[1]}</strong><span class="role-desc">${INFO[k][1]}</span><span class="role-go">Accéder →</span></button>`).join('')}</div>
    <p class="roles-foot">Nouveau parent ? Ouvrez l’espace <b>Parent</b>, puis « Créer un compte ».</p>`;
  document.querySelectorAll('[data-esp]').forEach(b => b.onclick = () => showLogin(b.dataset.esp));
}
function showSignup(choice) {
  if (choice == 'parent') return showSignupParent();
  if (choice == 'enseignant') return showDemande(); // les enseignants passent par une demande d’accès
  if (choice == 'eleve' || choice == 'admin') return showLogin(choice); // comptes élèves : créés par l’administration uniquement
  const lab = {parent: 'Votre nom tel qu’il figure dans le dossier de l’école (ex. Mme Ben Salah)'}[choice];
  const fld = (n, l, t) => `<label>${l}<input name="${n}" type="${t || 'text'}" maxlength="60"><small class="err" id="e-${n}" role="alert"></small></label>`;
  $('#main').innerHTML = `<h2>${ESP[choice][0]} Créer un compte ${ESP[choice][1].toLowerCase()}</h2><form id="sf" class="msg" novalidate>${fld('u', 'Identifiant')}${fld('p', 'Mot de passe', 'password')}${fld('p2', 'Confirmer le mot de passe', 'password')}${lab ? fld('par', lab) : ''}<button class="btn">Créer mon compte</button> <button type="button" class="btn alt" id="bk">Retour</button></form><p class="note">${lab ? 'Votre compte est créé tout de suite si le nom correspond au dossier de l’école.' : 'Ce compte doit être validé par l’administration avant la première connexion.'}</p>`;
  $('#bk').onclick = () => showLogin(choice);
  $('#sf').onsubmit = ev => {
    ev.preventDefault(); const f = ev.target, raw = Object.fromEntries(new FormData(f));
    const d = {u: raw.u.trim(), p: raw.p, r: choice, par: (raw.par || '').trim().replace(/\s+/g, ' ')};
    const errs = check('users', d, null);
    if (raw.p2 != raw.p) errs.p2 = 'Les deux mots de passe sont différents.';
    f.querySelectorAll('.err').forEach(s => s.textContent = '');
    if (Object.keys(errs).length) { Object.entries(errs).forEach(([k, m]) => { const s = f.querySelector('#e-' + k); if (s) s.textContent = '⚠ ' + m; }); return toast('Corrigez les champs signalés.'); }
    const o = {id: ++db.n, ...d}; if (!lab) o.statut = 'En attente';
    db.users.push(o); save();
    toast(lab ? 'Compte créé : vous pouvez vous connecter.' : 'Demande envoyée : attendez la validation de l’administration.'); showLogin(choice);
  };
}
// ---------- Création d’un compte parent, avec association aux enfants déjà inscrits ----------
const ligneEnfant = i => `<div class="msg"><label>Identifiant de l’élève *<input name="eid${i}" maxlength="20" autocomplete="off"><small class="err" id="e-eid${i}" role="alert"></small></label><p class="note" id="nm${i}">Nom de l’élève : —</p><label>Lien de parenté *<select name="lien${i}">${LIENS.map(l => `<option>${l}</option>`).join('')}</select></label></div>`;
function validerSignupParent(raw) {
  const er = {}, g = k => String(raw[k] ?? '').trim().replace(/\s+/g, ' '), d = {nom: g('nom'), prenom: g('prenom'), cin: g('cin'), tel: g('tel'), email: g('email').toLowerCase()};
  ['nom', 'prenom'].forEach(k => { if (!d[k]) er[k] = 'Ce champ est obligatoire.'; else if (d[k].length < 2) er[k] = 'Minimum 2 caractères.'; else if (!NOM.test(d[k])) er[k] = M_NOM; });
  if (d.cin && !/^\d{8}$/.test(d.cin)) er.cin = 'Le CIN contient 8 chiffres.';
  if (!d.tel) er.tel = 'Ce champ est obligatoire.'; else if (!/^\+?\d{8,15}$/.test(d.tel.replace(/\s/g, ''))) er.tel = 'Numéro invalide (8 à 15 chiffres).';
  if (!d.email) er.email = 'Ce champ est obligatoire.'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) er.email = 'Adresse e-mail invalide.';
  else if (db.users.some(x => !x.del && x.r == 'parent' && x.email == d.email)) er.email = 'Un compte parent existe déjà avec cette adresse e-mail.';
  const pw = raw.p || '';
  if (pw.length < 6) er.p = 'Minimum 6 caractères.'; else if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) er.p = 'Le mot de passe doit contenir des lettres et des chiffres.';
  if (raw.p2 !== pw) er.p2 = 'Les deux mots de passe sont différents.';
  const liens = [], vus = new Set();
  Object.keys(raw).filter(k => /^eid\d+$/.test(k)).forEach(k => { const i = k.slice(3), v = g(k).toLowerCase(), e = eleveParIdentifiant(v);
    if (!v) { if (i == '0') er[k] = 'Saisissez l’identifiant de votre enfant.'; return; }
    if (!e) er[k] = 'Identifiant introuvable : vérifiez-le auprès de l’école.';
    else if (vus.has(e.id)) er[k] = 'Cet enfant est déjà dans la liste.';
    else if (!LIENS.includes(raw['lien' + i])) er[k] = 'Choisissez le lien de parenté.';
    else { vus.add(e.id); liens.push({eleve: e.id, lien: raw['lien' + i], statut: 'En attente', date: today()}); } });
  if (!liens.length && !er.eid0) er.eid0 = 'Ajoutez au moins un enfant.';
  return {er, d, liens};
}
function creerCompteParent(raw) { // identifiant généré automatiquement ; accès aux enfants après validation de l’administration
  const {er, d, liens} = validerSignupParent(raw); if (Object.keys(er).length) return {er};
  const u = {id: ++db.n, u: genId('pa'), p: raw.p, r: 'parent', par: d.prenom + ' ' + d.nom, nom: d.nom, prenom: d.prenom, cin: d.cin, tel: d.tel, email: d.email, liens};
  db.users.push(u); journal(0, 'users', '', 'Compte parent créé : ' + u.par); save(); return {u};
}
function showSignupParent() {
  ME = null; $('#who').innerHTML = ''; $('#nav').innerHTML = ''; document.body.classList.remove('app');
  const fld = (n, l, t, req) => `<label>${l}${req ? ' *' : ' (facultatif)'}<input name="${n}" type="${t}" maxlength="80"${n == 'p' || n == 'p2' ? ' autocomplete="new-password"' : ''}><small class="err" id="e-${n}" role="alert"></small></label>`;
  let nbRows = 1;
  $('#main').innerHTML = `<h2>👨‍👩‍👧 Créer un compte parent</h2><p class="hello">Veuillez remplir vos informations pour accéder à l’espace parent.</p><form id="sf" class="msg" novalidate>${fld('nom', 'Nom', 'text', 1)}${fld('prenom', 'Prénom', 'text', 1)}${fld('cin', 'Numéro de CIN', 'text')}${fld('tel', 'Numéro de téléphone', 'tel', 1)}${fld('email', 'Adresse e-mail', 'email', 1)}
    <h3>Informations de l’enfant</h3><div id="rows">${ligneEnfant(0)}</div><button type="button" class="btn alt" id="addrow">+ Ajouter un autre enfant</button>
    <h3>Sécurité du compte</h3>${fld('p', 'Mot de passe', 'password', 1)}${fld('p2', 'Confirmer le mot de passe', 'password', 1)}
    <p class="note">Votre identifiant sera généré automatiquement et affiché après la création du compte.</p>
    <button class="btn">Créer mon compte</button> <button type="button" class="btn alt" id="bk">Retour</button></form><p class="note">Votre demande d’association sera vérifiée par l’administration.</p>`;
  $('#bk').onclick = () => showLogin('parent');
  $('#addrow').onclick = () => { if (nbRows < 6) $('#rows').insertAdjacentHTML('beforeend', ligneEnfant(nbRows++)); };
  $('#sf').addEventListener('input', ev => { const m = /^eid(\d+)$/.exec(ev.target.name || ''); if (!m) return; const e = eleveParIdentifiant(ev.target.value), v = ev.target.value.trim();
    $('#nm' + m[1]).textContent = 'Nom de l’élève : ' + (e ? masque(e.nom) + ' – ' + nom('classes', e.classe) : v ? 'identifiant inconnu' : '—'); });
  $('#sf').onsubmit = ev => {
    ev.preventDefault(); const f = ev.target, raw = Object.fromEntries(new FormData(f)), r = creerCompteParent(raw);
    f.querySelectorAll('.err').forEach(x => x.textContent = '');
    if (r.er) { Object.entries(r.er).forEach(([k, m]) => { const x = f.querySelector('#e-' + k); if (x) x.textContent = '⚠ ' + m; }); return toast('Corrigez les champs signalés.'); }
    $('#main').innerHTML = `<h2>✅ Compte créé</h2><div class="msg">Merci ${esc(r.u.par)}.<div class="cred">Votre identifiant : <code>${esc(r.u.u)}</code></div>Notez-le : il vous servira à vous connecter avec le mot de passe choisi.<p class="note">Votre demande d’association avec ${r.u.liens.length > 1 ? 'vos enfants' : 'votre enfant'} sera vérifiée par l’administration. Vous accéderez à son suivi dès qu’elle sera acceptée.</p></div><p><button class="btn" id="bk2">Aller à la connexion</button></p>`;
    $('#bk2').onclick = () => showLogin('parent');
  };
}

// Changement de mot de passe (tous les rôles connectés)
function changerMdp() {
  $('#frm').innerHTML = `<h3>Changer mon mot de passe</h3>` + [['a', 'Mot de passe actuel', 'current-password'], ['n', 'Nouveau mot de passe', 'new-password'], ['c', 'Confirmer le nouveau mot de passe', 'new-password']].map(([k, l, ac]) => `<label>${l}<input name="${k}" type="password" autocomplete="${ac}"><small class="err" id="e-${k}" role="alert"></small></label>`).join('') + `<div class="bar"><button class="btn alt" value="x" formnovalidate>Annuler</button><button class="btn" id="okp" value="ok">Enregistrer</button></div>`;
  $('#dlg').showModal();
  $('#okp').onclick = ev => {
    ev.preventDefault(); const f = $('#frm'), d = Object.fromEntries(new FormData(f)), u = db.users.find(x => x.id == ME.id), er = {};
    if (!u || d.a != u.p) er.a = 'Mot de passe actuel incorrect.';
    if (!d.n || d.n.length < 6) er.n = 'Minimum 6 caractères.'; else if (!/[A-Za-z]/.test(d.n) || !/\d/.test(d.n)) er.n = 'Le mot de passe doit contenir des lettres et des chiffres.'; else if (d.n == d.a) er.n = 'Le nouveau mot de passe doit être différent de l’ancien.';
    if (d.c != d.n) er.c = 'Les deux mots de passe sont différents.';
    f.querySelectorAll('.err').forEach(s => s.textContent = '');
    if (Object.keys(er).length) { Object.entries(er).forEach(([k, m]) => { const s = f.querySelector('#e-' + k); if (s) s.textContent = '⚠ ' + m; }); return toast('Corrigez les champs signalés.'); }
    u.p = d.n; delete u.temp; ME.temp = false; journal(0, 'users', '', 'Mot de passe modifié : ' + u.u); save(); $('#dlg').close(); toast('Mot de passe modifié.');
  };
}

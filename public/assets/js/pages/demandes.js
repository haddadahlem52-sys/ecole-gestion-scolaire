// Page : demandes
VIEWS.demandes = function () { // regroupe les demandes des enseignants, des parents et les comptes à valider
    const S = [['ens', 'Enseignants', nbAtt()], ['par', 'Parents', nbLiens()], ['cpt', 'Comptes en attente', nbCpt()]];
    if (DEMSEC == 'par') VIEWS.liensParents(); else if (DEMSEC == 'cpt') comptesAttente(); else VIEWS.demandesEns();
    const h = $('#main h2'); h.textContent = 'Demandes d’inscription';
    h.insertAdjacentHTML('afterend', `<div class="bar noprint" style="justify-content:flex-start">${S.map(([k, l, n]) => `<button class="btn ${k == DEMSEC ? '' : 'alt'}" data-ds="${k}">${l}${n ? ' (' + n + ')' : ''}</button>`).join('')}</div>`);
    document.querySelectorAll('[data-ds]').forEach(b => b.onclick = () => { DEMSEC = b.dataset.ds; go('demandes'); });
  };

VIEWS.demandesEns = function () {
    const L = live('demandes').slice().reverse();
    const stat = d => d.statut == 'Acceptée' ? '<span class="ok">Acceptée</span>' : d.statut == 'Refusée' ? '<span class="ko">Refusée</span>' : 'En attente';
    const acts = d => d.statut == 'Acceptée' ? '' : `<button class="btn" data-dec="acc:${d.id}">Accepter</button>${d.statut != 'Refusée' ? `<button class="btn del" data-dec="ref:${d.id}">Refuser</button>` : ''}${d.statut != 'En attente' ? `<button class="btn alt" data-dec="att:${d.id}">En attente</button>` : ''}`;
    $('#main').innerHTML = `<h2>Demandes des enseignants</h2><div class="wrap"><table><thead><tr><th>Enseignant</th><th>Contact</th><th>Spécialité</th><th>Message</th><th>Date</th><th>Statut</th><th>Décision</th></tr></thead><tbody>${L.map(d => `<tr><td>${esc(d.nom)}</td><td>${esc(d.email)}<br>${esc(d.tel)}</td><td>${esc(d.specialite || '—')}</td><td style="white-space:pre-line">${esc(d.message || '—')}</td><td>${d.date}</td><td>${stat(d)}${d.compte ? '<br><small>Identifiant : ' + esc(d.compte) + (mdpCompte(d.compte) ? '<br>Mot de passe : ' + esc(mdpCompte(d.compte)) : '') + '</small>' : ''}</td><td class="act">${acts(d)}</td></tr>`).join('') || '<tr><td>Aucune demande pour le moment.</td></tr>'}</tbody></table></div><p class="note">« Accepter » crée automatiquement le profil et le compte de l’enseignant (identifiant unique + mot de passe temporaire).</p>`;
    document.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => decider(...b.dataset.dec.split(':')));
  };

// ---------- Demande d’accès enseignant ----------
function showDemande() {
  ME = null; $('#who').innerHTML = ''; $('#nav').innerHTML = ''; document.body.classList.remove('app');
  const fld = (n, l, t, req) => `<label>${l}${req ? '' : ' (facultatif)'}<input name="${n}" type="${t}" maxlength="80"><small class="err" id="e-${n}" role="alert"></small></label>`;
  $('#main').innerHTML = `<h2>👩‍🏫 Demande d’accès enseignant</h2><form id="df" class="msg" novalidate>${fld('nom', 'Nom et prénom', 'text', 1)}${fld('email', 'Adresse e-mail', 'email', 1)}${fld('tel', 'Numéro de téléphone', 'tel', 1)}${fld('specialite', 'Spécialité', 'text')}<label>Message à l’administration (facultatif)<textarea name="message" rows="3" maxlength="500"></textarea><small class="err" id="e-message" role="alert"></small></label><button class="btn">Envoyer ma demande</button> <button type="button" class="btn alt" id="bk">Retour</button></form><p class="note">Votre demande sera examinée par l’administration. Si elle est acceptée, vos identifiants vous seront communiqués.</p>`;
  $('#bk').onclick = () => showLogin('enseignant');
  $('#df').onsubmit = ev => {
    ev.preventDefault(); const f = ev.target, raw = Object.fromEntries(new FormData(f)), d = {}, er = {};
    ['nom', 'email', 'tel', 'specialite'].forEach(k => d[k] = (raw[k] || '').trim().replace(/\s+/g, ' '));
    d.email = d.email.toLowerCase(); d.message = (raw.message || '').trim();
    if (!d.nom) er.nom = 'Ce champ est obligatoire.'; else if (d.nom.length < 2) er.nom = 'Minimum 2 caractères.'; else if (!NOM.test(d.nom)) er.nom = M_NOM;
    if (!d.email) er.email = 'Ce champ est obligatoire.'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) er.email = 'Adresse e-mail invalide.';
    else if (db.demandes.some(x => !x.del && x.email == d.email && x.statut != 'Refusée')) er.email = 'Une demande existe déjà pour cette adresse e-mail.';
    if (!d.tel) er.tel = 'Ce champ est obligatoire.'; else if (!/^\+?\d{8,15}$/.test(d.tel.replace(/\s/g, ''))) er.tel = 'Numéro invalide (8 à 15 chiffres).';
    if (d.specialite && (d.specialite.length < 2 || !LIB.test(d.specialite))) er.specialite = M_LIB;
    if (d.message.length > 500) er.message = 'Maximum 500 caractères.';
    f.querySelectorAll('.err').forEach(s => s.textContent = '');
    if (Object.keys(er).length) { Object.entries(er).forEach(([k, m]) => { const s = f.querySelector('#e-' + k); if (s) s.textContent = '⚠ ' + m; }); return toast('Corrigez les champs signalés.'); }
    db.demandes.push({id: ++db.n, ...d, date: today(), statut: 'En attente'}); save();
    $('#main').innerHTML = `<h2>✅ Demande envoyée</h2><div class="msg">Merci ${esc(d.nom)}. L’administration va examiner votre demande. Vous pouvez suivre son statut avec votre adresse e-mail.</div><p><button class="btn" id="bk2">Retour à la connexion</button></p>`;
    $('#bk2').onclick = () => showLogin('enseignant');
  };
}
function showSuivi() {
  $('#main').innerHTML = `<h2>Suivre ma demande</h2><form id="sv" class="msg" novalidate><label>Adresse e-mail utilisée pour la demande<input name="email" type="email"></label><button class="btn">Voir le statut</button> <button type="button" class="btn alt" id="bk">Retour</button></form><div id="res"></div>`;
  $('#bk').onclick = () => showLogin('enseignant');
  $('#sv').onsubmit = ev => { ev.preventDefault(); const m = (new FormData(ev.target).get('email') || '').trim().toLowerCase(); const d = db.demandes.filter(x => !x.del && x.email == m).pop();
    $('#res').innerHTML = `<div class="msg">${!d ? 'Aucune demande trouvée pour cette adresse.' : d.statut == 'Acceptée' ? '<span class="ok">Acceptée</span> – l’administration vous a communiqué vos identifiants. Connectez-vous depuis l’espace enseignant.' : d.statut == 'Refusée' ? '<span class="ko">Refusée</span> – contactez l’administration pour plus d’informations.' : 'En attente – l’administration n’a pas encore pris de décision.'}</div>`; };
}
// Décision de l’administrateur : accepter, refuser ou laisser en attente
function decider(act, id) {
  if (role != 'admin') return; DEMSEC = 'ens';
  const d = db.demandes.find(x => x.id == id); if (!d || d.statut == 'Acceptée') return;
  if (act == 'ref') { if (!confirm('Refuser la demande de ' + d.nom + ' ?')) return; d.statut = 'Refusée'; journal(0, 'demandes', '', 'Demande refusée : ' + d.nom); }
  else if (act == 'att') { d.statut = 'En attente'; journal(0, 'demandes', '', 'Demande remise en attente : ' + d.nom); }
  else {
    if (!confirm('Accepter la demande de ' + d.nom + ' ? Le compte enseignant sera créé.')) return;
    const p = {id: ++db.n, nom: d.nom, matiere: null, classe: null, annee: AN, email: d.email, tel: d.tel, specialite: d.specialite || ''}; // profil à compléter (matière, classe) dans « Enseignants »
    db.enseignants.push(p);
    const pw = genPwd(), u = {id: ++db.n, u: genId('en'), p: pw, r: 'enseignant', par: d.nom, ens: p.id, temp: true};
    db.users.push(u); d.statut = 'Acceptée'; d.compte = u.u; d.ens = p.id;
    journal(0, 'demandes', '', 'Demande acceptée, compte créé : ' + d.nom); save(); go('demandes'); return ficheEns(d, u, pw);
  }
  save(); go('demandes');
}
// Notification à l’enseignant (e-mail préparé, car la démo n’a pas de serveur d’envoi)
function ficheEns(d, u, pw) {
  const body = `Bonjour ${d.nom},\n\nVotre demande d’accès à l’application de l’École Abou el Kacem Chebbi a été acceptée.\n\nIdentifiant : ${u.u}\nMot de passe temporaire : ${pw}\n\nConnectez-vous depuis « Espace Enseignant », puis changez votre mot de passe avec le bouton « Mot de passe ».`;
  doc(`<h3>Compte enseignant créé</h3><p>${esc(d.nom)}</p><div class="cred">Identifiant : <code>${esc(u.u)}</code><br>Mot de passe temporaire : <code>${esc(pw)}</code></div><p class="note">À communiquer à l’enseignant (e-mail : ${esc(d.email)} · tél. : ${esc(d.tel)}). Identifiant et mot de passe restent visibles dans la page « Demandes enseignants ». Le profil créé dans « Enseignants » est à compléter (matière, classe).</p><p class="noprint"><a class="btn" style="display:inline-block;text-decoration:none" href="mailto:${esc(d.email)}?subject=${encodeURIComponent('Votre accès – École Abou el Kacem Chebbi')}&body=${encodeURIComponent(body)}">Notifier par e-mail</a></p>`);
}

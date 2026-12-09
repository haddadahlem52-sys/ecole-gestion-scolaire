// Page : dashboard-enseignant
function dashEns() {
  const p = monProfil(), C = mesClasses(), M = mesMatieres();
  const cr = live('creneaux').slice().sort((a, b) => a.debut.localeCompare(b.debut));
  const now = new Date(), dj = JOURS[now.getDay()], hm = now.toTimeString().slice(0, 5);
  const auj = cr.filter(c => c.jour == dj);
  let nx = auj.find(c => c.fin > hm), quand = '';
  for (let i = 1; i <= 7 && !nx; i++) { quand = JOURS[(now.getDay() + i) % 7]; nx = cr.find(c => c.jour == quand); }
  if (!nx) quand = '';
  const dv = live('devoirs'), aCorr = dv.filter(d => d.rendus.length && !d.correction), nbCorr = aCorr.reduce((a, d) => a + d.rendus.length, 0);
  const els = live('eleves'), act = [];
  aCorr.forEach(d => act.push(['devoirs', `Corriger les devoirs : ${d.titre} (${d.rendus.length} rendu(s))`]));
  M.forEach(m => { const n = els.filter(e => !db.notes.some(x => !x.del && x.eleve == e.id && x.matiere == m)).length; if (n) act.push(['notes', `Saisir les notes : ${n} élève(s) sans note en ${nom('matieres', m)}`]); });
  dv.filter(d => d.date >= today() && !d.rendus.length).forEach(d => act.push(['devoirs', `Devoir à remettre le ${d.date} : ${d.titre}`]));
  const msgs = db.messages.filter(m => !m.brouillon && (m.a == role || m.a == 'tous') && !m.masque.includes(role) && !(m.ens && m.ens != ME.ens)).slice(-3).reverse().map(m => ['💌', `Nouveau message de ${ROLES[m.de]} : ${m.objet}`, m.date]);
  const chg = db.log.filter(l => l.ent == 'creneaux').map(l => { let o; try { o = JSON.parse(l.apres); } catch (e) {} if (!o || o.ens === undefined) { try { o = JSON.parse(l.avant); } catch (e) {} } return o && p && o.ens == p.id ? ['🗓️', 'Modification de l’emploi du temps', l.d] : null; }).filter(Boolean).slice(0, 2);
  const notifs = chg.concat(msgs);
  const ul = (items, empty) => `<div class="wrap"><ul class="lst">${items.join('') || `<li>${empty}</li>`}</ul></div>`;
  $('#main').innerHTML = `<h2>Bienvenue, ${esc(p ? p.nom : (ME.par || ME.u))} 👋</h2><p class="hello">Voici un aperçu de votre activité aujourd’hui.</p>
    ${C.size ? '' : '<div class="msg">Votre profil n’a pas encore de classe ni de matière : l’administration doit les compléter (page Enseignants).</div>'}
    <div class="stats">
      <div class="stat"><b>${C.size}</b><strong>Mes classes</strong><span>Classes affectées</span></div>
      <div class="stat"><b>${els.length}</b><strong>Mes élèves</strong><span>Élèves dans mes classes</span></div>
      <div class="stat"><b>${nbCorr}</b><strong>Devoirs à corriger</strong><span>Travaux en attente</span></div>
      <div class="stat"><b>${auj.length}</b><strong>Cours aujourd’hui</strong><span>Séances programmées</span></div></div>
    <div class="next">Mon prochain cours<br><b>${nx ? `${nx.debut} – ${esc(nom('matieres', nx.matiere))}` : 'Aucun cours programmé'}</b>${nx ? `<br>Classe : ${esc(nom('classes', nx.classe))} · Salle : ${esc(nom('salles', nx.salle))}${quand ? ' · ' + quand : nx.debut <= hm ? ' · en cours' : ''}` : ''}</div>
    <h3>Mon emploi du temps aujourd’hui</h3>${ul(auj.map(c => `<li><span>${c.debut} – ${c.fin} : ${esc(nom('matieres', c.matiere))} – ${esc(nom('classes', c.classe))}</span><small>${esc(nom('salles', c.salle))}</small></li>`), 'Aucun cours aujourd’hui.')}
    <h3>Mes prochaines activités</h3>${ul(act.map(([t, s]) => `<li><span>${esc(s)}</span><button class="btn alt" data-go="${t}">Ouvrir</button></li>`), 'Aucune activité en attente.')}
    <h3>Dernières notifications</h3>${ul(notifs.map(([i, s, d]) => `<li><span>${i} ${esc(s)}</span><small>${esc(d)}</small></li>`), 'Aucune notification.')}`;
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
}

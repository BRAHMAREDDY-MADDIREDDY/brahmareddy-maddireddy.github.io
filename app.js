'use strict';
const $=id=>document.getElementById(id);let lang='en';const tr=(en,fr)=>lang==='en'?en:fr;
function el(tag,txt,cls){const node=document.createElement(tag);if(txt!==undefined)node.textContent=txt;if(cls)node.className=cls;return node}
function addTile(box,num,label){let t=el('div',undefined,'summary-tile');t.append(el('strong',String(num)),el('span',label));box.append(t)}
const ruleDescriptions={"UNKNOWN_ASSET_CUSTOMER":["Unknown customer","Client inconnu"],"MISSING_SIM":["SIM record missing","SIM introuvable"],"SIM_CUSTOMER_MISMATCH":["SIM and device owners differ","Propriétaires SIM et appareil différents"],"MISSING_INVOICE":["Active SIM has no invoice this month","SIM active sans facture ce mois"],"ORPHAN_INVOICE":["Invoice references an unknown device","Facture pour appareil inconnu"],"BILLED_INACTIVE_SIM":["Inactive SIM billed","SIM inactive facturée"],"INVOICE_CUSTOMER_MISMATCH":["Invoice and device owners differ","Client facturé différent"],"MULTIPLE_BILLING_LINES":["Multiple invoices for one device","Plusieurs lignes pour un appareil"],"SHARED_SIM_ASSIGNMENT":["Same SIM assigned to several devices","Même SIM attribuée à plusieurs appareils"]};
function fleet(){const out=$('fleetResult');out.replaceChildren();let r;try{r=PortfolioDemos.fleet($('month').value)}catch(err){out.append(el('p',err.message));return}const row=el('div',undefined,'summary-grid');addTile(row,r.asset_rows,tr('Asset records','Appareils'));addTile(row,r.invoice_lines_in_month,tr('Invoice lines','Lignes de facturation'));addTile(row,r.anomaly_count,tr('Exceptions','Anomalies'));out.append(row);const wrap=el('div',undefined,'table-wrap'),table=el('table'),thead=el('thead'),header=el('tr');[tr('Device','Appareil'),tr('Potential issue','Anomalie à vérifier'),tr('Source reference','Référence source')].forEach(t=>header.append(el('th',t)));thead.append(header);table.append(thead);const body=el('tbody');r.anomalies.forEach(a=>{let line=el('tr');line.append(el('td',a.device_id),el('td',ruleDescriptions[a.rule]?.[lang==='en'?0:1]||a.rule),el('td',a.evidence));body.append(line)});table.append(body);wrap.append(table);out.append(wrap);if(!r.anomalies.length)out.append(el('p',tr('No exceptions detected.','Aucune anomalie détectée.')))}
function retrieve(){const out=$('retrievalResult');out.replaceChildren();const question=$('query').value.trim();if(!question)return;let r;try{r=PortfolioDemos.retrieve(question,$('mode').value)}catch(err){out.append(el('p',err.message));return}const box=el('div',undefined,'result-box');box.append(el('strong',r.status==='supported'?`${tr('Best matching source','Source la plus proche')}: ${r.citation} · ${r.title} (${tr('similarity','similarité')} ${r.score.toFixed(4)})`:tr('Abstained: no sufficiently relevant source','Abstention : aucune source suffisamment pertinente')));if(r.status==='supported'){box.append(el('p',r.answer));box.append(el('p',tr('Read the passage to check whether it actually answers your question.','Lisez le passage pour vérifier s’il répond réellement à votre question.'),'note'));}else box.append(el('p',tr('The algorithm did not find a passage above the similarity cutoff. Try another question.','Aucun passage ne dépasse le seuil de similarité. Essayez une autre question.')));out.append(box);if(r.results.length){const rank=el('div',undefined,'ranking');rank.append(el('strong',tr('Ranked source matches (may be weak)','Sources similaires (parfois faibles)')));r.results.forEach(x=>{const row=el('div',undefined,'ranking-row'),bar=el('div',undefined,'bar'),fill=el('span');fill.style.width=`${Math.max(0,Math.min(100,x.score*100))}%`;bar.append(fill);row.append(el('span',`${x.id} · ${x.title}`),bar,el('span',x.score.toFixed(4)));rank.append(row)});out.append(rank)}}
$('language').addEventListener('click',()=>{lang=lang==='en'?'fr':'en';document.documentElement.lang=lang;document.querySelectorAll('[data-en][data-fr]').forEach(n=>{n.textContent=n.dataset[lang]});$('language').textContent=lang==='en'?'FR':'EN';$('language').setAttribute('aria-label',lang==='en'?'Switch to French':'Switch to English');$('cvLink').href=lang==='en'?'cv-en.pdf':'cv-fr.pdf';fleet();retrieve();renderDocs();if($('checkResult')?.childNodes.length)runChecks()});
$('runFleet').addEventListener('click',fleet);$('month').addEventListener('change',fleet);$('queryForm').addEventListener('submit',e=>{e.preventDefault();retrieve()});$('mode').addEventListener('change',retrieve);document.querySelectorAll('.example').forEach(b=>b.onclick=()=>{$('query').value=b.dataset.query;retrieve()});fleet();retrieve();

function renderDocs(){const node=$('sampleDocs');if(!node)return;node.replaceChildren();PortfolioDemos.documents().forEach(d=>{const box=el('div',undefined,'result-box');box.append(el('strong',d.id+' · '+d.title),el('p',d.text));node.append(box)})}
function runChecks(){
  const output=$('checkResult');output.replaceChildren();
  const examples=[{q:"How long can I recover deleted files?",expected:"D04",mode:"concept"},{q:"How do I book a meeting room?",expected:"D03",mode:"concept"},{q:"How much can I spend on training each year?",expected:"D06",mode:"concept"},{q:"Can an erased document be restored?",expected:"D04",mode:"concept"},{q:"Can an erased document be restored?",expected:null,mode:"lexical"},{q:"What is the cafeteria lunch menu?",expected:null,mode:"concept"}];
  const retrievalCases=examples.map(c=>{
    try{const result=PortfolioDemos.retrieve(c.q,c.mode);const actual=result.status==='supported'?result.citation:null;return {...c,actual,pass:actual===c.expected}}
    catch(err){return {...c,actual:tr('Error','Erreur'),pass:false}}
  });
  // Independent expected outcomes, verified against the Python + SQLite fixture reports.
  // Compute both months regardless of the currently selected month.
  const fleetExpected=[{month:"2027-01",assets:6,lines:7,flags:7,missing:true},{month:"2027-02",assets:6,lines:1,flags:5,missing:false}];
  const fleetCases=fleetExpected.map(e=>{
    try{
      const report=PortfolioDemos.fleet(e.month);
      const actual={month:report.billing_month,assets:report.asset_rows,lines:report.invoice_lines_in_month,flags:report.anomaly_count,missing:report.anomalies.some(a=>a.device_id==="DEV-02"&&a.rule==="MISSING_INVOICE")};
      return {expected:e,actual,pass:Object.keys(e).every(k=>actual[k]===e[k])};
    }catch(err){return {expected:e,actual:null,pass:false}}
  });
  const all=[...retrievalCases,...fleetCases],passed=all.filter(c=>c.pass).length;
  const info=el('div',undefined,'result-box');
  info.append(el('strong',tr('Browser checks: ','Vérifications navigateur : ')+passed+'/'+all.length+' '+tr('passed','réussies')),
    el('p',tr('These six retrieval examples and two fleet month-isolation checks run now in your browser, against fixed synthetic fixtures. They are separate from Python CI tests and are not a measure of real-world accuracy.','Ces six exemples de recherche et deux vérifications mensuelles s’exécutent dans votre navigateur sur des données synthétiques fixes. Ils sont distincts des tests CI Python et ne mesurent pas la précision en conditions réelles.')));
  function resultTable(headers,rows){
    const wrap=el('div',undefined,'table-wrap'),table=el('table'),thead=el('thead'),head=el('tr');
    headers.forEach(t=>head.append(el('th',t)));thead.append(head);table.append(thead);
    const body=el('tbody');rows.forEach(c=>{const row=el('tr');c.forEach(t=>row.append(el('td',t)));body.append(row)});table.append(body);wrap.append(table);return wrap
  }
  const label=id=>id||tr('No match','Aucun résultat');
  const decision=pass=>pass?tr('PASS','OK'):tr('FAIL','ÉCHEC');
  info.append(el('strong',tr('Document retrieval examples','Exemples de recherche documentaire')),
    resultTable([tr('Question / mode','Question / mode'),tr('Expected','Attendu'),tr('Actual','Obtenu'),tr('Result','Résultat')],
      retrievalCases.map(c=>[c.q+' ('+tr(c.mode==='concept'?'synonyms':'keywords',c.mode==='concept'?'synonymes':'mots-clés')+')',label(c.expected),label(c.actual),decision(c.pass)])));
  const challenge=PortfolioDemos.retrieve("What is the password for the training portal?","concept");
  info.append(el('p',tr('Known limitation: the password question finds '+(challenge.citation||'no source')+', but no document gives a password. Matching words do not prove an answer.','Limite connue : la question sur le mot de passe trouve '+(challenge.citation||'aucune source')+', mais aucun document ne fournit de mot de passe. Une similarité ne prouve pas une réponse.'),'note'));
  info.append(el('strong',tr('Connected Fleet: month-isolation regression','Parc connecté : contrôle par mois de facturation')),
    el('p',tr('DEV-02 has an invoice in February, not January. A correct filter must not use that February invoice to hide the January missing-invoice flag.','DEV-02 a une facture en février, mais pas en janvier. Un filtre correct ne doit pas utiliser cette facture de février pour masquer l’anomalie de janvier.')));
  const fleetLabel=c=>c?tr(c.assets+' devices · '+c.lines+(c.lines===1?' invoice line · ':' invoice lines · ')+c.flags+' review flags · DEV-02 missing invoice: '+(c.missing?'yes':'no'),c.assets+' appareils · '+c.lines+(c.lines===1?' ligne de facture · ':' lignes de facture · ')+c.flags+' anomalies · facture DEV-02 manquante : '+(c.missing?'oui':'non')):tr('Error','Erreur');
  info.append(resultTable([tr('Billing month','Mois de facturation'),tr('Expected','Attendu'),tr('Actual','Obtenu'),tr('Result','Résultat')],
    fleetCases.map(c=>[c.expected.month,fleetLabel(c.expected),fleetLabel(c.actual)+(c.actual&&c.actual.month!==c.expected.month?' ('+tr('wrong month: ','mois incorrect : ')+c.actual.month+')':''),decision(c.pass)])));
  output.append(info)
}
$('runChecks')?.addEventListener('click',runChecks);renderDocs();

/* Browser-local JavaScript demo port of the published Python prototypes.
 * Exact synthetic repository fixtures; no data leaves the browser.
 * JavaScript in-memory reconciliation mirrors the SQL rules; it does not run SQLite.
 * JavaScript retrieval mirrors the Python TF-IDF algorithm; no LLM or generative AI model.
 */
(() => {
  "use strict";
  const fixtures = {"customers":[{"customer_id":"CUSTOMER-A"},{"customer_id":"CUSTOMER-B"}],"assets":[{"device_id":"DEV-01","sim_id":"SIM-01","customer_id":"CUSTOMER-A"},{"device_id":"DEV-02","sim_id":"SIM-02","customer_id":"CUSTOMER-A"},{"device_id":"DEV-03","sim_id":"SIM-03","customer_id":"CUSTOMER-B"},{"device_id":"DEV-04","sim_id":"SIM-04","customer_id":"CUSTOMER-B"},{"device_id":"DEV-05","sim_id":"SIM-05","customer_id":"CUSTOMER-B"},{"device_id":"DEV-06","sim_id":"SIM-06","customer_id":"CUSTOMER-A"}],"sims":[{"sim_id":"SIM-01","customer_id":"CUSTOMER-A","active":1},{"sim_id":"SIM-02","customer_id":"CUSTOMER-A","active":1},{"sim_id":"SIM-03","customer_id":"CUSTOMER-A","active":1},{"sim_id":"SIM-05","customer_id":"CUSTOMER-B","active":0},{"sim_id":"SIM-06","customer_id":"CUSTOMER-A","active":1}],"invoices":[{"invoice_line_id":"LINE-01","billing_month":"2027-01","device_id":"DEV-01","customer_id":"CUSTOMER-A","amount_cents":500},{"invoice_line_id":"LINE-03","billing_month":"2027-01","device_id":"DEV-03","customer_id":"CUSTOMER-B","amount_cents":500},{"invoice_line_id":"LINE-04","billing_month":"2027-01","device_id":"DEV-04","customer_id":"CUSTOMER-B","amount_cents":500},{"invoice_line_id":"LINE-05","billing_month":"2027-01","device_id":"DEV-05","customer_id":"CUSTOMER-B","amount_cents":500},{"invoice_line_id":"LINE-06A","billing_month":"2027-01","device_id":"DEV-06","customer_id":"CUSTOMER-A","amount_cents":500},{"invoice_line_id":"LINE-06B","billing_month":"2027-01","device_id":"DEV-06","customer_id":"CUSTOMER-B","amount_cents":500},{"invoice_line_id":"LINE-99","billing_month":"2027-01","device_id":"DEV-99","customer_id":"CUSTOMER-B","amount_cents":500},{"invoice_line_id":"LINE-02F","billing_month":"2027-02","device_id":"DEV-02","customer_id":"CUSTOMER-A","amount_cents":500}]};
  const docs = [{"id":"D01","title":"Lost badge","text":"Report a lost badge to the fictional Northbridge service desk. A temporary pass is valid for one business day and must be returned at reception."},{"id":"D02","title":"Travel repayment","text":"Submit travel repayment claims with original receipts within 30 days of returning. The review queue checks payment amounts and signatures."},{"id":"D03","title":"Workspace reservation","text":"Reserve a meeting room up to 14 days ahead. Release the reservation if nobody has arrived within ten minutes."},{"id":"D04","title":"File recovery","text":"Deleted files can be recovered for seven days by contacting the service desk. Recovery after that retention period is not guaranteed."},{"id":"D05","title":"Planned maintenance","text":"Planned maintenance takes place on Tuesdays from 19:00 to 20:00. During that window the training portal is not guaranteed to be available."},{"id":"D06","title":"Training stipend","text":"The training stipend is limited to 200 credits per person per year. Approval must be obtained before registering for a course."},{"id":"D07","title":"Visitor access","text":"External guests must be signed in by their host at reception and escorted at all times. The visitor pass must be returned when leaving."},{"id":"D08","title":"Dataset refresh","text":"Training datasets are refreshed every Friday at 08:00. The previous dataset snapshot is kept until the next successful refresh."}];
  const cases = [{"question":"How long is a temporary pass valid?","expected":["D01"]},{"question":"How do I replace a missing staff credential?","expected":["D01"]},{"question":"How long do I have to submit repayment claims?","expected":["D02"]},{"question":"What is the deadline to ask for reimbursement for a trip?","expected":["D02"]},{"question":"What is the limit for training course funding?","expected":["D06"]},{"question":"How far ahead can I book a conference venue?","expected":["D03"]},{"question":"Can an erased document be restored?","expected":["D04"]},{"question":"Who has to accompany a guest?","expected":["D07"]},{"question":"What day does scheduled downtime occur?","expected":["D05"]},{"question":"How frequently are training datasets refreshed?","expected":["D08"]},{"question":"What is the cafeteria lunch menu?","expected":[]},{"question":"Where can I park my bicycle?","expected":[]}];
  const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
  const round = (n, digits) => Number(n.toFixed(digits));
  function fleet(month = "2027-01", data = fixtures) {
    if (typeof month !== "string" || !/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(month) || month.length !== 7)
      throw new Error("Billing month must be YYYY-MM.");
    const {customers, assets, sims, invoices} = data;
    const customerIds = new Set(customers.map(c => c.customer_id));
    const assetById = new Map(assets.map(a => [a.device_id, a]));
    const simById = new Map(sims.map(s => [s.sim_id, s]));
    const bill = invoices.filter(b => b.billing_month === month);
    const billCount = new Map(), simDevices = new Map(), anomalies = [];
    const add = (rule, device_id, evidence) => anomalies.push({rule,device_id,evidence});
    for (const b of bill) billCount.set(b.device_id, (billCount.get(b.device_id) || 0) + 1);
    for (const a of assets) {
      const s = simById.get(a.sim_id);
      if (!customerIds.has(a.customer_id)) add("UNKNOWN_ASSET_CUSTOMER", a.device_id, a.customer_id);
      if (!s) add("MISSING_SIM", a.device_id, a.sim_id);
      else {
        if (a.customer_id !== s.customer_id) add("SIM_CUSTOMER_MISMATCH", a.device_id, a.customer_id + " vs " + s.customer_id);
        if (s.active === 1 && !billCount.has(a.device_id)) add("MISSING_INVOICE", a.device_id, s.sim_id);
      }
      if (!simDevices.has(a.sim_id)) simDevices.set(a.sim_id, []);
      simDevices.get(a.sim_id).push(a.device_id);
    }
    for (const b of bill) {
      const a = assetById.get(b.device_id);
      if (!a) {add("ORPHAN_INVOICE", b.device_id, b.invoice_line_id); continue;}
      const s = simById.get(a.sim_id);
      if (s && s.active === 0) add("BILLED_INACTIVE_SIM", a.device_id, b.invoice_line_id);
      if (a.customer_id !== b.customer_id) add("INVOICE_CUSTOMER_MISMATCH", a.device_id, b.invoice_line_id);
    }
    for (const [device,count] of billCount) if (count > 1) add("MULTIPLE_BILLING_LINES", device, String(count));
    for (const [sim,devices] of simDevices) if (devices.length > 1) add("SHARED_SIM_ASSIGNMENT", devices.slice().sort(cmp)[0], sim);
    anomalies.sort((a,b) => cmp(a.device_id,b.device_id) || cmp(a.rule,b.rule) || cmp(a.evidence,b.evidence));
    const tally = new Map();
    for (const a of anomalies) tally.set(a.rule, (tally.get(a.rule) || 0) + 1);
    return {billing_month:month, asset_rows:assets.length, invoice_lines_in_month:bill.length,
            anomaly_count:anomalies.length, by_rule:Object.fromEntries([...tally].sort(([a],[b])=>cmp(a,b))), anomalies};
  }
  const STOP = new Set("a am an and are as at be by can do does for from has have how i in is it me my of on or the to up was what when where which who with you your must not does".split(" "));
  const GROUPS = ["badge credential credentials", "lost missing", "travel trip trips", "repayment reimbursement reimburse", "reserve reservation reservations book booking", "room rooms venue", "meeting conference", "deleted erased", "file files document documents", "recovered recovery restored restore", "maintenance downtime", "planned scheduled", "stipend funding", "guest guests visitor visitors", "escort escorted accompany", "refresh refreshed update updated", "dataset datasets"];
  const ALIASES = new Map(GROUPS.flatMap(g => g.split(" ").map(w => [w,g.split(" ")[0]])));
  function counts(content, mode) {
    const out = new Map();
    for (const word of (content.toLowerCase().match(/[a-z0-9]+/g) || [])) {
      if (STOP.has(word)) continue;
      const term = mode === "concept" ? (ALIASES.get(word) ?? word) : word;
      out.set(term,(out.get(term)||0)+1);
    }
    return out;
  }
  function search(mode) {
    if (mode !== "lexical" && mode !== "concept") throw new Error("Unknown search mode.");
    const counters = docs.map(d=>counts(d.title+" "+d.text,mode));
    const df=new Map();
    for (const terms of counters) for (const t of terms.keys()) df.set(t,(df.get(t)||0)+1);
    const idf=new Map([...df].map(([t,n])=>[t,1+Math.log((1+docs.length)/(1+n))]));
    const vector = terms => {
      const weights = new Map([...terms].filter(([t])=>idf.has(t)).map(([t,n])=>[t,(1+Math.log(n))*idf.get(t)]));
      let norm=0; for (const w of weights.values()) norm+=w*w;
      norm=Math.sqrt(norm);
      return norm ? new Map([...weights].map(([t,w])=>[t,w/norm])) : new Map();
    };
    const index=counters.map(vector);
    return {rank(q, k=3) {
        if (typeof q !== "string") throw new Error("Question must be text.");
        if (!Number.isInteger(k) || k < 1) throw new Error("k must be a positive integer.");
        const query=vector(counts(q,mode));
        return docs.map((d,i)=>{let score=0; for (const [t,w] of query) score+=w*(index[i].get(t)||0); return {...d,score};}).filter(d=>d.score>0).sort((a,b)=>b.score-a.score || cmp(a.id,b.id)).slice(0,k);
      }};
  }
  function retrieve(question, mode="concept", k=3) {
    const ranked=search(mode).rank(question,k);
    const results=ranked.map(d=>({...d,score:round(d.score,4)}));
    if (!ranked.length || ranked[0].score<0.20) return {status:"abstain",answer:"No sufficiently relevant source found.",results};
    const d=ranked[0]; return {status:"supported",citation:d.id,title:d.title,answer:d.text,score:round(d.score,4),results};
  }
  function evaluate(mode="concept") {
    const engine=search(mode); let n=0,hits=0,reciprocal=0,abstained=0,unanswerable=0;
    const details=cases.map(c=>{const rank=engine.rank(c.question,3), retrieved=rank.map(d=>d.id); const pos=retrieved.findIndex(id=>c.expected.includes(id))+1;
      const decision = !rank.length || rank[0].score<0.20 ? "abstain" : "supported";
      if(c.expected.length) {n++; if(pos){hits++;reciprocal+=1/pos;}} else {unanswerable++; if(decision==="abstain")abstained++;}
      return {question:c.question,expected:c.expected.slice(),retrieved,decision};});
    return {answerable:n,unanswerable,hit_at_3:n?round(hits/n,3):null,mrr_at_3:n?round(reciprocal/n,3):null,abstention_rate_on_unanswerable:unanswerable?round(abstained/unanswerable,3):null,cases:details};
  }
  globalThis.PortfolioDemos = Object.freeze({fleet,retrieve,evaluate,fleetMonths:Object.freeze(["2027-01","2027-02"]),exampleQuestions:Object.freeze(cases.map(c=>c.question)),fixtures:()=>JSON.parse(JSON.stringify(fixtures)),documents:()=>JSON.parse(JSON.stringify(docs))});
})();

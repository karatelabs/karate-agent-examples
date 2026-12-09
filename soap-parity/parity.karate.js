// parity.karate.js — one suite against both services, every difference read as a classed edit.
//
//   docker compose up --build -d --wait
//   java -jar karate-agent-<version>.jar launch parity.karate.js
//
// REFERENCE_URL and CANDIDATE_URL override the two endpoints (a container reaches the host's services at
// host.docker.internal). WAIVE=fault-code adds the waiver below.

var reference = Settings.sysenv('REFERENCE_URL', 'http://localhost:18080/CustomerServicePort');
var candidate = Settings.sysenv('CANDIDATE_URL', 'http://localhost:18081/CustomerServicePort');

// An ignore rule re-classifies an edit as `ignored`, keeping its class, and owes a reason and an owner.
var waivers = Settings.sysenv('WAIVE', '') === 'fault-code' ? [{
  id: 'fault-code', class: 'value', scope: '/response/body/fault/code',
  reason: 'WCF reports the declared NoSuchCustomerException as a Client fault, CXF as a Server fault',
  owner: 'migration team'
}] : [];

var pair = Contract.pair({
  suite: 'features',
  spec: 'customers',              // the cov.wsdl alias in karate-boot.js
  reference: reference,
  candidate: candidate,
  ignore: waivers,
  full: true,                     // each row's edits with both values
  draft: true                     // under target/: drop it to keep the evidence in contract/pairs/
});
if (pair.error) {
  throw 'parity: no pair was minted — ' + pair.error;
}

console.log(Contract.read(pair.evidenceFile, { output: 'markdown' }).markdown);
var page = Contract.report(pair.evidenceFile);
if (page.error) {
  throw 'parity: the report page could not be written — ' + page.error;
}
console.log('parity: report ' + page.url);

({ report: page.httpUrl, outcomes: pair.outcomes, evidenceFile: pair.evidenceFile });

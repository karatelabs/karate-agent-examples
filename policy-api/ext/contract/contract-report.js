/*
 * karate-max paired-run report — the Alpine.js component behind ext/contract/pages/contract.html.
 * Reads window.KARATE_PAIR, which is VERBATIM what Contract.read returned (inlined as a <script> data
 * tag, so the page works off file:// and off a static site).
 *
 * The one rule this file obeys, and the reason it is thin: IT DERIVES NO CLAIM (D227f). Freshness, the
 * standing rung, the two halves of the proportion and every count come pre-computed from the verb that
 * owns them — a second implementation of what a pair means would eventually disagree with the first, and
 * the disagreement would surface as a claim nobody can attest. What is here is presentation only:
 * selecting, escaping, and the percentage rounding (floored, exactly as PairReport.pct does it, so the
 * page and the markdown never print two different numbers for one value).
 */
document.addEventListener('alpine:init', function () {
  Alpine.data('contractReport', function () {
    return {
      pair: window.KARATE_PAIR || {},
      expanded: {},
      filter: '',
      method: false,
      glossaryOpen: false,
      // a reference/candidate pair (parity mode): its one-leg classes and its operands carry those names
      get isParity() { return !!this.scope.reference; },
      get roles() { return this.isParity ? ['reference', 'candidate'] : ['provider', 'mock']; },
      get roleLabels() { return this.isParity ? ['Reference', 'Candidate'] : ['Provider', 'Mock']; },
      // the six outcome classes, in the order Divergence.CLASSES and PARITY_CLASSES declare them (the
      // vocabulary is the engine's — this page never invents a seventh, and never quietly drops one that
      // came back zero)
      get classes() {
        return this.isParity
          ? ['agreed', 'referenceFails', 'candidateFails', 'notassertedDivergence', 'agreedFailure', 'notmeasured']
          : ['agreed', 'staleMock', 'mockBug', 'notassertedDivergence', 'agreedFailure', 'notmeasured'];
      },

      // THE HEADLINE IS THE VERB'S. state, word, sentence and chips are minted by PairDigest and read
      // here — a verdict computed in the browser would be a second implementation of what a pair means
      // (D227f), and the markdown reader renders the identical block.
      get headline() { return this.pair.headline || {}; },
      get stateClass() {
        return { matched: 'k-sc-ready', diverged: 'k-sc-block', notmeasured: 'k-sc-conditional',
          withdrawn: 'k-sc-conditional' }[this.headline.state] || 'k-sc-conditional';
      },
      get heading() { return this.isParity ? 'Contract \u2014 reference vs candidate' : 'Contract \u2014 mock vs provider'; },
      get behaviourQuestion() {
        return this.isParity ? 'Did the reference and the candidate give the same answers?'
          : 'Did the mock and the provider give the same answers?';
      },
      get identityCaveatText() {
        return this.isParity ? 'Neither service\'s identity is independently verified.'
          : 'Provider identity is not independently verified.';
      },
      get wsdlText() {
        var w = this.scope.wsdl || {};
        return (w.root || '') + (w.alias ? ' (' + w.alias + ')' : '');
      },
      get subtitle() {
        var s = this.scope || {};
        if (this.isParity) {
          return (s.suite || 'One suite') + ' ran against the reference ' + s.reference + ' and against the candidate '
            + s.candidate + (s.providerEnv ? ' (' + s.providerEnv + ')' : '') + '.';
        }
        if (this.pair.absent) return 'One suite, run against the mock this project ships and against the real provider.';
        if (!s.suite) return 'One suite ran twice: against the mock this project ships, and against the real provider.';
        return s.suite + ' ran against the mock this project ships, and against ' + (s.provider || 'the provider')
          + (s.providerEnv ? ' (' + s.providerEnv + ')' : '') + '.';
      },
      // the one caveat the wire cannot close — a line on the Evidence card, with the full disclosure in
      // Method and evidence rather than as the first paragraph a reader meets
      get identityCaveat() { return !this.pair.rehearsal && !!this.pair.rehearsalCheck; },

      get scope() { return this.pair.scope || {}; },
      get claim() { return this.pair.claim || {}; },
      get proportion() { return this.claim.measuredProportion || {}; },
      get coverage() { return this.claim.claimCoverage || {}; },
      get measured() { return this.claim.measured === true; },
      get specMismatch() { return this.claim.specMismatch || {}; },
      get noSpec() { return this.claim.noSpec || null; },
      get freshness() { return this.pair.freshness || {}; },
      get refresh() { return this.pair.refresh || {}; },
      get warnings() { return this.pair.warnings || {}; },
      get ignored() { return this.pair.ignored || {}; },
      get excluded() { return this.pair.excluded || {}; },
      get coverageGraph() { return this.pair.coverageGraph || {}; },
      get outcomes() { return this.pair.outcomes || {}; },
      get notMeasured() { return this.pair.notMeasured || []; },
      get karateSummary() { return this.pair.karateSummary || ''; },
      get rehearsal() { return !!this.pair.rehearsal; },
      get draftNote() {
        return typeof this.pair.draft === 'string' ? this.pair.draft : 'exploratory, not project evidence';
      },
      get rehearsalNote() {
        var r = this.pair.rehearsal;
        return typeof r === 'string' ? r : (r && r.note)
          || (this.isParity ? 'a karate mock answered a leg, so this run is not evidence about the two live services'
          : 'the provider is itself a karate mock. Two instances of one mock agree by construction, so '
          + 'this run exercises the mechanism and is not evidence about a real provider');
      },

      // the LADDER, as the payload holds it. The page is written from the ARTIFACT (Contract.report
      // renders the full reading, not the summary), so every operation carries the bars it was asked.
      // THE RUNG THIS PAGE SHOWS IS THE STANDING ONE (`pair.rung`) — derived at read time, and WITHDRAWN
      // on a decayed pair with the prose that described it as in force stripped off. `claim.rungs.aggregate`
      // is the MINT-TIME rung and is only a fallback for a payload carrying no standing projection at all;
      // reaching for it on a decayed pair would put the withdrawn claim back in the one slot a reader
      // quotes, which is the defect the verb was fixed for and the renderer is the obvious place to
      // re-introduce it.
      get standing() { return this.pair.rung || this.aggregate; },
      get withdrawn() { return !!(this.pair.rung && this.pair.rung.withdrawnBy); },
      get rungs() { return (this.claim.rungs) || {}; },
      get aggregate() { return this.rungs.aggregate || {}; },
      get items() { return Array.isArray(this.rungs.items) ? this.rungs.items : []; },
      rungName: function (n) {
        return ['', 'shape-conformant', 'verified-against-mock', 'verified-against-provider',
          'proven-substitutable'][n] || '';
      },
      // the rung LABELS translate the ladder as label() translates the outcome classes: the payload,
      // Openapi.grade and the skill keep the ladder names, and rungHelp keeps each one in the tooltip
      rungLabel: function (n) {
        return (this.isParity
          ? ['', 'Declared in the contract', 'Passes against the candidate', 'Passes against the reference',
            'Candidate can stand in for the reference']
          : ['', 'Declared in the contract', 'Passes against the mock', 'Passes against the provider',
            'Mock can stand in for the provider'])[n] || 'not measured';
      },
      rungHelp: function (n) {
        return this.rungName(n) ? this.rungName(n) + ' (rung ' + n + ' of 4)' : 'no rung';
      },
      // …and a rung of null is NOT MEASURED, which takes no failure tint: "no verdict" is not "bad", the
      // same rule the outcome tiles obey.
      rungClass: function (rung) {
        if (rung === null || rung === undefined) return 'k-tagpill';
        return rung >= 4 ? 'k-ok' : rung >= 3 ? 'k-link' : rung >= 2 ? 'k-warn' : 'k-no';
      },
      toggle: function (id) { this.expanded[id] = !this.expanded[id]; },

      get freshWord() { return String(this.freshness.status || '').toUpperCase(); },
      // waivedBars entries are MAPS ({bar, item, reason, owner}); joining them raw printed "[object Object]"
      // on the one disclosure that most has to read cleanly
      get waivedBarsText() {
        return (this.standing.waivedBars || []).map(function (w) { return w && w.bar ? w.bar : w; }).join(', ');
      },

      get freshClass() {
        return { fresh: 'k-fresh-ok', stale: 'k-fresh-no', expired: 'k-fresh-no',
          unbindable: 'k-fresh-no', undatable: 'k-fresh-no' }[this.freshness.status] || 'k-fresh-warn';
      },

      // the divergence set, with the compared values on every difference (the artifact's own rows).
      get divergences() { return this.pair.divergences || []; },
      get shown() {
        var f = this.filter;
        return this.divergences.filter(function (d) { return !f || d.outcome === f; });
      },

      // a divergence row's PILL — every class gets a colour, including the neutral one
      outcomeClass: function (c) {
        return { agreed: 'k-ok', agreedFailure: 'k-warn', notmeasured: 'k-tagpill',
          staleMock: 'k-no', mockBug: 'k-no', referenceFails: 'k-no', candidateFails: 'k-no',
          notassertedDivergence: 'k-warn' }[c] || 'k-tagpill';
      },
      // a COUNT tile's tint — deliberately not the pill map: `notmeasured` takes no tint at all, because a
      // filled tile reads as a selected one, and this strip is also the filter
      outcomeTile: function (c) {
        return { agreed: 'k-ok', agreedFailure: 'k-warn',
          staleMock: 'k-no', mockBug: 'k-no', referenceFails: 'k-no', candidateFails: 'k-no',
          notassertedDivergence: 'k-warn' }[c] || '';
      },
      // THE LABELS TRANSLATE THE MODEL, they do not rename it: the payload keys stay `staleMock`,
      // `notassertedDivergence`, `notexercised`, and a reader who wants them has them in the artifact and
      // in the tile's own tooltip. An identifier shown as a label makes a reader learn a taxonomy before
      // they learn anything.
      label: function (c) {
        return { agreed: 'matched', staleMock: 'mock is out of date', mockBug: 'mock is wrong',
          referenceFails: 'reference failed', candidateFails: 'candidate failed',
          notassertedDivergence: 'difference the suite does not check',
          agreedFailure: 'both legs failed', notmeasured: 'not compared' }[c] || c;
      },
      // which classes are actually IN `divergences` — the only ones a filter over it can select. The
      // others are counted from the same source but live elsewhere, so their tiles do not pretend to filter.
      // In a reference/candidate pair a row whose responses differ is a finding, `agreedFailure` included.
      filterable: function (c) {
        return c === 'staleMock' || c === 'mockBug' || c === 'referenceFails' || c === 'candidateFails'
          || c === 'notassertedDivergence' || (this.isParity && c === 'agreedFailure');
      },
      // the tooltip keeps the MODEL's identifier beside the reader's label, so translating the surface
      // never costs a reader the vocabulary the artifact and the skill use
      outcomeHelp: function (c) {
        return c + ' — ' + {
          agreed: 'identical on both legs, at the verdict layer AND the response layer',
          staleMock: 'the mock passed and the provider failed. The mock is behind the provider',
          mockBug: 'the provider passed and the mock failed',
          referenceFails: 'the candidate passed and the reference failed',
          candidateFails: 'the reference passed and the candidate failed',
          notassertedDivergence: 'both legs passed and the responses differ. The suite does not assert '
            + 'the field that differs',
          agreedFailure: this.isParity ? 'both legs failed. It is a finding where their responses differ'
            : 'both legs failed. That is agreement about behaviour, not a finding about the mock',
          notmeasured: 'no verdict about behaviour was produced. Causes: an environment failure, a '
            + 'skipped leg, a failed precondition probe, a read over ambient state, or a divergence that '
            + 'did not reproduce'
        }[c] || '';
      },

      /**
       * A proportion as a percentage — ROUNDED DOWN except at a true 1.0, the same arithmetic
       * PairReport.pct does. Ordinary rounding would print "100%" for 199 divergence-free operations out
       * of 200, which is the one number this page may not overstate.
       */
      pct: function (value) {
        if (typeof value !== 'number') return 'not measured';
        return (value >= 1 ? 100 : Math.min(99, Math.floor(value * 100))) + '%';
      },

      // ---- the glossary ----
      // PAGE-OWNED DATA, and deliberately: it defines the words the artifact uses, it does not compute a
      // number from the payload, so D227f is not in play. It is static so the page still explains itself
      // off file:// with no server to ask — which is how most readers meet it (a published CI report).
      openGlossary: function (key) {
        this.glossaryOpen = true;
        var self = this;
        this.$nextTick(function () {
          var el = document.getElementById('gloss-' + key);
          if (el) {
            el.scrollIntoView({ block: 'start' });
            el.classList.add('k-gloss-hi');
            setTimeout(function () { el.classList.remove('k-gloss-hi'); }, 1400);
          }
        });
      },

      glossary: [
        {
          key: 'setup', title: 'What is being compared',
          intro: 'One suite runs twice in one session — once against your mock, once against the real '
            + 'provider — and the run reports every place the two answers differed.',
          terms: [
            { t: 'provider', d: 'The real service. A URL you hand in: a deployed environment, a staging box, a local build.' },
            { t: 'mock', d: 'The stand-in your project ships to consuming teams. Name it, or the harness synthesizes one from your spec — which agrees with spec-shaped assertions by construction, and is a different subject from the mock you ship. A pair minted without a spec must name its mock: there is no document to synthesize one from.' },
            { t: 'leg', d: 'One of the two runs: the mock leg and the provider leg. Same suite, same scenario order, one session.' },
            { t: 'paired run', d: 'The two legs together, plus the difference set they produce. One pair id is stamped at the top and both legs carry it.' },
            { t: 'operation', d: 'One endpoint in your contract — the unit everything here is counted in (GET /policies/{id}, and so on).' }
          ]
        },
        {
          key: 'numbers', title: 'The two numbers',
          intro: 'Neither means anything alone. The report always shows them together.',
          terms: [
            { t: 'declared', d: 'Every operation your contract declares. The denominator of scope.' },
            { t: 'exercised', d: 'An operation this run actually sent at least one request to.' },
            { t: 'admissible', d: 'An exercised operation that produced a verdict. The denominator of the proportion.' },
            { t: 'divergence-free', d: 'An admissible operation where the two legs did not differ.' },
            { t: 'not tested', d: 'A declared operation this run never exercised. It is not measured, and never substitutable.' }
          ]
        },
        {
          key: 'outcomes', title: 'What each scenario came back as',
          intro: 'Every scenario lands in exactly one class. Three of them are findings.',
          terms: [
            { t: 'matched', cls: 'k-ok', d: 'Identical on both legs, at the verdict layer and at the response layer. (agreed)' },
            { t: 'mock is out of date', cls: 'k-no', d: 'The mock passed and the provider failed. The mock is behind the provider. (staleMock)' },
            { t: 'mock is wrong', cls: 'k-no', d: 'The provider passed and the mock failed. (mockBug)' },
            { t: 'reference failed', cls: 'k-no', d: 'In a reference/candidate pair: the candidate passed and the reference failed. (referenceFails)' },
            { t: 'candidate failed', cls: 'k-no', d: 'In a reference/candidate pair: the reference passed and the candidate failed. (candidateFails)' },
            { t: 'difference the suite does not check', cls: 'k-warn', d: 'Both legs passed and the responses still differ. A finding about your suite: it does not assert the field that differs. (notassertedDivergence)' },
            { t: 'both legs failed', cls: 'k-warn', d: 'Both legs failed. Agreement about behaviour, not a finding about the mock; in a reference/candidate pair it is a finding where the two responses differ. (agreedFailure)' },
            { t: 'not compared', cls: 'k-tagpill', d: 'No verdict was produced: an environment failure, a skipped leg, an unequal starting state, a read over ambient data, or a difference that did not reproduce. It is not zero and it is not agreement. (notMeasured)' }
          ]
        },
        {
          key: 'rung', title: 'Evidence levels — what the evidence lets you say',
          intro: 'Four cumulative levels (the rungs of the contract ladder). Each holds only if every level '
            + 'below it holds, and each is a counted statement with the evidence for every bar under it. '
            + 'The whole run\'s level is the lowest of its operations\' levels, and it stays below the top '
            + 'while any declared operation is not tested.',
          terms: [
            { t: '1 Declared in the contract', cls: 'k-no', d: 'Your contract declares this operation. Nothing is claimed about its behaviour. (shape-conformant)' },
            { t: '2 Passes against the mock', cls: 'k-warn', d: 'A suite exercised it against the mock, and the mock leg passed. This is what an everyday per-commit run already earns. (verified-against-mock)' },
            { t: '3 Passes against the provider', cls: 'k-link', d: 'The provider leg exercised it, sent its requests to the target it was given, and passed. It does not by itself say a real provider answered — a rehearsal pair reaches this level too, and is stopped here. What answered is the rehearsal bar. (verified-against-provider)' },
            { t: '4 Mock can stand in for the provider', cls: 'k-ok', d: 'The two legs were compared and did not differ, at both layers, under conditions strict enough for the claim. This is the claim consumers care about. (proven-substitutable)' },
            { t: 'bar', d: 'One counted condition a level rests on. A bar whose only evidence is that nothing refused it is not evidence: 0 of 0 reads not checked, never passed.' }
          ]
        },
        {
          key: 'waiver', title: 'Waivers and disclosures',
          terms: [
            { t: 'ignore rule', d: 'A declared waiver for an expected difference — surrogate ids, timestamps. It carries a reason and an owner, it re-classifies rather than hides (both values are kept), and it is marked stale when it covered nothing. Nothing is ignored by default.' },
            { t: 'data profile', d: 'seeded — the suite creates everything it needs through the API, so the mock starts empty by construction; the only profile that reaches level 4. fixture — both legs are pre-loaded from one declared file, whose digest becomes a freshness binding. ambient — whatever data the two targets happen to hold, where a data difference reads as a behaviour difference.' },
            { t: 'rehearsal', cls: 'k-warn', d: 'A karate mock answered the provider leg. Two instances of one mock agree by construction, so the run exercises the mechanism and is not evidence about a real provider.' },
            { t: 'draft', cls: 'k-warn', d: 'Minted with {draft:true} — exploratory, not project evidence, whatever directory it sits in.' }
          ]
        },
        {
          key: 'freshness', title: 'Freshness — evidence decays',
          intro: 'The pair is a committed file and is never rewritten, so freshness is calculated when '
            + 'you read it. The same bytes can read fresh today and expired next month. Anything other '
            + 'than fresh withdraws the evidence level rather than lowering it.',
          terms: [
            { t: 'fresh', cls: 'k-ok', d: 'Every binding still matches, and the evidence is inside its maximum age.' },
            { t: 'stale', cls: 'k-no', d: 'A binding changed. The bindings are the suite, the mock, the spec, the data profile, any declared fixture, and the rulebooks — editing a fixture decays a pair exactly as editing the spec does. This evidence is about a different subject than the one you have now.' },
            { t: 'expired', cls: 'k-no', d: 'Nothing visible changed, but the evidence is older than its maximum age.' },
            { t: 'unbindable', cls: 'k-no', d: 'The pair records no binding digests, so nothing can check what it is evidence about.' },
            { t: 'undatable', cls: 'k-no', d: 'Its execution time is unreadable, so its age can never be established.' }
          ]
        }
      ],

      // A compared value, set as text (never injected); an absent one says so rather than reading blank.
      absent: function (value) { return value === null || value === undefined; },
      cellText: function (value) {
        if (value === null || value === undefined) return '';
        // a SOAP Fault's code is a chain of expanded names: read as names, the envelope's namespace dropped
        if (Array.isArray(value) && value.length && value.every(function (v) { return typeof v === 'string'; })) {
          return value.map(function (v) {
            var m = /^\{(http:\/\/schemas\.xmlsoap\.org\/soap\/envelope\/|http:\/\/www\.w3\.org\/2003\/05\/soap-envelope)\}(.+)$/.exec(v);
            return m ? m[2] : v;
          }).join(' \u203a ');
        }
        // an object or array arrives VERBATIM for short values (Divergence.elide only stringifies the
        // long ones), and String() turned both sides of a real difference into "[object Object]"
        return typeof value === 'object' ? JSON.stringify(value) : String(value);
      },
      // the operand as stored, for the tooltip of a cell cellText shortened
      cellTitle: function (value) {
        return Array.isArray(value) ? value.join(' \u203a ') : '';
      },

      // ---- where a difference is: its call, the operation, and each leg's own Karate report ----
      // Opened through the console, the legs are under the `pairs` artifact root; opened off disk, beside the page.
      get servedHere() { return location.pathname.indexOf('/api/artifacts/') === 0; },
      legBase: function (role) {
        var r = (this.pair.legReports || {})[role];
        return r ? { base: this.servedHere && r.served ? r.served : r.href, features: r.features || {} } : null;
      },
      // the scenario's card in that leg's feature report; null where the page was not written
      scenarioHref: function (role, row) {
        var leg = this.legBase(role);
        var page = leg && row && leg.features[row.feature];
        if (!page || !leg.base) return null;
        return leg.base + page + (row.refId ? '#' + row.refId : '');
      },
      summaryHref: function (role) {
        var leg = this.legBase(role);
        return leg && leg.base ? leg.base + 'karate-summary.html' : null;
      },
      slotOf: function (at) {
        var m = /^(\/probe)?\/exchanges\/(\d+)(.*)$/.exec(at || '');
        return m ? { at: (m[1] || '') + '/exchanges/' + m[2], n: Number(m[2]), probe: !!m[1], rest: m[3] } : null;
      },
      callOf: function (row, at) {
        var s = this.slotOf(at);
        var calls = ((row || {}).slots || {}).calls || [];
        for (var i = 0; s && i < calls.length; i++) {
          if (calls[i].at === s.at) return calls[i];
        }
        return null;
      },
      // a WSDL operation by its local name; a `METHOD /path` one as it is
      opName: function (op) {
        var s = String(op || '');
        return s.indexOf(' ') < 0 && s.lastIndexOf('/') >= 0 ? s.slice(s.lastIndexOf('/') + 1) : s;
      },
      pathText: function (rest) {
        var segs = String(rest || '').split('/').filter(function (x) { return x; });
        var words = { mediaType: 'media type', headers: 'header' };
        if (segs[0] === 'response' && segs.length > 1) segs.splice(0, 2, 'response ' + (words[segs[1]] || segs[1]));
        return segs.join(' › ');
      },
      // "call 2 · getCustomersByName · response body › fault › code"; the raw pointer is kept beside it
      address: function (row, at) {
        var s = this.slotOf(at);
        if (!s) return at;
        var c = this.callOf(row, at) || {};
        var op = c.operation || (c.reference || {}).operation || (c.candidate || {}).operation;
        var parts = [(s.probe ? 'Background call ' : 'call ') + (s.n + 1)];
        if (op) parts.push(this.opName(op));
        if (this.pathText(s.rest)) parts.push(this.pathText(s.rest));
        return parts.join(' · ');
      },
      callLine: function (row, at, role) {
        var c = this.callOf(row, at);
        return (c && c[role] && c[role].line) || null;
      },
      // each leg's link for one difference: the scenario's card, named with the line of the step that made the call
      legLinks: function (row, at) {
        var self = this;
        return this.roles.map(function (role) {
          var line = self.callLine(row, at, role);
          return { role: role, href: self.scenarioHref(role, row), line: line,
            text: role + (line ? ', line ' + line : ''),
            title: 'The scenario in the ' + role + ' leg\'s Karate report' + (line ? '. The call is the step at line '
              + line + '; its HTTP exchange is under that step' : '') };
        }).filter(function (l) { return l.href; });
      },
      // the ladder's bar ids, under this pair's role names; the artifact keeps the ids
      barLabel: function (bar) {
        if (!this.isParity) return bar;
        return { mockGreen: 'candidateGreen', providerGreen: 'referenceGreen' }[bar] || bar;
      },
      // the artifact's prose marks code with backticks: text and code runs, set as text
      code: function (text) {
        var parts = String(text == null ? '' : text).split('`');
        if (parts.length % 2 === 0) return [{ t: parts.join('`'), code: false }];
        return parts.map(function (t, i) { return { t: t, code: i % 2 === 1 }; })
          .filter(function (p) { return p.t; });
      },
      // every scenario carrying a waived difference; the full reading lists them on `scenarios`
      get waived() {
        var rows = Array.isArray(this.pair.scenarios) ? this.pair.scenarios : this.divergences.concat(this.notMeasured);
        return rows.filter(function (r) { return (r.ignored || []).length; });
      },
      get findingsText() {
        var f = this.headline.findings;
        if (!f) return '(' + this.divergences.length + ')';
        return '(' + f.scenarios + (f.scenarios === 1 ? ' scenario' : ' scenarios')
          + (f.differences ? ' · ' + f.differences + (f.differences === 1 ? ' difference' : ' differences') : '') + ')';
      },

      // A reference/candidate edit's class; a faultDetail one names the class it had.
      editClass: function (f) {
        return f['class'] ? f['class'] + (f.underlying ? ' (' + f.underlying + ')' : '') : '';
      },
      // A reference/candidate row's schema findings, one entry per leg and address; they are no edit.
      findings: function (row) {
        var by = (row.slots || {}).findings || {};
        var out = [];
        Object.keys(by).forEach(function (role) {
          (by[role] || []).forEach(function (g) { out.push({ role: role, at: g.at, code: g.code }); });
        });
        return out;
      },

      // the shared report top-nav (core's KarateReport util): a sibling tab appears only when the writer
      // stamped its href, i.e. when that page was really published beside this one
      // a reference/candidate pair's legs, in place of the provider/mock terms the glossary opens with
      paritySetup: {
        key: 'setup', title: 'What is being compared',
        intro: 'One suite runs twice in one session, once against each live service, and the run reports every '
          + 'place the two answers differed, each difference as an edit with a class.',
        terms: [
          { t: 'reference', d: 'The service being replaced. Its answers are the ones the candidate is held to.' },
          { t: 'candidate', d: 'The service replacing it. No mock is involved, so the evidence stops at level 3.' },
          { t: 'leg', d: 'One of the two runs: the reference leg and the candidate leg. Same suite, same scenario order, one session.' },
          { t: 'edit class', d: 'httpStatus, nilVsAbsent, typeAnnotation, order, faultDetail or value. An ignore rule can select by class.' },
          { t: 'operation', d: 'One operation in your contract, the unit everything here is counted in.' }
        ]
      },

      init: function () {
        var d = window.KARATE_PAIR || {};
        if (this.isParity) {
          document.title = this.heading;
          this.glossary = [this.paritySetup].concat(this.glossary.slice(1));
        }
        var tabs = [];
        if (d.coverageHref) tabs.push({ key: 'coverage', title: 'Coverage', href: d.coverageHref });
        if (d.traceabilityHref) tabs.push({ key: 'traceability', title: 'Traceability', href: d.traceabilityHref });
        tabs.push({ key: 'contract', title: 'Contract', href: 'contract.html' });
        if (d.governanceHref) tabs.push({ key: 'governance', title: 'Governance', href: d.governanceHref });
        if (window.KarateReport) KarateReport.renderTopNav({ current: 'contract', summary: d.karateSummary, tabs: tabs });
      }
    };
  });
});

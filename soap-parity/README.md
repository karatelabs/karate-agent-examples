# SOAP parity: Apache CXF and CoreWCF from one WSDL

Two live implementations of one SOAP contract, for a paired run: a team moving a SOAP service from Java to
.NET keeps both up and sends one suite to each. Both serve the same seeded data, and neither puts a
timestamp or a generated id in a response, so any difference between them comes from the platform or its
serializer.

```
wsdl/CustomerService.wsdl   the contract (Apache CXF's wsdl_first sample, verbatim)
reference-cxf/              the reference: Apache CXF 4.2.4 on embedded Jetty, Java 21, wsdl2java-generated
candidate-corewcf/          the candidate: CoreWCF 1.9.2 on ASP.NET Core, .NET 10, dotnet-svcutil-generated
requests/                   SOAP 1.1 request envelopes, one per call below
compose.yaml                both services, with healthchecks
features/                   the Karate suite both services answer to
karate-boot.js              binds the WSDL as the coverage source `customers`
karate-config.js            each run's endpoint
parity.karate.js            the paired run: the suite against both, a classified difference set
```

## Run it

You need Docker. The first build takes about two minutes, most of it pulling base images and Maven and NuGet
packages.

```bash
docker compose up --build -d --wait
```

| | endpoint | WSDL |
| --- | --- | --- |
| reference (CXF) | `http://localhost:18080/CustomerServicePort` | `http://localhost:18080/CustomerServicePort?wsdl` |
| candidate (CoreWCF) | `http://localhost:18081/CustomerServicePort` | `http://localhost:18081/CustomerServicePort?wsdl` |

Send one request to both:

```bash
for port in 18080 18081; do
  curl -s -X POST -H 'Content-Type: text/xml; charset=utf-8' -H 'SOAPAction: ""' \
    --data-binary @requests/getCustomersByName-smith.xml http://localhost:$port/CustomerServicePort; echo
done
```

Stop and remove both:

```bash
docker compose down
```

## From the WSDL alone: scaffold to a classified divergence set

You can start with nothing but the WSDL's address and the two endpoints. Serve karate-agent on an empty
project folder and call its JS API (`POST /api/eval`, or the same verbs over MCP). The agent reaches the
services at `host.docker.internal` from inside its container. Each step is one call:

```js
const W = 'http://host.docker.internal:18080/CustomerServicePort?wsdl'
const REF = 'http://host.docker.internal:18080/CustomerServicePort'
const CAND = 'http://host.docker.internal:18081/CustomerServicePort'

Wsdl.summary(W); Wsdl.operations(W)        // SOAP 1.1 document/literal; getCustomersByName (fault NoSuchCustomerException), updateCustomer (one-way)
Wsdl.scaffold(W, { out: 'soap', target: REF })
// soap/: CustomerServicePort.wsdl, karate-boot.js (cov.wsdl, cov.requirements), karate-config.js,
// checks/customerserviceservice.feature (one scenario per operation), requirements/derived.md
Work.use('/work/<project>/soap')           // the full path the answer's hint names
Runner.suite('checks/customerserviceservice.feature')   // 2 of 2 green, on sampled values
Coverage.gaps(); Report.generate()         // both operations covered, happy path only
```

The scaffolded scenarios send sampled values, and that first run writes a customer named `string` into the
reference alone. Before you run the pair:
- Put the seeded data in the scenarios: `Smith` for the found records, `Nobody` for the declared fault.
- Tag each scenario with the criterion it verifies, for example `@req=CUSTOMERSERVICE-002/2` for the fault.
- Write every assertion on a path from `response`.
- Recreate both services from the seed (`docker compose up -d --wait --force-recreate`).

Then:

```js
Runner.suite('checks')                     // every operation covered with its fault; every derived criterion covered
Contract.pair({ suite: 'checks', spec: 'CustomerServicePort.wsdl', reference: REF, candidate: CAND,
  full: true, draft: true })
```

The pair lists each scenario as a row. The `Smith` row and the update with its read-back are `agreed`. The
`Nobody` row carries one edit: `/exchanges/0/response/body/fault/code`, class `value`, `Server` on the
reference and `Client` on the candidate. The claim reads 2 of 2 declared operations exercised and 1
divergence-free. Envelope prefixes, namespace declarations and `revenue`'s lexical form (`1.25000005E7`
against `12500000.5`) differ on the wire but are no edit. The kit's own suite in `features/` adds the
no-name fault and a read-back that names no charset, which gives the full set under "Reading the result".
`Skill.help('migration', 'parity')` covers fixing or waiving each edit.

## Compare them: the paired run

The folder is a Karate project. `karate-boot.js` binds the WSDL as the coverage source `customers`;
`karate-config.js` hands each run its endpoint through `contract.target`. The suite in `features/` reads each
response by local name (`response.Envelope.Body.getCustomersByNameResponse.return`), so it passes against
either stack whatever prefixes it writes. `parity.karate.js` sends that suite to both services through
`Contract.pair` in parity mode and prints the classified difference set:

The engine is `karate-agent` 21.5.1 or later.

```bash
docker compose up --build -d --wait --force-recreate      # both services from their seed data
java -jar karate-agent-<version>.jar launch parity.karate.js
```

From a container, point the script at the host: `-e REFERENCE_URL=http://host.docker.internal:18080/CustomerServicePort`
and `-e CANDIDATE_URL=http://host.docker.internal:18081/CustomerServicePort`. The pair it runs is

```js
Contract.pair({ suite: 'features', spec: 'customers',
  reference: 'http://localhost:18080/CustomerServicePort',
  candidate: 'http://localhost:18081/CustomerServicePort', full: true, draft: true })
```

`spec` may also be the candidate's own metadata, `http://localhost:18081/CustomerServicePort?wsdl`, which loads
its `?wsdl=wsdl0` and `?xsd=xsd0` imports and reads the same differences.

### Reading the result

Each scenario is a row: `agreed`, or `notassertedDivergence` when both legs passed and the responses still
differ. Each difference on a row is an edit with an address (`at`), a `class` and both values. This pair reads:

| scenario | edit | class | reference | candidate |
| --- | --- | --- | --- | --- |
| `Smith`, `Jones` | none | | | |
| `Nobody` | `/exchanges/0/response/body/fault/code` | `value` | `Server` | `Client` |
| no name | `/exchanges/0/response/body/fault/code` | `value` | `Server` | `Client` |
| no name | `/exchanges/0/response/body/fault/reason` | `value` | `…name=null` | `…name=` |
| `updateCustomer`, then read back | `/exchanges/1/response/mediaType/charset` | `value` | `iso-8859-1` | `utf-8` |

The two stacks also differ in envelope prefix, namespace declarations, `Content-Type` spacing and the lexical
form of an `xs:double` (`0.0` against `0`); the comparison reads those as equal, so they are no edit. The
charset edit comes from the read-back, which names no charset in its request, as some clients do; each stack
answers it in its own default encoding. The read-back's edit belongs to `getCustomersByName`, so
`updateCustomer`, whose own `202` agrees, is not divergent. The read-back retries until the customer is there,
because CXF applies a one-way call after answering it.

### Waiving a difference

A difference that no client depends on is waived, not hidden. `WAIVE=fault-code` adds this rule:

```js
ignore: [{ id: 'fault-code', class: 'value', scope: '/response/body/fault/code',
           reason: 'WCF reports the declared NoSuchCustomerException as a Client fault, CXF as a Server fault',
           owner: 'migration team' }]
```

```bash
WAIVE=fault-code java -jar karate-agent-<version>.jar launch parity.karate.js
```

Both fault-code edits move to their row's `ignored` list with their class kept, the `Nobody` row reads
`agreed`, and the waiver register counts the rule with its reason and owner. Drop `draft: true` in the script to
write the evidence to `contract/pairs/` for committing.

The same pair runs as a test: `CxfToCoreWcfParityTest` in `karate-max` starts this compose project and asserts
each of these readings.

## The seeded data

| call | request | answer |
| --- | --- | --- |
| `getCustomersByName` `Smith` | `getCustomersByName-smith.xml` | two customers: id 1 with every field set, id 2 with a `nil` address between two others and no `birthDate` |
| `getCustomersByName` `Jones` | `getCustomersByName-jones.xml` | one customer with every optional field unset |
| `getCustomersByName` `Nobody` | `getCustomersByName-unknown.xml` | the declared `NoSuchCustomerException` fault |
| `getCustomersByName`, no `name` | `getCustomersByName-noname.xml` | the same fault, its `customerName` nil |
| `updateCustomer` (one-way) | `updateCustomer-brown.xml` | `202`, no body; adds or replaces customer 4, `Brown` |
| `getCustomersByName` `Brown` | `getCustomersByName-brown.xml` | the fault before the update, customer 4 after it |

The data is in memory and an update changes it, so restart the services to get the seed back. The two
copies of the seed are `reference-cxf/.../CustomerServiceImpl.java` and
`candidate-corewcf/CustomerServiceImpl.cs`; change both or neither.

## How each side is built

**Reference.** `cxf-codegen-plugin` generates the JAX-WS interface and JAXB types from the WSDL at build time;
`CustomerServiceImpl` implements the interface and `Server` publishes it with `Endpoint.publish`. `?wsdl`
serves the packaged WSDL with its `soap:address` set to the address the request used.

**Candidate.** `Contract.cs` is `dotnet-svcutil` output with the `System.ServiceModel` attributes changed to
CoreWCF's, the way a team keeping its existing clients would start. svcutil emits `XmlSerializer` types, and
only `XmlSerializer` can write the WSDL's unqualified child elements; `DataContractSerializer` qualifies
every member. Two changes were needed on the service side, each noted in `Contract.cs`:
- Both operations have `soapAction=""`. WCF dispatches by action and refuses two operations with the same
  one, so `DispatchByBodyElement.cs` picks the operation by the Body's wrapper element.
- svcutil's `ReplyAction="*"` is removed, because CoreWCF leaves an operation with a wildcard action out of
  `?wsdl`.

CoreWCF does not serve the WSDL file. It generates metadata from the contract: `?wsdl` (binding and service
in `http://tempuri.org/`), which imports `?wsdl=wsdl0` (portType and messages), which imports `?xsd=xsd0`
(one schema). `?singleWsdl` serves the same as one document.

To build without Docker you need JDK 21 and Maven (`mvn -f reference-cxf/pom.xml package`, then
`java -jar reference-cxf/target/app/reference-cxf.jar`), and the .NET 10 SDK
(`dotnet run --project candidate-corewcf`). `PORT` sets the CXF port; `ASPNETCORE_HTTP_PORTS` sets the
CoreWCF one.

## Provenance and licence

`wsdl/CustomerService.wsdl` is from **Apache CXF**, licensed **Apache-2.0** (<https://github.com/apache/cxf>,
`LICENSE`). It is the file
`distribution/src/main/release/samples/wsdl_first/src/main/resources/CustomerService.wsdl` at tag `cxf-4.2.5`
(commit `9c143cb41394530b1c5af96cebe53c9915435b5f`, blob `f6881480d0df06737b901f1898da3cf307fb2a80`). It is
copied byte for byte and keeps its ASF licence header. Do not edit it; refresh it from the source. Every
other file here is original work.

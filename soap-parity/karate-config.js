function fn() {
  // Contract.pair hands each leg its endpoint through `contract.target`; a plain run hits the reference.
  var serviceUrl = karate.properties['contract.target'] || 'http://localhost:18080/CustomerServicePort';
  return { serviceUrl: serviceUrl };
}

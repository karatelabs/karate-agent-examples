// Registers the contract as the WSDL coverage source: the alias `customers` is what Contract.pair's
// `spec` names, and it puts the WSDL's operations in the coverage namespace `wsdl.customers`.
var cov = boot.ext('coverage');
cov.wsdl = { customers: 'wsdl/CustomerService.wsdl' };

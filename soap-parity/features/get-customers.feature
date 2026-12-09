Feature: getCustomersByName, written from wsdl/CustomerService.wsdl

  Background:
    * url serviceUrl

  Scenario: two customers share a name, the second with a nil address and no birth date
    * request read('../requests/getCustomersByName-smith.xml')
    * soap action ''
    * status 200
    * match response.Envelope.Body.getCustomersByNameResponse.return == '#[2]'
    * match response.Envelope.Body.getCustomersByNameResponse.return[0] contains { customerId: 1, name: 'Smith', birthDate: '1971-03-14', type: 'PRIVATE', address: '#[2]' }
    * match response.Envelope.Body.getCustomersByNameResponse.return[1] contains { customerId: 2, address: ['Smith & Sons Ltd', null, 'Shelbyville'], birthDate: '#notpresent', revenue: 12500000.5, type: 'BUSINESS' }

  Scenario: one customer whose optional fields are all unset
    * request read('../requests/getCustomersByName-jones.xml')
    * soap action ''
    * status 200
    * match response.Envelope.Body.getCustomersByNameResponse.return == { customerId: 3, name: 'Jones', revenue: 0 }

  Scenario: an unknown name is the declared NoSuchCustomerException fault
    * request read('../requests/getCustomersByName-unknown.xml')
    * soap action ''
    * status 500
    * match response.Envelope.Body.Fault.faultstring contains 'Nobody'
    * match response.Envelope.Body.Fault.detail.NoSuchCustomer == { customerName: 'Nobody' }

  Scenario: a request with no name is the same fault, its customerName nil
    * request read('../requests/getCustomersByName-noname.xml')
    * soap action ''
    * status 500
    * match response.Envelope.Body.Fault.detail.NoSuchCustomer == { customerName: '#null' }

Feature: updateCustomer (one-way), then read the customer back

  Background:
    * url serviceUrl

  Scenario: a new customer is added and can be found by name
    * request read('../requests/updateCustomer-brown.xml')
    * soap action ''
    * status 202

    * request read('../requests/getCustomersByName-brown.xml')
    # one-way: a service may apply the update after its 202, so read back until the customer is there
    * configure retry = { count: 10, interval: 200 }
    * retry until responseStatus == 200
    # this call names no charset, as some clients send it; the two stacks answer it in different encodings
    * configure charset = null
    * soap action ''
    * status 200
    * match response.Envelope.Body.getCustomersByNameResponse.return == { customerId: 4, name: 'Brown', address: '7 Elm Row', numOrders: 0, revenue: 250, type: 'PRIVATE' }

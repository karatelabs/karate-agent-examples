package io.karatelabs.examples.soapparity;

import com.example.customerservice.Customer;
import com.example.customerservice.CustomerService;
import com.example.customerservice.CustomerType;
import com.example.customerservice.NoSuchCustomer;
import com.example.customerservice.NoSuchCustomerException;
import jakarta.jws.WebService;

import javax.xml.datatype.DatatypeFactory;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;

/**
 * The in-memory customer directory. The seed is the same one candidate-corewcf/CustomerStore.cs holds:
 * keep the two in step, or a difference between the services is a data difference, not a platform one.
 */
@WebService(
        serviceName = "CustomerServiceService",
        portName = "CustomerServicePort",
        targetNamespace = "http://customerservice.example.com/",
        endpointInterface = "com.example.customerservice.CustomerService",
        wsdlLocation = "classpath:wsdl/CustomerService.wsdl")
public class CustomerServiceImpl implements CustomerService {

    private final Map<Integer, Customer> customers = new TreeMap<>();

    public CustomerServiceImpl() {
        Customer c1 = new Customer();
        c1.setCustomerId(1);
        c1.setName("Smith");
        c1.getAddress().addAll(List.of("12 Pine Street", "Springfield"));
        c1.setNumOrders(3);
        c1.setRevenue(12500.75);
        c1.setTest(new BigDecimal("1.50"));
        c1.setBirthDate(DatatypeFactory.newDefaultInstance().newXMLGregorianCalendar("1971-03-14"));
        c1.setType(CustomerType.PRIVATE);
        put(c1);

        Customer c2 = new Customer();
        c2.setCustomerId(2);
        c2.setName("Smith");
        c2.getAddress().addAll(Arrays.asList("Smith & Sons Ltd", null, "Shelbyville"));
        c2.setNumOrders(41);
        c2.setRevenue(12500000.5);
        c2.setTest(new BigDecimal("0.10"));
        c2.setType(CustomerType.BUSINESS);
        put(c2);

        Customer c3 = new Customer();
        c3.setCustomerId(3);
        c3.setName("Jones");
        c3.setRevenue(0);
        put(c3);
    }

    private synchronized void put(Customer customer) {
        customers.put(customer.getCustomerId(), customer);
    }

    @Override
    public synchronized List<Customer> getCustomersByName(String name) throws NoSuchCustomerException {
        List<Customer> found = new ArrayList<>();
        for (Customer c : customers.values()) {
            if (name != null && Objects.equals(name, c.getName())) {
                found.add(c);
            }
        }
        if (found.isEmpty()) {
            NoSuchCustomer detail = new NoSuchCustomer();
            detail.setCustomerName(name);
            throw new NoSuchCustomerException("Did not find any matching customer for name=" + name, detail);
        }
        return found;
    }

    @Override
    public void updateCustomer(Customer customer) {
        if (customer != null) {
            put(customer);
        }
    }

}

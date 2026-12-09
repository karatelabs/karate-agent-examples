using CoreWCF;

namespace CustomerService
{
    // The in-memory customer directory. The seed is the same one reference-cxf's CustomerServiceImpl holds:
    // keep the two in step, or a difference between the services is a data difference, not a platform one.
    [ServiceBehavior(InstanceContextMode = InstanceContextMode.Single, ConcurrencyMode = ConcurrencyMode.Multiple)]
    public class CustomerServiceImpl : ICustomerService
    {
        private readonly SortedDictionary<int, customer> customers = new();

        public CustomerServiceImpl()
        {
            Put(new customer
            {
                customerId = 1,
                name = "Smith",
                address = new[] { "12 Pine Street", "Springfield" },
                numOrders = 3, numOrdersSpecified = true,
                revenue = 12500.75,
                test = 1.50m, testSpecified = true,
                birthDate = new DateTime(1971, 3, 14), birthDateSpecified = true,
                type = customerType.PRIVATE, typeSpecified = true,
            });
            Put(new customer
            {
                customerId = 2,
                name = "Smith",
                address = new[] { "Smith & Sons Ltd", null, "Shelbyville" },
                numOrders = 41, numOrdersSpecified = true,
                revenue = 12500000.5,
                test = 0.10m, testSpecified = true,
                type = customerType.BUSINESS, typeSpecified = true,
            });
            Put(new customer
            {
                customerId = 3,
                name = "Jones",
                revenue = 0,
            });
        }

        private void Put(customer c)
        {
            lock (customers) { customers[c.customerId] = c; }
        }

        public Task<getCustomersByNameResponse> getCustomersByNameAsync(getCustomersByName request)
        {
            string name = request.name;
            customer[] found;
            lock (customers)
            {
                found = customers.Values.Where(c => name != null && name == c.name).ToArray();
            }
            if (found.Length == 0)
            {
                throw new FaultException<NoSuchCustomer>(
                    new NoSuchCustomer { customerName = name },
                    new FaultReason("Did not find any matching customer for name=" + name));
            }
            return Task.FromResult(new getCustomersByNameResponse { @return = found });
        }

        public Task updateCustomerAsync(updateCustomer request)
        {
            if (request.customer != null)
            {
                Put(request.customer);
            }
            return Task.CompletedTask;
        }
    }
}

// The contract, from `dotnet-svcutil 8.0.0` run over ../wsdl/CustomerService.wsdl
// (`dotnet-svcutil CustomerService.wsdl --namespace "*,CustomerService"`), adapted for the service side the
// usual way: the System.ServiceModel attributes became CoreWCF's, the client proxy was dropped, and the
// generated backing fields became auto-properties. The XmlSerializer mapping (names, Form=Unqualified,
// Order, IsNullable, the *Specified flags) is svcutil's, unchanged. Two service-side changes: svcutil's
// ReplyAction="*" is dropped, because metadata export leaves an operation with a wildcard action out of
// ?wsdl; and [DispatchByBodyElement] is added, because both operations keep the WSDL's soapAction="".
using System.Xml.Schema;
using System.Xml.Serialization;
using CoreWCF;

namespace CustomerService
{
    [XmlType(Namespace = "http://customerservice.example.com/")]
    public partial class NoSuchCustomer
    {
        [XmlElement(Form = XmlSchemaForm.Unqualified, IsNullable = true, Order = 0)]
        public string customerName { get; set; }
    }

    [XmlType(Namespace = "http://customerservice.example.com/")]
    public partial class customer
    {
        [XmlElement(Form = XmlSchemaForm.Unqualified, Order = 0)]
        public int customerId { get; set; }

        [XmlElement(Form = XmlSchemaForm.Unqualified, Order = 1)]
        public string name { get; set; }

        [XmlElement("address", Form = XmlSchemaForm.Unqualified, IsNullable = true, Order = 2)]
        public string[] address { get; set; }

        [XmlElement(Form = XmlSchemaForm.Unqualified, Order = 3)]
        public int numOrders { get; set; }

        [XmlIgnore]
        public bool numOrdersSpecified { get; set; }

        [XmlElement(Form = XmlSchemaForm.Unqualified, Order = 4)]
        public double revenue { get; set; }

        [XmlElement(Form = XmlSchemaForm.Unqualified, Order = 5)]
        public decimal test { get; set; }

        [XmlIgnore]
        public bool testSpecified { get; set; }

        [XmlElement(Form = XmlSchemaForm.Unqualified, DataType = "date", Order = 6)]
        public DateTime birthDate { get; set; }

        [XmlIgnore]
        public bool birthDateSpecified { get; set; }

        [XmlElement(Form = XmlSchemaForm.Unqualified, Order = 7)]
        public customerType type { get; set; }

        [XmlIgnore]
        public bool typeSpecified { get; set; }
    }

    [XmlType(Namespace = "http://customerservice.example.com/")]
    public enum customerType
    {
        PRIVATE,
        BUSINESS,
    }

    [ServiceContract(Namespace = "http://customerservice.example.com/", Name = "CustomerService")]
    [DispatchByBodyElement]
    public interface ICustomerService
    {
        [OperationContract(IsOneWay = true, Action = "")]
        [XmlSerializerFormat(SupportFaults = true)]
        Task updateCustomerAsync(updateCustomer request);

        [OperationContract(Action = "")]
        [FaultContract(typeof(NoSuchCustomer), Action = "", Name = "NoSuchCustomer")]
        [XmlSerializerFormat(SupportFaults = true)]
        Task<getCustomersByNameResponse> getCustomersByNameAsync(getCustomersByName request);
    }

    [MessageContract(WrapperName = "updateCustomer", WrapperNamespace = "http://customerservice.example.com/", IsWrapped = true)]
    public partial class updateCustomer
    {
        [MessageBodyMember(Namespace = "http://customerservice.example.com/", Order = 0)]
        [XmlElement(Form = XmlSchemaForm.Unqualified)]
        public customer customer;
    }

    [MessageContract(WrapperName = "getCustomersByName", WrapperNamespace = "http://customerservice.example.com/", IsWrapped = true)]
    public partial class getCustomersByName
    {
        [MessageBodyMember(Namespace = "http://customerservice.example.com/", Order = 0)]
        [XmlElement(Form = XmlSchemaForm.Unqualified)]
        public string name;
    }

    [MessageContract(WrapperName = "getCustomersByNameResponse", WrapperNamespace = "http://customerservice.example.com/", IsWrapped = true)]
    public partial class getCustomersByNameResponse
    {
        [MessageBodyMember(Namespace = "http://customerservice.example.com/", Order = 0)]
        [XmlElement("return", Form = XmlSchemaForm.Unqualified)]
        public customer[] @return;
    }
}

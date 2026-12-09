using System.Xml;
using CoreWCF.Channels;
using CoreWCF.Description;
using CoreWCF.Dispatcher;

namespace CustomerService
{
    // The WSDL gives both operations soapAction="", and WCF's default dispatch is by action, which refuses two
    // operations with one action. This selects the operation by the Body's first element instead, as a
    // document/literal wrapped service is dispatched; the wrapper element names are the WSDL's.
    [AttributeUsage(AttributeTargets.Interface)]
    public sealed class DispatchByBodyElementAttribute : Attribute, IContractBehavior
    {
        public void ApplyDispatchBehavior(ContractDescription contract, ServiceEndpoint endpoint, DispatchRuntime dispatch)
        {
            var byElement = new Dictionary<XmlQualifiedName, string>();
            foreach (var operation in contract.Operations)
            {
                var wrapper = operation.Messages[0].Body.WrapperName;
                byElement[new XmlQualifiedName(wrapper, operation.Messages[0].Body.WrapperNamespace)] = operation.Name;
            }
            dispatch.OperationSelector = new Selector(byElement);
        }

        public void AddBindingParameters(ContractDescription contract, ServiceEndpoint endpoint, BindingParameterCollection parameters) { }

        public void ApplyClientBehavior(ContractDescription contract, ServiceEndpoint endpoint, ClientRuntime client) { }

        public void Validate(ContractDescription contract, ServiceEndpoint endpoint) { }

        private sealed class Selector(Dictionary<XmlQualifiedName, string> byElement) : IDispatchOperationSelector
        {
            public string SelectOperation(ref Message message)
            {
                var buffer = message.CreateBufferedCopy(int.MaxValue);
                message = buffer.CreateMessage();
                using var copy = buffer.CreateMessage();
                if (copy.IsEmpty)
                {
                    return "";
                }
                using var body = copy.GetReaderAtBodyContents();
                return byElement.TryGetValue(new XmlQualifiedName(body.LocalName, body.NamespaceURI), out var name) ? name : "";
            }
        }
    }
}

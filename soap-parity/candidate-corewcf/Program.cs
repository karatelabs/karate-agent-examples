using CoreWCF;
using CoreWCF.Configuration;
using CoreWCF.Description;
using CustomerService;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddServiceModelServices();
builder.Services.AddServiceModelMetadata();
builder.Services.AddSingleton<IServiceBehavior, UseRequestHeadersForMetadataAddressBehavior>();
builder.Services.AddSingleton<CustomerServiceImpl>();

var app = builder.Build();
app.UseServiceModel(serviceBuilder =>
{
    serviceBuilder.AddService<CustomerServiceImpl>();
    serviceBuilder.AddServiceEndpoint<CustomerServiceImpl, ICustomerService>(new BasicHttpBinding(), "/CustomerServicePort");
    var metadata = app.Services.GetRequiredService<ServiceMetadataBehavior>();
    metadata.HttpGetEnabled = true;
});
app.Run();

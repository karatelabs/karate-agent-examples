package io.karatelabs.examples.soapparity;

import jakarta.xml.ws.Endpoint;

/** Publishes the service on embedded Jetty at http://0.0.0.0:$PORT/CustomerServicePort (PORT defaults to 8080). */
public class Server {

    public static void main(String[] args) throws Exception {
        String port = System.getenv().getOrDefault("PORT", "8080");
        String address = "http://0.0.0.0:" + port + "/CustomerServicePort";
        Endpoint.publish(address, new CustomerServiceImpl());
        System.out.println("reference-cxf listening on " + address);
        Thread.currentThread().join();
    }

}

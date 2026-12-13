package dev.airscan.adapter.cirium;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class CiriumSchedulesTest {
  private static final String TOKEN = "T".repeat(48);
  private static final Clock CLOCK =
      Clock.fixed(Instant.parse("2026-12-13T23:10:00Z"), ZoneOffset.UTC);
  private static final LocalDate FROM = LocalDate.parse("2026-12-14");
  private static final String PREFIX =
      "/v1/schedules/departure-airport/VLC/arrival-airport/BIO/departure-date/";

  @Test
  void disabledAndOversizeNeverContactUpstream() throws IOException {
    AtomicInteger hits = new AtomicInteger();
    HttpServer upstream = server();
    try {
      upstream.createContext(
          "/",
          x -> {
            hits.incrementAndGet();
            response(x, 500, "{}");
          });
      upstream.start();
      var disabled = new CiriumSchedules(base(upstream), CLOCK, null);
      assertFalse(disabled.settings().enabled());
      assertEquals("DISABLED", disabled.search("BIO", FROM, FROM).state());
      var enabled = new CiriumSchedules(base(upstream), CLOCK, TOKEN);
      assertEquals("RANGE", enabled.search("BIO", FROM, FROM.plusDays(7)).issue());
      assertEquals("RANGE", enabled.search("BIO", FROM.minusDays(1), FROM).issue());
      assertEquals("RANGE", enabled.search("BIO/extra", FROM, FROM).issue());
      assertEquals(0, hits.get());
    } finally {
      upstream.stop(0);
    }
  }

  @Test
  void authenticatesLocallyAndPreservesEarlierPositiveDaysWhenAccessFails() throws IOException {
    var received = new ArrayList<String>();
    HttpServer upstream = server();
    try {
      upstream.createContext(
          PREFIX,
          x -> {
            received.add(x.getRequestURI().toString());
            if (!TOKEN.equals(x.getRequestHeaders().getFirst("Authorization"))
                || !"application/json".equals(x.getRequestHeaders().getFirst("Accept"))) {
              response(x, 401, "{}");
              return;
            }
            if (x.getRequestURI().getPath().endsWith("2026-12-15")) {
              response(x, 403, "{\"untrusted\":\"not returned to clients\"}");
              return;
            }
            response(
                x,
                200,
                """
            {"scheduledFlights":[
              {"departureAirport":{"iata":"VLC"},"arrivalAirport":{"iata":"BIO"},
               "carrier":{"iata":"V7","name":"Example Air"},"flightNumber":"045B",
               "departureTime":"2026-12-14T08:35:00.000+01:00","stops":0},
              {"departureAirportFsCode":"VLC","arrivalAirportFsCode":"BIO",
               "carrierFsCode":"XY","flightNumber":"123","departureTime":"2026-12-14T15:00:00","stops":1}
            ]}
            """);
          });
      upstream.start();
      var result =
          new CiriumSchedules(base(upstream), CLOCK, TOKEN).search("BIO", FROM, FROM.plusDays(3));
      assertEquals("PARTIAL", result.state());
      assertEquals("ACCESS", result.issue());
      assertEquals(2, received.size());
      assertEquals(
          PREFIX + FROM + "?codeType=IATA&extendedOptions=useInlinedReferences",
          received.getFirst());
      assertEquals(
          List.of(new CiriumSchedules.Listing("2026-12-14", "08:35", "V7045B", "Example Air")),
          result.days().getFirst().flights());
    } finally {
      upstream.stop(0);
    }
  }

  @Test
  void rateLimitAndProviderFailureDoNotBecomeNoFlights() throws IOException {
    AtomicInteger hits = new AtomicInteger();
    HttpServer upstream = server();
    try {
      upstream.createContext(
          "/",
          x -> {
            hits.incrementAndGet();
            response(x, 200, "{\"scheduledFlights\":[]}");
          });
      upstream.start();
      var client = new CiriumSchedules(base(upstream), CLOCK, TOKEN);
      assertEquals("COMPLETE", client.search("BIO", FROM, FROM.plusDays(6)).state());
      assertEquals("COMPLETE", client.search("BIO", FROM.plusDays(7), FROM.plusDays(13)).state());
      assertEquals("BUDGET", client.search("BIO", FROM, FROM).issue());
      assertEquals(14, hits.get());
    } finally {
      upstream.stop(0);
    }
  }

  @Test
  void malformedAndThrottledResponsesAreNotPresentedAsEmpty() throws IOException {
    HttpServer upstream = server();
    try {
      upstream.createContext(
          "/",
          x -> {
            if (x.getRequestURI().getPath().endsWith("2026-12-15")) response(x, 429, "{}");
            else response(x, 200, "{\"bad\":[]}");
          });
      upstream.start();
      var client = new CiriumSchedules(base(upstream), CLOCK, TOKEN);
      assertEquals("UNEXPECTED_RESPONSE", client.search("BIO", FROM, FROM).issue());
      assertEquals("THROTTLED", client.search("BIO", FROM.plusDays(1), FROM.plusDays(1)).issue());
    } finally {
      upstream.stop(0);
    }
  }

  private static HttpServer server() throws IOException {
    return HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
  }

  private static URI base(HttpServer server) {
    return URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/v1/");
  }

  private static void response(com.sun.net.httpserver.HttpExchange x, int status, String value)
      throws IOException {
    byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
    x.getResponseHeaders().set("Content-Type", "application/json");
    x.sendResponseHeaders(status, bytes.length);
    try (var body = x.getResponseBody()) {
      body.write(bytes);
    }
  }
}

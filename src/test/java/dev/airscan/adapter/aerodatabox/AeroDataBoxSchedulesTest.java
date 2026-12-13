package dev.airscan.adapter.aerodatabox;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class AeroDataBoxSchedulesTest {
  private static final String KEY = "D".repeat(48);
  private static final Clock CLOCK =
      Clock.fixed(Instant.parse("2026-12-13T23:10:00Z"), ZoneOffset.UTC);
  private static final LocalDate FROM = LocalDate.parse("2026-12-14");
  @TempDir Path temp;

  @Test
  void reusesAirportWindowsForDifferentCitiesAndFiltersCanceledOrAdjacentRows() throws IOException {
    var seen = java.util.Collections.synchronizedList(new ArrayList<String>());
    var stub = create();
    try {
      stub.createContext(
          "/",
          x -> {
            seen.add(x.getRequestURI().toString());
            if (!KEY.equals(x.getRequestHeaders().getFirst("X-RapidAPI-Key"))) {
              reply(x, 401, "{}");
              return;
            }
            String p = x.getRequestURI().getPath();
            String body =
                p.contains("T00:00/")
                    ? """
            {"departures":[
              {"departure":{"scheduledTime":{"local":"2026-12-14 08:35+01:00"}},
               "arrival":{"airport":{"iata":"BIO"}},"number":"V7 3537","airline":{"name":"Example Air"}},
              {"departure":{"scheduledTime":{"local":"2026-12-14 12:00+01:00"}},
               "arrival":{"airport":{"iata":"BIO"}},"number":"V7 009","airline":{"name":"Boundary"}},
              {"departure":{"scheduledTime":{"local":"2026-12-14 11:00+01:00"}},
               "arrival":{"airport":{"iata":"BIO"}},"number":"V7 125","airline":{"name":"Canceled Air"},"status":"Canceled"}
            ]}
            """
                    : """
            {"departures":[
              {"departure":{"airport":{"iata":"VLC"},"scheduledTime":{"local":"2026-12-14T16:30:00+01:00"}},
               "arrival":{"airport":{"iata":"AMS"}},"number":"EX204","airline":{"name":"Other Air"}}
            ]}
            """;
            reply(x, 200, body);
          });
      stub.start();
      var service = service(stub, new FreeQuota(temp.resolve("quota"), 180), true);
      var bio = service.search("BIO", FROM, FROM);
      var ams = service.search("AMS", FROM, FROM);
      assertEquals("COMPLETE", bio.state());
      assertEquals(
          List.of(new AeroDataBoxSchedules.Listing("2026-12-14", "08:35", "V73537", "Example Air")),
          bio.days().getFirst().flights());
      assertEquals("EX204", ams.days().getFirst().flights().getFirst().flightNumber());
      assertEquals(2, seen.size());
      assertTrue(
          seen.getFirst()
              .startsWith("/flights/airports/iata/VLC/2026-12-14T00:00/2026-12-14T12:00?"));
      assertTrue(
          seen.getLast()
              .startsWith("/flights/airports/iata/VLC/2026-12-14T12:00/2026-12-15T00:00?"));
      assertTrue(seen.getLast().contains("direction=Departure"));
    } finally {
      stub.stop(0);
    }
  }

  @Test
  void keepsFirstHalfAndFailsClosedOnQuotaOrMalformedData() throws IOException {
    var stub = create();
    AtomicInteger hits = new AtomicInteger();
    try {
      stub.createContext(
          "/",
          x -> {
            hits.incrementAndGet();
            reply(
                x,
                200,
                x.getRequestURI().getPath().contains("T00:00/")
                    ? "{\"departures\":[]}"
                    : "{\"bad\":[]}");
          });
      stub.start();
      Path ledger = temp.resolve("quota");
      var disabled = service(stub, new FreeQuota(ledger, 2), false);
      assertFalse(disabled.settings().enabled());
      assertEquals("DISABLED", disabled.search("BIO", FROM, FROM).state());
      assertEquals(0, hits.get());
      var result = service(stub, new FreeQuota(ledger, 2), true).search("BIO", FROM, FROM);
      assertEquals("PARTIAL", result.state());
      assertEquals("PARTIAL", result.days().getFirst().state());
      assertEquals("UNEXPECTED_RESPONSE", result.issue());
      assertEquals(2, hits.get());
      var restarted = service(stub, new FreeQuota(ledger, 2), true);
      assertEquals("BUDGET", restarted.search("BIO", FROM, FROM).issue());
      assertEquals(2, hits.get());
    } finally {
      stub.stop(0);
    }
  }

  @Test
  void ledgerPermanentlyFailsClosedOnCorruptionAndAllowsOlderReservationsToExpire()
      throws IOException {
    Path ledger = temp.resolve("quota");
    Instant now = CLOCK.instant();
    var quota = new FreeQuota(ledger, 1);
    assertTrue(quota.reserve(now));
    assertFalse(quota.reserve(now.plusSeconds(86400L * 31)));
    assertTrue(quota.reserve(now.plusSeconds(86400L * 33)));
    Files.writeString(ledger, "corrupt");
    assertThrows(IOException.class, () -> quota.reserve(now));
  }

  private static AeroDataBoxSchedules service(HttpServer stub, FreeQuota quota, boolean enabled) {
    return new AeroDataBoxSchedules(
        URI.create("http://127.0.0.1:" + stub.getAddress().getPort() + "/"),
        CLOCK,
        KEY,
        quota,
        enabled);
  }

  private static HttpServer create() throws IOException {
    return HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
  }

  private static void reply(com.sun.net.httpserver.HttpExchange x, int status, String value)
      throws IOException {
    byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
    x.getResponseHeaders().set("Content-Type", "application/json");
    x.sendResponseHeaders(status, bytes.length);
    try (var body = x.getResponseBody()) {
      body.write(bytes);
    }
  }
}

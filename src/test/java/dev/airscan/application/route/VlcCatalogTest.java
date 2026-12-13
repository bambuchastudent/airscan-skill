package dev.airscan.application.route;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.airscan.application.query.RouteSearchQuery;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class VlcCatalogTest {
  private static final String HASH = "a".repeat(64);

  private static String topology(String capturedAt, String routes, int count) {
    return """
        {"kind":"vlc-topology-v1","capturedAt":"%s","sourceUrl":"%s",
        "sourceSha256":"%s","candidateCount":%d,"routes":%s,"dates":[]}
        """
        .formatted(capturedAt, VlcBatch.AENA, HASH, count, routes);
  }

  @Test
  void rejectsMalformedOrDuplicateCandidateIdentities() {
    String route =
        """
        {"destination":"POZ","listedCarriers":["RYANAIR (RYR)"]}
        """;
    assertThrows(
        IllegalArgumentException.class,
        () -> VlcBatch.parse(topology("2026-12-13T00:00:00Z", "[" + route + "]", 2)));
    assertThrows(
        IllegalArgumentException.class,
        () -> VlcBatch.parse(topology("2026-12-13T00:00:00Z", "[" + route + "," + route + "]", 2)));
    assertThrows(
        IllegalArgumentException.class,
        () ->
            VlcBatch.parse(
                topology("2026-12-13T00:00:00Z", "[" + route.replace("POZ", "VLC") + "]", 1)));
  }

  @Test
  void usesNewestTopologyAndDeduplicatesInclusivePositiveObservations() {
    var old =
        VlcBatch.parse(
            topology(
                "2026-12-10T00:00:00Z",
                """
        [{"destination":"AMS","listedCarriers":["KLM"]}]
        """,
                1));
    var current =
        VlcBatch.parse(
            topology(
                "2026-12-13T00:00:00Z",
                """
        [{"destination":"POZ","listedCarriers":["RYANAIR (RYR)"]},
          {"destination":"MUC","listedCarriers":["LUFTHANSA"]}]
        """,
                2));
    var dates =
        VlcBatch.parse(
            """
        {"kind":"vlc-dates-v1","capturedAt":"2026-12-13T10:00:00Z","sourceUrl":"%s",
        "sourceSha256":"%s","candidateCount":1,"routes":[],
        "dates":[{"destination":"POZ","carrier":"RYR","date":"2026-12-17"}]}
        """
                .formatted(VlcBatch.RYANAIR, HASH));
    var input = List.of(current, dates, old, dates);
    var now = Instant.parse("2026-12-13T11:00:00Z");
    var result =
        VlcCatalog.query(input, RouteSearchQuery.parse("VLC", "2026-12-17", "2026-12-17"), now)
            .orElseThrow();
    assertEquals("PARTIAL", result.dateCoverage());
    assertEquals(
        List.of("MUC", "POZ"),
        result.destinations().stream().map(VlcCatalog.Destination::destination).toList());
    assertEquals("UNKNOWN", result.destinations().getFirst().availability());
    assertEquals("CONFIRMED", result.destinations().getLast().availability());
    assertEquals(1, result.destinations().getLast().confirmedDays().size());
    assertEquals("2026-12-17", result.destinations().getLast().confirmedDays().getFirst().date());

    var outside =
        VlcCatalog.query(input, RouteSearchQuery.parse("VLC", "2026-12-18", "2026-12-18"), now)
            .orElseThrow();
    assertEquals("UNCOVERED", outside.dateCoverage());
    assertTrue(
        outside.destinations().stream().allMatch(row -> "UNKNOWN".equals(row.availability())));
  }

  private static String infovuelos(String dates, int count) {
    return """
        {"kind":"vlc-infovuelos-v1","capturedAt":"2026-12-13T23:30:00Z",
        "sourceUrl":"https://www.aena.es/es/infovuelos.html","sourceSha256":"%s",
        "candidateCount":%d,"routes":[],"dates":%s}
        """
        .formatted(HASH, count, dates);
  }

  @Test
  void importsListedAirlinesAndKeepsMissingDatesUnknown() {
    var catalog =
        VlcBatch.parse(
            topology(
                "2026-12-13T10:00:00Z",
                """
        [{"destination":"AMS","listedCarriers":["KLM"]},
         {"destination":"ORY","listedCarriers":["VUELING"]}]
        """,
                2));
    var schedule =
        VlcBatch.parse(
            infovuelos(
                """
        [{"destination":"AMS","carrier":"Example Air","date":"2026-12-14"},
         {"destination":"AMS","carrier":"Partner Air","date":"2026-12-14"}]
        """,
                2));
    var result =
        VlcCatalog.query(
                List.of(catalog, schedule),
                RouteSearchQuery.parse("VLC", "2026-12-14", "2026-12-14"),
                Instant.parse("2026-12-15T00:00:00Z"))
            .orElseThrow();
    assertEquals("PARTIAL", result.dateCoverage());
    assertEquals(
        List.of("Example Air", "Partner Air"),
        result.destinations().getFirst().confirmedDays().stream()
            .map(VlcCatalog.FlightDay::carrier)
            .toList());
    assertEquals(List.of("KLM"), result.destinations().getFirst().listedCarriers());
    assertTrue(result.destinations().getFirst().confirmedDays().getFirst().source().stale());
    assertEquals("UNKNOWN", result.destinations().getLast().availability());
  }

  @Test
  void rejectsDatesOutsideValenciaHorizonAndDuplicateCarrierNames() {
    var row =
        """
        {"destination":"AMS","carrier":"Example Air","date":"2026-12-14"}
        """;
    assertThrows(
        IllegalArgumentException.class,
        () -> VlcBatch.parse(infovuelos("[" + row.replace("12-14", "12-13") + "]", 1)));
    assertThrows(
        IllegalArgumentException.class,
        () -> VlcBatch.parse(infovuelos("[" + row.replace("12-14", "12-29") + "]", 1)));
    assertThrows(
        IllegalArgumentException.class,
        () ->
            VlcBatch.parse(
                infovuelos("[" + row + "," + row.replace("Example", "EXAMPLE") + "]", 2)));
  }

  @Test
  void preservesTimesAndDistinctFlightNumbersInSelectedDestination() {
    var top =
        VlcBatch.parse(
            topology(
                "2026-12-13T10:00:00Z",
                """
        [{"destination":"AMS","listedCarriers":["KLM"]},
         {"destination":"ORY","listedCarriers":["VUELING"]}]
        """,
                2));
    var schedule =
        VlcBatch.parse(
            infovuelos(
                """
        [{"destination":"AMS","carrier":"Example Air","date":"2026-12-14",
          "flightNumber":"ABC424","departureTime":"17:10"},
         {"destination":"AMS","carrier":"Example Air","date":"2026-12-14",
          "flightNumber":"ABC425","departureTime":"18:00"},
         {"destination":"AMS","carrier":"Example Air","date":"2026-12-14"}]
        """,
                3));
    var all =
        VlcCatalog.query(
                List.of(top, VlcBatch.parse(schedule.canonical())),
                RouteSearchQuery.parse("VLC", "2026-12-14", "2026-12-15"),
                Instant.parse("2026-12-14T05:00:00Z"))
            .orElseThrow();
    var ams = VlcCatalog.forDestination(all, "AMS").orElseThrow();
    assertEquals(1, ams.destinations().size());
    assertEquals(
        List.of("ABC424", "ABC425"),
        ams.destinations().getFirst().confirmedDays().stream()
            .map(VlcCatalog.FlightDay::flightNumber)
            .toList());
    assertEquals("17:10", ams.destinations().getFirst().confirmedDays().getFirst().departureTime());
    assertEquals("UNCOVERED", VlcCatalog.forDestination(all, "ORY").orElseThrow().dateCoverage());
    assertTrue(VlcCatalog.forDestination(all, "AAA").isEmpty());
  }

  @Test
  void includesNewlyObservedAirportOnlyInItsDateSearch() {
    var top =
        VlcBatch.parse(
            topology(
                "2026-12-13T10:00:00Z",
                """
        [{"destination":"AMS","listedCarriers":["KLM"]}]
        """,
                1));
    var schedule =
        VlcBatch.parse(
            infovuelos(
                """
        [{"destination":"GRX","carrier":"Vueling","date":"2026-12-14",
          "flightNumber":"VLG3580","departureTime":"09:25"}]
        """,
                1));
    var input = List.of(top, schedule);
    var now = Instant.parse("2026-12-14T05:00:00Z");
    var day =
        VlcCatalog.query(input, RouteSearchQuery.parse("VLC", "2026-12-14", "2026-12-14"), now)
            .orElseThrow();
    var grx = VlcCatalog.forDestination(day, "GRX").orElseThrow().destinations().getFirst();
    assertEquals("CONFIRMED", grx.availability());
    assertTrue(grx.listedCarriers().isEmpty());
    assertEquals("VLG3580", grx.confirmedDays().getFirst().flightNumber());
    assertTrue(
        VlcCatalog.forDestination(VlcCatalog.query(input, null, now).orElseThrow(), "GRX")
            .isEmpty());
    var other =
        VlcCatalog.query(input, RouteSearchQuery.parse("VLC", "2026-12-15", "2026-12-15"), now)
            .orElseThrow();
    assertTrue(VlcCatalog.forDestination(other, "GRX").isEmpty());
  }
}

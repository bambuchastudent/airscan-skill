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
}

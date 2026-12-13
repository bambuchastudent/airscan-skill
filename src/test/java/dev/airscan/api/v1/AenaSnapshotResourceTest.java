package dev.airscan.api.v1;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import jakarta.ws.rs.WebApplicationException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class AenaSnapshotResourceTest {
  private static final Instant NOW = Instant.parse("2026-12-13T14:00:00Z");
  private static final String VALID =
      """
      {"sourceUrl":"https://www.aena.es/es/infovuelos.html",
       "origin":"VLC","direction":"DEPARTURES","capturedAt":"2026-12-13T13:00:00Z",
       "from":"2026-12-14","to":"2026-12-20","reportedRows":40,"renderedRows":20,
       "dates":[{"destination":"BIO","date":"2026-12-14","carrier":"Example Air",
                 "flightNumber":"XA123","departureTime":"08:35"}]}
      """;

  @Test
  void validatesAndKeepsSourceEvidenceAndObservedFraction() {
    var input = AenaSnapshotResource.validate(VALID, NOW);
    assertEquals("BIO", input.batch().dates().getFirst().destination());
    assertEquals("XA123", input.batch().dates().getFirst().flightNumber());
    assertEquals(20, input.rendered());
    assertEquals(40, input.reported());
    assertTrue(input.batch().sourceSha256().matches("[0-9a-f]{64}"));
    assertEquals(
        input.batch().sourceSha256(),
        AenaSnapshotResource.validate(VALID, NOW).batch().sourceSha256());
  }

  @Test
  void refusesWrongSourceAndWindowBeforeWriting() {
    for (String invalid :
        java.util.List.of(
            VALID.replace("DEPARTURES", "ARRIVALS"),
            VALID.replace("aena.es", "example.test"),
            VALID.replace("2026-12-20", "2027-01-20"),
            VALID.replace("\"reportedRows\":40", "\"reportedRows\":10"),
            VALID.replace("\"date\":\"2026-12-14\"", "\"date\":\"2026-12-22\""),
            VALID.replace("13:00:00Z", "15:00:00Z"),
            VALID + "{}")) {
      assertThrows(
          IllegalArgumentException.class, () -> AenaSnapshotResource.validate(invalid, NOW));
    }
  }

  @Test
  void requiresExplicitBrowserOrigin() {
    assertDoesNotThrow(
        () -> AenaSnapshotResource.requireBrowser("127.0.0.1:8080", "http://127.0.0.1:8080"));
    assertEquals(
        403,
        assertThrows(
                WebApplicationException.class,
                () -> AenaSnapshotResource.requireBrowser("127.0.0.1:8080", null))
            .getResponse()
            .getStatus());
    assertEquals(
        403,
        assertThrows(
                WebApplicationException.class,
                () -> AenaSnapshotResource.requireBrowser("127.0.0.1:8080", "https://example.test"))
            .getResponse()
            .getStatus());
  }
}

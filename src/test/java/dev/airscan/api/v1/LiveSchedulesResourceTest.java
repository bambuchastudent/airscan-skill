package dev.airscan.api.v1;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import jakarta.ws.rs.WebApplicationException;
import org.junit.jupiter.api.Test;

class LiveSchedulesResourceTest {
  @Test
  void acceptsLocalScannerAndRejectsCrossOriginOrNonLocalHost() {
    assertDoesNotThrow(
        () -> LiveSchedulesResource.checkLocal("127.0.0.1:8080", "http://127.0.0.1:8080"));
    assertDoesNotThrow(() -> LiveSchedulesResource.checkLocal("localhost:8080", null));
    assertEquals(
        403,
        assertThrows(
                WebApplicationException.class,
                () -> LiveSchedulesResource.checkLocal("127.0.0.1:8080", "https://example.test"))
            .getResponse()
            .getStatus());
    assertEquals(
        403,
        assertThrows(
                WebApplicationException.class,
                () -> LiveSchedulesResource.checkLocal("example.test", "http://example.test"))
            .getResponse()
            .getStatus());
    assertEquals(
        403,
        assertThrows(
                WebApplicationException.class,
                () -> LiveSchedulesResource.checkLocal("localhost:99999", null))
            .getResponse()
            .getStatus());
  }
}

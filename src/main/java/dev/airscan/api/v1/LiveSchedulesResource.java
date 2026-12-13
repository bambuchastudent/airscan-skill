package dev.airscan.api.v1;

import dev.airscan.adapter.aerodatabox.AeroDataBoxSchedules;
import io.smallrye.common.annotation.Blocking;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

/** Local scanner entry point. The read-only catalog never invokes a provider. */
@Path("/api/v1/routes/live")
@Produces(MediaType.APPLICATION_JSON)
public class LiveSchedulesResource {

  public record Query(String destination, String from, String to) {}

  @GET
  public AeroDataBoxSchedules.Settings settings(@HeaderParam("Host") String host) {
    checkLocal(host, null);
    return new AeroDataBoxSchedules.Settings(false, 7);
  }

  @POST
  @Blocking
  @Consumes(MediaType.APPLICATION_JSON)
  public AeroDataBoxSchedules.Result search(
      Query input, @HeaderParam("Host") String host, @HeaderParam("Origin") String origin) {
    checkLocal(host, origin);
    if (input == null
        || input.from() == null
        || input.to() == null
        || !input.from().matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")
        || !input.to().matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) {
      throw new WebApplicationException("Expected schedule date range", 400);
    }
    try {
      LocalDate.parse(input.from());
      LocalDate.parse(input.to());
      return new AeroDataBoxSchedules.Result("DISABLED", "AENA_SNAPSHOT_ONLY", java.util.List.of());
    } catch (DateTimeParseException malformed) {
      throw new WebApplicationException("Expected schedule date range", 400);
    }
  }

  static void checkLocal(String host, String origin) {
    if (host == null
        || !host.matches("(?:127[.]0[.]0[.]1|localhost)(?::[0-9]{1,5})?")
        || origin != null && !origin.equals("http://" + host)) {
      throw new WebApplicationException("Local schedule requests only", 403);
    }
    int colon = host.lastIndexOf(':');
    if (colon >= 0) {
      int port = Integer.parseInt(host.substring(colon + 1));
      if (port == 0 || port > 65535) {
        throw new WebApplicationException("Invalid local port", 403);
      }
    }
  }
}

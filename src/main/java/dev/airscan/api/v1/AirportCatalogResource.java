package dev.airscan.api.v1;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.airscan.application.route.VlcCatalog;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import java.io.IOException;
import java.nio.file.Files;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

/** Independently sourced local airport topologies, never inferred from reverse routes. */
@Path("/api/v1/airport-catalog")
@Produces(MediaType.APPLICATION_JSON)
public final class AirportCatalogResource {
  private static final ObjectMapper JSON = new ObjectMapper();
  private static final Map<String, String> SOURCES =
      Map.of(
          "BIO",
          "https://www.aena.es/en/bilbao/airlines-and-destinations/airport-destinations.html");

  public record Item(String destination) {}

  public record Catalog(
      String origin, String status, String sourceUrl, String capturedAt, List<Item> destinations) {}

  @Inject PocRuntime runtime;

  @GET
  public Catalog get(@QueryParam("origin") String origin) {
    if (origin == null || !origin.matches("[A-Z]{3}"))
      throw new BadRequestException("Expected IATA code");
    var empty = new Catalog(origin, "NOT_LOADED", null, null, List.of());
    if ("VLC".equals(origin)) {
      return VlcCatalog.query(runtime.service().vlcBatches(), null, Instant.now())
          .map(
              c ->
                  new Catalog(
                      origin,
                      "LOADED",
                      c.topologySource().url(),
                      c.topologySource().capturedAt(),
                      c.destinations().stream().map(d -> new Item(d.destination())).toList()))
          .orElse(empty);
    }
    var expected = SOURCES.get(origin);
    var dir = System.getenv("AIRSCAN_AIRPORT_CATALOG_DIR");
    if (expected == null || dir == null || dir.isBlank()) return empty;
    var file = java.nio.file.Path.of(dir, origin + ".json");
    try {
      if (!Files.isRegularFile(file) || Files.size(file) > 48_000) return empty;
      var d = JSON.readTree(Files.readString(file));
      if (!origin.equals(d.path("origin").asText())
          || !expected.equals(d.path("sourceUrl").asText())
          || !d.path("destinations").isArray()) return empty;
      var seen = new TreeSet<String>();
      for (var row : d.path("destinations")) {
        var c = row.path("destination").asText();
        if (!c.matches("[A-Z]{3}") || c.equals(origin) || !seen.add(c)) return empty;
      }
      if (seen.isEmpty() || seen.size() != d.path("advertised").path("destinations").asInt(-1))
        return empty;
      var stamp = Instant.parse(d.path("capturedAt").asText()).toString();
      return new Catalog(origin, "LOADED", expected, stamp, seen.stream().map(Item::new).toList());
    } catch (IOException | java.time.format.DateTimeParseException e) {
      return empty;
    }
  }
}

package dev.airscan.api.v1;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import java.io.IOException;
import java.nio.file.Files;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/** Local cache of route/day indications. Never fetches remote prices in the search request. */
@Path("/api/v1/fares/indicative")
@Produces(MediaType.APPLICATION_JSON)
public final class IndicativeFaresResource {
  private static final ObjectMapper JSON = new ObjectMapper();

  public record Result(List<JsonNode> quotes) {}

  @GET
  public Result get(
      @QueryParam("origin") String origin,
      @QueryParam("destination") String destination,
      @QueryParam("from") String fromText,
      @QueryParam("to") String toText) {
    if (!"VLC".equals(origin)
        || destination == null
        || !destination.matches("[A-Z]{3}")
        || fromText == null
        || toText == null) throw new BadRequestException("Invalid route");
    final LocalDate from;
    final LocalDate to;
    try {
      from = LocalDate.parse(fromText);
      to = LocalDate.parse(toText);
      if (to.isBefore(from) || to.isAfter(from.plusDays(13))) {
        throw new BadRequestException("Select at most 14 calendar dates");
      }
    } catch (DateTimeParseException e) {
      throw new BadRequestException("Invalid day");
    }
    var quotes = new ArrayList<JsonNode>();
    var configured = System.getenv("AIRSCAN_FARES_CACHE");
    if (configured == null || configured.isBlank()) return new Result(List.of());
    var file = java.nio.file.Path.of(configured);
    try {
      if (!Files.isRegularFile(file) || Files.size(file) > 160_000) return new Result(List.of());
      var data = JSON.readTree(Files.readString(file));
      if (!data.isArray()) return new Result(List.of());
      for (var quote : data) {
        if (!"ROUTE_DAY_FROM".equals(quote.path("kind").asText())
            || !"VLC".equals(quote.path("origin").asText())
            || !destination.equals(quote.path("destination").asText())
            || !"EUR".equals(quote.path("currency").asText())) continue;
        var day = quote.path("date").asText();
        if (day.compareTo(fromText) >= 0 && day.compareTo(toText) <= 0) quotes.add(quote);
      }
    } catch (IOException e) {
      return new Result(List.of());
    }
    return new Result(List.copyOf(quotes));
  }
}

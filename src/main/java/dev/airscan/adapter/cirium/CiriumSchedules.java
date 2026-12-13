package dev.airscan.adapter.cirium;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.enterprise.context.ApplicationScoped;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Semaphore;

/** Opt-in, local-only client for the published Cirium Sky departure schedule contract. */
@ApplicationScoped
public class CiriumSchedules {
  private static final URI SKY = URI.create("https://api.sky.cirium.com/v1/");
  private static final ZoneId VLC_ZONE = ZoneId.of("Europe/Madrid");
  private static final int MAX_DAYS = 7;
  private static final int MAX_PER_MINUTE = 14;
  private static final ObjectMapper JSON = new ObjectMapper();
  private final URI base;
  private final Clock clock;
  private final String token;
  private final HttpClient http;
  private final Semaphore inFlight = new Semaphore(1);
  private final ArrayDeque<Instant> attempts = new ArrayDeque<>();

  public CiriumSchedules() {
    this(
        SKY,
        Clock.systemUTC(),
        "true".equals(System.getenv("AIRSCAN_CIRIUM_ENABLED"))
            ? System.getenv("AIRSCAN_CIRIUM_TOKEN")
            : null);
  }

  CiriumSchedules(URI base, Clock clock, String token) {
    this.base = base;
    this.clock = clock;
    this.token = token != null && token.matches("[A-Za-z0-9._-]{48}") ? token : null;
    this.http =
        HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
  }

  public record Settings(boolean enabled, int maxDays) {}

  public record Listing(String date, String departureTime, String flightNumber, String carrier) {}

  public record Day(String date, String state, List<Listing> flights) {}

  public record Result(String state, String issue, List<Day> days) {}

  public Settings settings() {
    return new Settings(token != null, MAX_DAYS);
  }

  public Result search(String destination, LocalDate from, LocalDate to) {
    LocalDate today = LocalDate.now(clock.withZone(VLC_ZONE));
    if (destination == null
        || !destination.matches("[A-Z]{3}")
        || "VLC".equals(destination)
        || from == null
        || to == null
        || to.isBefore(from)
        || ChronoUnit.DAYS.between(from, to) >= MAX_DAYS
        || from.isBefore(today)
        || to.isAfter(today.plusDays(365))) {
      return new Result("NOT_REQUESTED", "RANGE", List.of());
    }
    if (token == null) {
      return new Result("DISABLED", "NOT_CONFIGURED", List.of());
    }
    if (!inFlight.tryAcquire()) {
      return new Result("NOT_REQUESTED", "BUSY", List.of());
    }
    try {
      var dates = new ArrayList<Day>();
      String issue = null;
      for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
        if (!reserve()) {
          issue = "BUDGET";
          break;
        }
        try {
          dates.add(fetch(destination, day));
        } catch (ProviderFailure failure) {
          issue = failure.category;
          break;
        } catch (IOException failure) {
          issue = "UNAVAILABLE";
          break;
        } catch (InterruptedException stopped) {
          Thread.currentThread().interrupt();
          issue = "UNAVAILABLE";
          break;
        }
      }
      if (issue == null && dates.stream().anyMatch(d -> "PARTIAL".equals(d.state()))) {
        issue = "UNEXPECTED_RESPONSE";
      }
      return new Result(
          issue == null ? "COMPLETE" : dates.isEmpty() ? "FAILED" : "PARTIAL",
          issue,
          List.copyOf(dates));
    } finally {
      inFlight.release();
    }
  }

  private boolean reserve() {
    Instant now = clock.instant();
    while (!attempts.isEmpty() && !attempts.peekFirst().isAfter(now.minusSeconds(60))) {
      attempts.removeFirst();
    }
    if (attempts.size() >= MAX_PER_MINUTE) {
      return false;
    }
    attempts.addLast(now);
    return true;
  }

  private Day fetch(String destination, LocalDate day) throws IOException, InterruptedException {
    URI uri =
        base.resolve(
            "schedules/departure-airport/VLC/arrival-airport/"
                + destination
                + "/departure-date/"
                + day
                + "?codeType=IATA&extendedOptions=useInlinedReferences");
    HttpRequest request =
        HttpRequest.newBuilder(uri)
            .timeout(Duration.ofSeconds(5))
            .header("Accept", "application/json")
            .header("Authorization", token)
            .GET()
            .build();
    var response =
        http.send(
            request,
            HttpResponse.BodyHandlers.limiting(
                HttpResponse.BodyHandlers.ofByteArray(), 1024 * 1024));
    int status = response.statusCode();
    if (status != 200) {
      throw new ProviderFailure(
          switch (status) {
            case 401, 403 -> "ACCESS";
            case 429 -> "THROTTLED";
            default -> "UNAVAILABLE";
          });
    }
    try {
      return normalize(JSON.readTree(response.body()), destination, day);
    } catch (com.fasterxml.jackson.core.JsonProcessingException malformed) {
      throw new ProviderFailure("UNEXPECTED_RESPONSE");
    }
  }

  static Day normalize(JsonNode document, String destination, LocalDate day) {
    JsonNode rows = document == null ? null : document.get("scheduledFlights");
    if (rows == null || !rows.isArray()) {
      throw new ProviderFailure("UNEXPECTED_RESPONSE");
    }
    var unique = new LinkedHashMap<String, Listing>();
    boolean invalid = false;
    for (JsonNode row : rows) {
      if (row.hasNonNull("stops")) {
        if (!row.get("stops").isIntegralNumber() || row.get("stops").asInt() < 0) {
          invalid = true;
          continue;
        }
        if (row.get("stops").asInt() != 0) {
          continue;
        }
      }
      String from = airport(row, "departureAirport");
      String to = airport(row, "arrivalAirport");
      if (!"VLC".equals(from) || !destination.equals(to)) {
        invalid = true;
        continue;
      }
      String fs = row.path("carrierFsCode").asText("");
      JsonNode airline = row.path("carrier");
      String prefix = airline.path("iata").asText(fs);
      String number = row.path("flightNumber").asText("");
      String label = airline.path("name").asText("").strip();
      if (label.isBlank()) {
        for (JsonNode ref : document.path("appendix").path("airlines")) {
          if (fs.equals(ref.path("fs").asText())) {
            label = ref.path("name").asText("").strip();
            prefix = ref.path("iata").asText(prefix);
            break;
          }
        }
      }
      if (!prefix.matches("[A-Z0-9]{2,3}")) {
        prefix = fs;
      }
      if (label.isBlank()) {
        label = prefix;
      }
      if (!prefix.matches("[A-Z0-9]{2,3}")
          || !number.matches("[0-9]{1,5}[A-Z]?")
          || label.length() > 120
          || label.chars().anyMatch(Character::isISOControl)) {
        invalid = true;
        continue;
      }
      String departure = row.path("departureTime").asText("");
      try {
        // Vendor contract: this timestamp is local to the departure airport.
        LocalDateTime local =
            LocalDateTime.parse(departure, java.time.format.DateTimeFormatter.ISO_DATE_TIME);
        if (!local.toLocalDate().equals(day)) {
          invalid = true;
          continue;
        }
        String time = String.format(Locale.ROOT, "%02d:%02d", local.getHour(), local.getMinute());
        var listing = new Listing(day.toString(), time, prefix + number, label);
        unique.putIfAbsent(listing.flightNumber() + ":" + time, listing);
      } catch (java.time.format.DateTimeParseException ignored) {
        invalid = true;
      }
    }
    if (invalid && unique.isEmpty()) {
      throw new ProviderFailure("UNEXPECTED_RESPONSE");
    }
    return new Day(day.toString(), invalid ? "PARTIAL" : "CHECKED", List.copyOf(unique.values()));
  }

  private static String airport(JsonNode row, String name) {
    return row.path(name).path("iata").asText(row.path(name + "FsCode").asText(""));
  }

  private static final class ProviderFailure extends RuntimeException {
    private final String category;

    private ProviderFailure(String category) {
      this.category = category;
    }
  }
}

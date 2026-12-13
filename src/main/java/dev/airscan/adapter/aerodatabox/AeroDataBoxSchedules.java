package dev.airscan.adapter.aerodatabox;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.enterprise.context.ApplicationScoped;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.concurrent.Semaphore;

/** Local, opt-in adapter for the $0 RapidAPI Basic FIDS plan. */
@ApplicationScoped
public class AeroDataBoxSchedules {
  private static final String HOST = "aerodatabox.p.rapidapi.com";
  private static final URI GATEWAY = URI.create("https://" + HOST + "/");
  private static final ZoneId VLC_ZONE = ZoneId.of("Europe/Madrid");
  private static final DateTimeFormatter WALL = DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm");
  private static final ObjectMapper JSON = new ObjectMapper();
  private static final int MAX_DAYS = 7;

  private final URI base;
  private final Clock clock;
  private final String key;
  private final FreeQuota quota;
  private final HttpClient http =
      HttpClient.newBuilder()
          .connectTimeout(Duration.ofSeconds(3))
          .followRedirects(HttpClient.Redirect.NEVER)
          .build();
  private final Semaphore inFlight = new Semaphore(1);
  private final LinkedHashMap<LocalDateTime, Cached> cache = new LinkedHashMap<>();

  public AeroDataBoxSchedules() {
    this(
        GATEWAY,
        Clock.systemUTC(),
        System.getenv("AIRSCAN_AERODATABOX_KEY"),
        configuredQuota(),
        "true".equals(System.getenv("AIRSCAN_AERODATABOX_ENABLED")));
  }

  AeroDataBoxSchedules(URI base, Clock clock, String key, FreeQuota quota, boolean enabled) {
    this.base = base;
    this.clock = clock;
    this.key = enabled && key != null && key.matches("[A-Za-z0-9._-]{16,160}") ? key : null;
    this.quota = quota;
  }

  private static FreeQuota configuredQuota() {
    String file = System.getenv("AIRSCAN_AERODATABOX_QUOTA_FILE");
    return file == null || file.isBlank() ? null : new FreeQuota(Path.of(file), 180);
  }

  public record Settings(boolean enabled, int maxDays) {}

  public record Listing(String date, String departureTime, String flightNumber, String carrier) {}

  public record Day(String date, String state, List<Listing> flights) {}

  public record Result(String state, String issue, List<Day> days) {}

  private record Cached(Instant fetched, AeroDataBoxRows.Window window) {}

  public Settings settings() {
    return new Settings(key != null && quota != null, MAX_DAYS);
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
    if (!settings().enabled()) return new Result("DISABLED", "NOT_CONFIGURED", List.of());
    if (!inFlight.tryAcquire()) return new Result("NOT_REQUESTED", "BUSY", List.of());
    try {
      var days = new ArrayList<Day>();
      String issue = null;
      for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
        var unique = new LinkedHashMap<String, Listing>();
        int completed = 0;
        boolean partial = false;
        for (int hour : List.of(0, 12)) {
          try {
            var window = readWindow(day.atTime(hour, 0));
            completed++;
            partial |= window.partial();
            for (var entry : window.entries()) {
              if (destination.equals(entry.destination())) {
                var row =
                    new Listing(
                        entry.date(), entry.departureTime(), entry.flightNumber(), entry.carrier());
                unique.putIfAbsent(row.flightNumber() + ":" + row.departureTime(), row);
              }
            }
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
        if (completed > 0) {
          days.add(
              new Day(
                  day.toString(),
                  completed == 2 && !partial ? "CHECKED" : "PARTIAL",
                  List.copyOf(unique.values())));
        }
        if (issue != null) break;
      }
      if (issue == null && days.stream().anyMatch(d -> "PARTIAL".equals(d.state()))) {
        issue = "UNEXPECTED_RESPONSE";
      }
      return new Result(
          issue == null ? "COMPLETE" : days.isEmpty() ? "FAILED" : "PARTIAL",
          issue,
          List.copyOf(days));
    } finally {
      inFlight.release();
    }
  }

  private AeroDataBoxRows.Window readWindow(LocalDateTime start)
      throws IOException, InterruptedException {
    Instant now = clock.instant();
    var cached = cache.get(start);
    if (cached != null && now.isBefore(cached.fetched().plusSeconds(600))) return cached.window();
    try {
      if (!quota.reserve(now)) throw new ProviderFailure("BUDGET");
    } catch (IOException | java.nio.channels.OverlappingFileLockException badLedger) {
      throw new ProviderFailure("BUDGET");
    }
    URI uri =
        base.resolve(
            "flights/airports/iata/VLC/"
                + start.format(WALL)
                + "/"
                + start.plusHours(12).format(WALL)
                + "?direction=Departure&withLeg=true&withCancelled=false&withCodeshared=true"
                + "&withCargo=false&withPrivate=false&withLocation=false");
    HttpRequest req =
        HttpRequest.newBuilder(uri)
            .timeout(Duration.ofSeconds(5))
            .header("Accept", "application/json")
            .header("X-RapidAPI-Host", HOST)
            .header("X-RapidAPI-Key", key)
            .GET()
            .build();
    var response =
        http.send(
            req,
            HttpResponse.BodyHandlers.limiting(
                HttpResponse.BodyHandlers.ofByteArray(), 1024 * 1024));
    if (response.statusCode() != 200) {
      throw new ProviderFailure(
          switch (response.statusCode()) {
            case 401, 403 -> "ACCESS";
            case 429 -> "THROTTLED";
            default -> "UNAVAILABLE";
          });
    }
    AeroDataBoxRows.Window normalized;
    try {
      normalized = AeroDataBoxRows.parse(JSON.readTree(response.body()), start);
    } catch (com.fasterxml.jackson.core.JsonProcessingException
        | IllegalArgumentException malformed) {
      throw new ProviderFailure("UNEXPECTED_RESPONSE");
    }
    if (cache.size() >= 64) cache.pollFirstEntry();
    cache.put(start, new Cached(now, normalized));
    return normalized;
  }

  private static final class ProviderFailure extends RuntimeException {
    private final String category;

    private ProviderFailure(String category) {
      this.category = category;
    }
  }
}

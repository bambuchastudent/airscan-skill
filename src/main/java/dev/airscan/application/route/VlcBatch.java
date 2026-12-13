package dev.airscan.application.route;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.TreeMap;
import java.util.TreeSet;

/** Validates and canonicalizes the small, explicitly manual VLC batch formats. */
public record VlcBatch(
    String kind,
    String capturedAt,
    String sourceUrl,
    String sourceSha256,
    int candidateCount,
    List<Route> routes,
    List<DateRow> dates) {
  public static final String TOPOLOGY = "vlc-topology-v1";
  public static final String DATES = "vlc-dates-v1";
  public static final String INFOVUELOS = "vlc-infovuelos-v1";
  private static final String AENA_INFOVUELOS = "https://www.aena.es/es/infovuelos.html";
  private static final ZoneId VALENCIA = ZoneId.of("Europe/Madrid");
  public static final String AENA =
      "https://www.aena.es/en/valencia/airlines-destinations/airport-destinations.html";
  public static final String RYANAIR =
      "https://www.ryanair.com/ie/en/flights/flights-from-valencia-vlc-to-poznan";
  private static final ObjectMapper JSON =
      new ObjectMapper().enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
  private static final int MAX_ROWS = 500;

  public record Route(String destination, List<String> listedCarriers) {}

  @JsonInclude(JsonInclude.Include.NON_NULL)
  public record DateRow(
      String destination, String carrier, String date, String flightNumber, String departureTime) {
    DateRow(String destination, String carrier, String date) {
      this(destination, carrier, date, null, null);
    }
  }

  public static boolean supported(String kind) {
    return TOPOLOGY.equals(kind) || DATES.equals(kind) || INFOVUELOS.equals(kind);
  }

  public static VlcBatch parse(String payload) {
    if (payload == null || payload.length() > 96_000) {
      throw invalid();
    }
    try {
      JsonNode root = JSON.readTree(payload);
      if (root == null || !root.isObject() || root.size() != 7) {
        throw invalid();
      }
      String kind = text(root, "kind", 40);
      String capturedAt = Instant.parse(text(root, "capturedAt", 40)).toString();
      String url = text(root, "sourceUrl", 220);
      String sha = text(root, "sourceSha256", 64);
      JsonNode count = root.path("candidateCount");
      JsonNode routes = root.path("routes");
      JsonNode dates = root.path("dates");
      if (!sha.matches("[0-9a-f]{64}")
          || !count.isInt()
          || count.intValue() < 1
          || count.intValue() > MAX_ROWS
          || !routes.isArray()
          || !dates.isArray()) {
        throw invalid();
      }
      int n = count.intValue();
      if (TOPOLOGY.equals(kind) && AENA.equals(url) && dates.isEmpty() && routes.size() == n) {
        var unique = new TreeMap<String, Route>();
        for (JsonNode row : routes) {
          String airport = airport(row);
          JsonNode airlines = row.path("listedCarriers");
          if (row.size() != 2
              || !airlines.isArray()
              || airlines.isEmpty()
              || airlines.size() > 30) {
            throw invalid();
          }
          var names = new TreeSet<String>();
          for (JsonNode value : airlines) {
            if (!value.isTextual()) {
              throw invalid();
            }
            String name = value.asText().strip().toUpperCase(Locale.ROOT);
            if (name.isEmpty()
                || name.length() > 120
                || name.chars().anyMatch(Character::isISOControl)) {
              throw invalid();
            }
            names.add(name);
          }
          if (unique.put(airport, new Route(airport, List.copyOf(names))) != null) {
            throw invalid();
          }
        }
        return new VlcBatch(kind, capturedAt, url, sha, n, List.copyOf(unique.values()), List.of());
      }
      if (DATES.equals(kind) && RYANAIR.equals(url) && routes.isEmpty() && dates.size() == n) {
        var unique = new TreeSet<String>();
        var output = new ArrayList<DateRow>();
        for (JsonNode row : dates) {
          String airport = airport(row);
          String carrier = text(row, "carrier", 8);
          String day = LocalDate.parse(text(row, "date", 10)).toString();
          if (row.size() != 3
              || !"POZ".equals(airport)
              || !"RYR".equals(carrier)
              || !unique.add(day)) {
            throw invalid();
          }
          output.add(new DateRow(airport, carrier, day));
        }
        output.sort(java.util.Comparator.comparing(DateRow::date));
        return new VlcBatch(kind, capturedAt, url, sha, n, List.of(), List.copyOf(output));
      }
      if (INFOVUELOS.equals(kind)
          && AENA_INFOVUELOS.equals(url)
          && routes.isEmpty()
          && dates.size() == n) {
        LocalDate captureDay = Instant.parse(capturedAt).atZone(VALENCIA).toLocalDate();
        var output = new TreeMap<String, DateRow>();
        for (JsonNode row : dates) {
          String airport = airport(row);
          String carrier = text(row, "carrier", 120).strip();
          LocalDate day = LocalDate.parse(text(row, "date", 10));
          boolean detailed = row.size() == 5;
          String flight = detailed ? text(row, "flightNumber", 9) : null;
          String time = detailed ? text(row, "departureTime", 5) : null;
          if ((!detailed && row.size() != 3)
              || (detailed
                  && (!flight.matches("[A-Z0-9]{2,3}[0-9]{1,5}[A-Z]?")
                      || !time.matches("(?:[01][0-9]|2[0-3]):[0-5][0-9]")))
              || carrier.equals("-")
              || carrier.chars().anyMatch(Character::isISOControl)
              || day.isBefore(captureDay)
              || day.isAfter(captureDay.plusDays(14))) {
            throw invalid();
          }
          String identity =
              airport
                  + ":"
                  + day
                  + ":"
                  + carrier.toUpperCase(Locale.ROOT)
                  + ":"
                  + (flight == null ? "" : flight);
          if (output.put(identity, new DateRow(airport, carrier, day.toString(), flight, time))
              != null) {
            throw invalid();
          }
        }
        return new VlcBatch(kind, capturedAt, url, sha, n, List.of(), List.copyOf(output.values()));
      }
      throw invalid();
    } catch (JsonProcessingException | DateTimeParseException malformed) {
      throw invalid();
    }
  }

  public String canonical() {
    try {
      return JSON.writeValueAsString(this);
    } catch (JsonProcessingException failure) {
      throw new IllegalStateException("Cannot serialize normalized batch", failure);
    }
  }

  private static String airport(JsonNode row) {
    String value = text(row, "destination", 3);
    if (!value.matches("[A-Z]{3}") || "VLC".equals(value)) {
      throw invalid();
    }
    return value;
  }

  private static String text(JsonNode node, String field, int maxLength) {
    var value = node.path(field);
    if (!value.isTextual() || value.asText().isBlank() || value.asText().length() > maxLength) {
      throw invalid();
    }
    return value.asText();
  }

  private static IllegalArgumentException invalid() {
    return new IllegalArgumentException("Invalid manual VLC batch");
  }
}

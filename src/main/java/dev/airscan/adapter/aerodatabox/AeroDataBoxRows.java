package dev.airscan.adapter.aerodatabox;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

/** Pure normalizer for the documented FIDS departure window. */
final class AeroDataBoxRows {
  private AeroDataBoxRows() {}

  record Entry(
      String destination, String date, String departureTime, String flightNumber, String carrier) {}

  record Window(List<Entry> entries, boolean partial) {}

  static Window parse(JsonNode doc, LocalDateTime start) {
    JsonNode arr = doc == null ? null : doc.get("departures");
    if (arr == null || !arr.isArray())
      throw new IllegalArgumentException("Missing departures array");
    LinkedHashSet<Entry> set = new LinkedHashSet<>();
    boolean partial = false;
    DateTimeFormatter fmt = DateTimeFormatter.ofPattern("HH:mm");
    for (JsonNode row : arr) {
      try {
        String status = row.path("status").asText("");
        if (row.path("isCargo").asBoolean(false)
            || "Canceled".equals(status)
            || "CanceledUncertain".equals(status)
            || "Diverted".equals(status)) continue;
        String dest =
            row.path("arrival")
                .path("airport")
                .path("iata")
                .asText("")
                .toUpperCase(Locale.ROOT)
                .strip();
        if (!dest.matches("[A-Z]{3}") || "VLC".equals(dest)) {
          partial = true;
          continue;
        }
        String orig =
            row.path("departure")
                .path("airport")
                .path("iata")
                .asText("")
                .toUpperCase(Locale.ROOT)
                .strip();
        if (!orig.isEmpty() && !"VLC".equals(orig)) {
          partial = true;
          continue;
        }
        String raw =
            row.path("departure").path("scheduledTime").path("local").asText("").replace(' ', 'T');
        LocalDateTime dt = LocalDateTime.parse(raw, DateTimeFormatter.ISO_DATE_TIME);
        if (dt.equals(start.plusHours(12))) continue;
        if (dt.isBefore(start) || dt.isAfter(start.plusHours(12))) {
          partial = true;
          continue;
        }
        String num = row.path("number").asText("").replaceAll("\\s+", "");
        String carrier = row.path("airline").path("name").asText("").trim();
        if (carrier.isEmpty()) carrier = row.path("airline").path("iata").asText("").trim();
        if (!num.matches("[A-Z0-9]{2,3}[0-9]{1,5}[A-Z]?")
            || carrier.isBlank()
            || carrier.length() > 120
            || carrier.chars().anyMatch(Character::isISOControl)) {
          partial = true;
          continue;
        }
        set.add(new Entry(dest, dt.toLocalDate().toString(), dt.format(fmt), num, carrier));
      } catch (DateTimeParseException malformed) {
        partial = true;
      }
    }
    if (set.isEmpty() && partial) throw new IllegalArgumentException("No valid departures");
    return new Window(List.copyOf(set), partial);
  }
}

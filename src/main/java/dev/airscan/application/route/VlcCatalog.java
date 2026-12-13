package dev.airscan.application.route;

import dev.airscan.application.query.RouteSearchQuery;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.TreeMap;

/** Read model over accepted normalized batches; no date evidence is inferred from topology. */
public final class VlcCatalog {
  public record Source(String url, String capturedAt, String sha256, boolean stale) {}

  public record FlightDay(String date, String carrier, Source source) {}

  public record Destination(
      String routeId,
      String destination,
      List<String> listedCarriers,
      String availability,
      List<FlightDay> confirmedDays) {}

  public record Catalog(
      String origin,
      String topologyCoverage,
      Source topologySource,
      String from,
      String to,
      String dateCoverage,
      List<Destination> destinations) {}

  private VlcCatalog() {}

  public static Optional<Catalog> query(
      List<VlcBatch> batches, RouteSearchQuery range, Instant now) {
    var byCapture =
        Comparator.comparing((VlcBatch batch) -> Instant.parse(batch.capturedAt()))
            .thenComparing(VlcBatch::sourceSha256);
    return batches.stream()
        .filter(batch -> VlcBatch.TOPOLOGY.equals(batch.kind()))
        .max(byCapture)
        .map(
            topology -> {
              var dayBatches =
                  batches.stream()
                      .filter(batch -> !VlcBatch.TOPOLOGY.equals(batch.kind()))
                      .sorted(byCapture.reversed())
                      .toList();
              var destinations = new ArrayList<Destination>();
              for (var route : topology.routes()) {
                var days = new TreeMap<String, FlightDay>();
                if (range != null) {
                  for (var batch : dayBatches) {
                    for (var row : batch.dates()) {
                      if (route.destination().equals(row.destination())
                          && range.includes(LocalDate.parse(row.date()))) {
                        days.putIfAbsent(
                            row.date() + ":" + carrierKey(row.carrier()),
                            new FlightDay(
                                row.date(),
                                row.carrier(),
                                source(
                                    batch, now, VlcBatch.INFOVUELOS.equals(batch.kind()) ? 1 : 7)));
                      }
                    }
                  }
                }
                destinations.add(
                    new Destination(
                        "DIRECT:VLC:" + route.destination(),
                        route.destination(),
                        route.listedCarriers(),
                        range == null ? "NOT_REQUESTED" : days.isEmpty() ? "UNKNOWN" : "CONFIRMED",
                        List.copyOf(days.values())));
              }
              return new Catalog(
                  "VLC",
                  "COMPLETE",
                  source(topology, now, 30),
                  range == null ? null : range.from().toString(),
                  range == null ? null : range.to().toString(),
                  range == null
                      ? "NOT_REQUESTED"
                      : destinations.stream().anyMatch(d -> !d.confirmedDays().isEmpty())
                          ? "PARTIAL"
                          : "UNCOVERED",
                  List.copyOf(destinations));
            });
  }

  private static String carrierKey(String carrier) {
    // The original single-route evidence used an ICAO code; Aena provides a display name.
    return "RYR".equals(carrier) ? "RYANAIR" : carrier.toUpperCase(Locale.ROOT);
  }

  private static Source source(VlcBatch batch, Instant now, int staleAfterDays) {
    return new Source(
        batch.sourceUrl(),
        batch.capturedAt(),
        batch.sourceSha256(),
        now.isAfter(Instant.parse(batch.capturedAt()).plus(Duration.ofDays(staleAfterDays))));
  }
}

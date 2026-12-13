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

  public record FlightDay(
      String date, String carrier, Source source, String flightNumber, String departureTime) {}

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
              var routeCarriers = new TreeMap<String, List<String>>();
              for (var route : topology.routes()) {
                routeCarriers.put(route.destination(), route.listedCarriers());
              }
              if (range != null) {
                for (var batch : dayBatches) {
                  if (!VlcBatch.INFOVUELOS.equals(batch.kind())) continue;
                  for (var row : batch.dates()) {
                    if (range.includes(LocalDate.parse(row.date()))) {
                      // A positive dated observation can be searched without changing topology.
                      routeCarriers.putIfAbsent(row.destination(), List.of());
                    }
                  }
                }
              }
              var destinations = new ArrayList<Destination>();
              for (var route : routeCarriers.entrySet()) {
                var days = new TreeMap<String, FlightDay>();
                if (range != null) {
                  for (var batch : dayBatches) {
                    for (var row : batch.dates()) {
                      if (route.getKey().equals(row.destination())
                          && range.includes(LocalDate.parse(row.date()))) {
                        days.putIfAbsent(
                            row.date()
                                + ":"
                                + carrierKey(row.carrier())
                                + ":"
                                + (row.flightNumber() == null ? "" : row.flightNumber()),
                            new FlightDay(
                                row.date(),
                                row.carrier(),
                                source(
                                    batch, now, VlcBatch.INFOVUELOS.equals(batch.kind()) ? 1 : 7),
                                row.flightNumber(),
                                row.departureTime()));
                      }
                    }
                  }
                }
                destinations.add(
                    new Destination(
                        "DIRECT:VLC:" + route.getKey(),
                        route.getKey(),
                        route.getValue(),
                        range == null ? "NOT_REQUESTED" : days.isEmpty() ? "UNKNOWN" : "CONFIRMED",
                        preferDetailed(days)));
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

  public static Optional<Catalog> forDestination(Catalog all, String destination) {
    return all.destinations().stream()
        .filter(d -> d.destination().equals(destination))
        .findFirst()
        .map(
            row ->
                new Catalog(
                    all.origin(),
                    all.topologyCoverage(),
                    all.topologySource(),
                    all.from(),
                    all.to(),
                    row.confirmedDays().isEmpty() ? "UNCOVERED" : "PARTIAL",
                    List.of(row)));
  }

  private static List<FlightDay> preferDetailed(TreeMap<String, FlightDay> days) {
    var detailed = new java.util.HashSet<String>();
    days.values().stream()
        .filter(d -> d.flightNumber() != null)
        .forEach(d -> detailed.add(d.date() + ":" + carrierKey(d.carrier())));
    var carrierKnown = new java.util.HashSet<String>();
    days.values().stream()
        .filter(d -> d.flightNumber() != null && !"Не указана".equals(d.carrier()))
        .forEach(d -> carrierKnown.add(d.date() + ":" + d.flightNumber()));
    return days.values().stream()
        .filter(
            d ->
                d.flightNumber() != null
                    || !detailed.contains(d.date() + ":" + carrierKey(d.carrier())))
        .filter(
            d ->
                !"Не указана".equals(d.carrier())
                    || !carrierKnown.contains(d.date() + ":" + d.flightNumber()))
        .toList();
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

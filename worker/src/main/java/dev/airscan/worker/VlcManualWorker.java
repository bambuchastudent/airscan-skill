package dev.airscan.worker;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.airscan.worker.aena.AenaCatalogImportCli;
import dev.airscan.worker.outbox.OutboxEnvelope;
import dev.airscan.worker.outbox.SqliteOutbox;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.UUID;

/** Manual, local inputs only; all mutations use the authenticated worker protocol. */
public final class VlcManualWorker {
  private static final ObjectMapper JSON = new ObjectMapper();

  private VlcManualWorker() {}

  public static void main(String[] args) throws Exception {
    if (args.length == 6 && "resume".equals(args[0])) {
      resume(args);
      return;
    }
    boolean infovuelos = args.length == 4 && "infovuelos".equals(args[0]);
    if (!infovuelos && (args.length != 5 || !("topology".equals(args[0]) || "dates".equals(args[0])))) {
      throw new IllegalArgumentException(
          "Usage: topology|dates CONTROL_URL OUTBOX INPUT CAPTURED_AT; infovuelos CONTROL_URL OUTBOX INPUT");
    }
    var client =
        new WorkerPocClient(URI.create(args[1]), System.getenv("AIRSCAN_WORKER_TOKEN"));
    Path input = Path.of(args[3]);
    Instant capturedAt = infovuelos ? null : Instant.parse(args[4]);
    String kind = "vlc-" + args[0] + "-v1";
    var result = JSON.createObjectNode();
    result.put("kind", kind);
    if (!infovuelos) {
      result.put("capturedAt", capturedAt.toString());
    }
    var routes = result.putArray("routes");
    if ("topology".equals(args[0])) {
      var snapshot = AenaCatalogImportCli.importFile(input, capturedAt);
      var report = snapshot.report();
      if (!report.publishable() || !report.reconciled()) {
        throw new IllegalArgumentException("Only a complete reconciled Aena snapshot may be sent");
      }
      result.put("sourceUrl", snapshot.sourceUrl());
      result.put("sourceSha256", snapshot.sourceSha256());
      result.put("candidateCount", report.advertisedCount());
      result.putArray("dates");
      for (var route : report.routes()) {
        var row = routes.addObject().put("destination", route.destination());
        var airlines = row.putArray("listedCarriers");
        route.listedCarriers().forEach(airlines::add);
      }
    } else {
      if (Files.size(input) > 65_536) {
        throw new IllegalArgumentException("Date evidence file too large");
      }
      byte[] raw = Files.readAllBytes(input);
      var evidence = JSON.readTree(raw);
      if (evidence == null || !evidence.isObject() || !evidence.path("dates").isArray()) {
        throw new IllegalArgumentException("Malformed positive date input");
      }
      if (infovuelos) {
        validateInfovuelos(evidence);
        result.put("capturedAt", evidence.path("capturedAt").asText());
      }
      result.put("sourceUrl", evidence.path("sourceUrl").asText());
      result.put("sourceSha256", HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw)));
      result.put("candidateCount", evidence.path("dates").size());
      result.set("dates", evidence.path("dates"));
    }

    var envelope = new OutboxEnvelope(UUID.randomUUID().toString(), JSON.writeValueAsString(result), Instant.now());
    try (var outbox = new SqliteOutbox(Path.of(args[2]))) {
      outbox.enqueue(envelope);
      String job = client.seedManualVlcJob(kind).path("jobId").asText();
      String lease = client.lease(job).path("leaseId").asText();
      System.out.println("Manual job " + job + ", lease " + lease + ", batch " + envelope.batchId());
      var accepted = client.submit(job, lease, envelope);
      outbox.markAccepted(envelope.batchId());
      System.out.println("Accepted " + accepted.path("batchId").asText());
    }
  }

  static void validateInfovuelos(com.fasterxml.jackson.databind.JsonNode evidence) {
    var reported = evidence.path("reportedRows");
    var rendered = evidence.path("renderedRows");
    var dates = evidence.path("dates");
    if (!"https://www.aena.es/es/infovuelos.html".equals(evidence.path("sourceUrl").asText())
        || !"VLC".equals(evidence.path("origin").asText())
        || !"DEPARTURES".equals(evidence.path("direction").asText())
        || !reported.isInt() || !rendered.isInt()
        || !dates.isArray() || dates.isEmpty() || dates.size() > 500
        || rendered.asInt() < dates.size() || reported.asInt() < rendered.asInt()) {
      throw new IllegalArgumentException("Invalid Infovuelos departure export");
    }
    LocalDate captured = Instant.parse(evidence.path("capturedAt").asText())
        .atZone(ZoneId.of("Europe/Madrid")).toLocalDate();
    LocalDate from = LocalDate.parse(evidence.path("from").asText());
    LocalDate to = LocalDate.parse(evidence.path("to").asText());
    if (from.isBefore(captured) || to.isBefore(from) || to.isAfter(captured.plusDays(14))) {
      throw new IllegalArgumentException("Invalid Infovuelos date window");
    }
    for (var observation : dates) {
      LocalDate date = LocalDate.parse(observation.path("date").asText());
      if (date.isBefore(from) || date.isAfter(to)) {
        throw new IllegalArgumentException("Infovuelos observation outside the export window");
      }
    }
  }

  private static void resume(String[] args) throws Exception {
    var client =
        new WorkerPocClient(URI.create(args[1]), System.getenv("AIRSCAN_WORKER_TOKEN"));
    try (var outbox = new SqliteOutbox(Path.of(args[2]))) {
      var pending =
          outbox.pending().stream()
              .filter(item -> args[5].equals(item.batchId()))
              .findFirst()
              .orElseThrow(() -> new IllegalArgumentException("No matching pending batch"));
      var accepted = client.submit(args[3], args[4], pending);
      outbox.markAccepted(pending.batchId());
      System.out.println("Accepted " + accepted.path("batchId").asText());
    }
  }

}

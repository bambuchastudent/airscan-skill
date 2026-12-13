package dev.airscan.api.v1;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.airscan.application.route.VlcBatch;
import dev.airscan.application.worker.WorkerPrincipal;
import io.smallrye.common.annotation.Blocking;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.UUID;

/** Opt-in same-origin browser upload; does not fetch any external content. */
@ApplicationScoped
@Path("/api/v1/routes/aena-snapshot")
@Produces(MediaType.APPLICATION_JSON)
public class AenaSnapshotResource {
  private static final String INFOVUELOS = "https://www.aena.es/es/infovuelos.html";
  private static final ZoneId VLC_ZONE = ZoneId.of("Europe/Madrid");
  private static final int MAX_BYTES = 90_000;
  private static final ObjectMapper JSON =
      new ObjectMapper().enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
  private static final WorkerPrincipal LOCAL_IMPORTER = new WorkerPrincipal("local-infovuelos-ui");

  @Inject PocRuntime runtime;

  record Settings(boolean enabled, int maxBytes) {}

  record Receipt(
      String state, String from, String to, int observations, int renderedRows, int reportedRows) {}

  record Validated(VlcBatch batch, String from, String to, int rendered, int reported) {}

  @GET
  public Settings settings(@HeaderParam("Host") String host) {
    LiveSchedulesResource.checkLocal(host, null);
    return new Settings(enabled(), MAX_BYTES);
  }

  @POST
  @Blocking
  @Consumes(MediaType.APPLICATION_JSON)
  public synchronized Receipt upload(
      String supplied, @HeaderParam("Host") String host, @HeaderParam("Origin") String origin) {
    requireBrowser(host, origin);
    if (!enabled()) throw new WebApplicationException("Local snapshot import disabled", 403);
    Validated input;
    try {
      input = validate(supplied, Instant.now());
    } catch (IllegalArgumentException invalid) {
      throw new WebApplicationException("Invalid Infovuelos export", 400);
    }
    VlcBatch batch = input.batch();
    var service = runtime.service();
    boolean repeat =
        service.vlcBatches().stream()
            .anyMatch(
                existing ->
                    VlcBatch.INFOVUELOS.equals(existing.kind())
                        && existing.sourceSha256().equals(batch.sourceSha256()));
    if (!repeat) {
      String job = service.seedManualVlcJob(VlcBatch.INFOVUELOS);
      var lease = service.lease(LOCAL_IMPORTER, job);
      service.submit(
          LOCAL_IMPORTER, job, lease.leaseId(), UUID.randomUUID().toString(), batch.canonical());
    }
    return new Receipt(
        repeat ? "ALREADY_IMPORTED" : "IMPORTED",
        input.from(),
        input.to(),
        batch.dates().size(),
        input.rendered(),
        input.reported());
  }

  private static boolean enabled() {
    return "true".equals(System.getenv("AIRSCAN_AENA_LOCAL_IMPORT_ENABLED"));
  }

  static void requireBrowser(String host, String origin) {
    LiveSchedulesResource.checkLocal(host, origin);
    if (origin == null) throw new WebApplicationException("Local browser origin required", 403);
  }

  static Validated validate(String input, Instant now) {
    if (input == null || input.length() > MAX_BYTES) throw invalid();
    byte[] bytes = input.getBytes(StandardCharsets.UTF_8);
    if (bytes.length > MAX_BYTES) throw invalid();
    try {
      JsonNode root = JSON.readTree(bytes);
      if (root == null
          || !root.isObject()
          || !INFOVUELOS.equals(root.path("sourceUrl").asText())
          || !"VLC".equals(root.path("origin").asText())
          || !"DEPARTURES".equals(root.path("direction").asText())) throw invalid();
      Instant captured = Instant.parse(root.path("capturedAt").asText());
      LocalDate localCapture = captured.atZone(VLC_ZONE).toLocalDate();
      LocalDate from = LocalDate.parse(root.path("from").asText());
      LocalDate to = LocalDate.parse(root.path("to").asText());
      if (captured.isAfter(now.plusSeconds(300))
          || from.isBefore(localCapture)
          || to.isBefore(from)
          || to.isAfter(localCapture.plusDays(14))) throw invalid();
      JsonNode dates = root.path("dates");
      int reported = count(root, "reportedRows"), rendered = count(root, "renderedRows");
      if (!dates.isArray()
          || dates.isEmpty()
          || dates.size() > 500
          || dates.size() > rendered
          || rendered > reported) throw invalid();
      for (JsonNode row : dates) {
        LocalDate date = LocalDate.parse(row.path("date").asText());
        if (date.isBefore(from) || date.isAfter(to)) throw invalid();
      }
      var normalized =
          JSON.createObjectNode()
              .put("kind", VlcBatch.INFOVUELOS)
              .put("capturedAt", captured.toString())
              .put("sourceUrl", INFOVUELOS)
              .put("sourceSha256", sha(bytes))
              .put("candidateCount", dates.size());
      normalized.putArray("routes");
      normalized.set("dates", dates);
      return new Validated(
          VlcBatch.parse(normalized.toString()),
          from.toString(),
          to.toString(),
          rendered,
          reported);
    } catch (java.io.IOException | java.time.DateTimeException malformed) {
      throw invalid();
    }
  }

  private static int count(JsonNode node, String name) {
    JsonNode value = node.path(name);
    if (!value.isInt() || value.asInt() < 1 || value.asInt() > 100_000) throw invalid();
    return value.asInt();
  }

  private static String sha(byte[] bytes) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    } catch (NoSuchAlgorithmException impossible) {
      throw new IllegalStateException(impossible);
    }
  }

  private static IllegalArgumentException invalid() {
    return new IllegalArgumentException("Invalid Aena snapshot");
  }
}

package dev.airscan.api.v1;

import dev.airscan.application.query.RouteSearchQuery;
import dev.airscan.application.route.VlcCatalog;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import java.time.Instant;

/** Read-only, local VLC prototype endpoints. */
@Path("/api/v1/routes")
@Produces(MediaType.APPLICATION_JSON)
public class VlcRoutesResource {
  @Inject PocRuntime runtime;

  @GET
  public VlcCatalog.Catalog catalog(@QueryParam("origin") String origin) {
    requireVlc(origin);
    return query(null);
  }

  @GET
  @Path("/search")
  public VlcCatalog.Catalog search(
      @QueryParam("origin") String origin,
      @QueryParam("from") String from,
      @QueryParam("to") String to,
      @QueryParam("destination") String destination) {
    requireVlc(origin);
    RouteSearchQuery interval;
    try {
      interval = RouteSearchQuery.parse(origin, from, to);
    } catch (IllegalArgumentException invalid) {
      throw new WebApplicationException("Invalid inclusive date interval", 400);
    }
    if (destination != null && !destination.matches("[A-Z]{3}")) {
      throw new WebApplicationException("Expected destination IATA code", 400);
    }
    VlcCatalog.Catalog result = query(interval);
    return destination == null
        ? result
        : VlcCatalog.forDestination(result, destination)
            .orElseThrow(() -> new NotFoundException("Destination not in local catalog"));
  }

  private VlcCatalog.Catalog query(RouteSearchQuery range) {
    return VlcCatalog.query(runtime.service().vlcBatches(), range, Instant.now())
        .orElseThrow(() -> new NotFoundException("No accepted VLC catalog"));
  }

  private static void requireVlc(String origin) {
    if (!"VLC".equals(origin)) {
      throw new WebApplicationException("The local prototype supports only VLC", 400);
    }
  }
}

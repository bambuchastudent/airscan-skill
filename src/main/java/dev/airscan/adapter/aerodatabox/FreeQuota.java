package dev.airscan.adapter.aerodatabox;

import java.io.IOException;
import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;

/** Reserve before network access. A corrupt or unwritable ledger is never reset implicitly. */
final class FreeQuota {
  private final Path ledger;
  private final int limit;

  FreeQuota(Path ledger, int limit) {
    this.ledger = ledger.toAbsolutePath().normalize();
    this.limit = limit;
  }

  boolean reserve(Instant now) throws IOException {
    Path lock = ledger.resolveSibling(ledger.getFileName() + ".lock");
    try (var channel =
            FileChannel.open(
                lock,
                StandardOpenOption.CREATE,
                StandardOpenOption.WRITE,
                LinkOption.NOFOLLOW_LINKS);
        var ignored = channel.lock()) {
      var timestamps = new ArrayList<Long>();
      long current = now.getEpochSecond();
      long cutoff = now.minus(32, ChronoUnit.DAYS).getEpochSecond();
      if (Files.exists(ledger, LinkOption.NOFOLLOW_LINKS)) {
        if (!Files.isRegularFile(ledger, LinkOption.NOFOLLOW_LINKS)
            || Files.size(ledger) > 16_384) {
          throw new IOException("Invalid quota ledger");
        }
        try {
          var lines = Files.readAllLines(ledger);
          if (lines.isEmpty()) throw new IOException("Empty quota ledger");
          for (String line : lines) {
            long timestamp = Long.parseLong(line);
            if (timestamp <= 0 || timestamp > current)
              throw new IOException("Invalid quota timestamp");
            if (timestamp >= cutoff) timestamps.add(timestamp);
          }
        } catch (NumberFormatException malformed) {
          throw new IOException("Malformed quota ledger");
        }
      }
      if (timestamps.size() >= limit) return false;
      timestamps.add(current);
      Path tmp = Files.createTempFile(ledger.getParent(), ".airscan-quota-", ".tmp");
      try {
        Files.write(tmp, timestamps.stream().map(Object::toString).toList());
        try (var output = FileChannel.open(tmp, StandardOpenOption.WRITE)) {
          output.force(true);
        }
        Files.move(
            tmp, ledger, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
      } finally {
        Files.deleteIfExists(tmp);
      }
      return true;
    }
  }
}

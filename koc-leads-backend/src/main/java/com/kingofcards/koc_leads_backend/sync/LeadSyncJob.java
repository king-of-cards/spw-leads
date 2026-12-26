package com.kingofcards.koc_leads_backend.sync;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.CannotCreateTransactionException;

/**
 * Copies leads from Supabase to MySQL.
 * The first run reads every lead. After that it checks the last 3 days, again and again,
 * so it also catches customers who spin the wheel later.
 */
@Component
public class LeadSyncJob {

    private static final Logger log = LoggerFactory.getLogger(LeadSyncJob.class);

    private static final Set<String> COLUMNS = Set.of(
            "created_at", "campaign", "phone", "fullname", "relation", "email", "source", "wdate",
            "bgname", "bgphone", "qty", "budget", "pincode", "prize", "kind", "miss", "code",
            "valid_till", "won_at");

    private final SupabaseClient supabase;
    private final LeadSaver saver;
    private final JdbcTemplate db;
    private final String idColumn;

    // What we saved last time, so unchanged leads are skipped
    private final Map<Object, Map<String, Object>> alreadySaved = new HashMap<>();
    private boolean firstLoadDone = false;
    private String lastError = null;

    public LeadSyncJob(SupabaseClient supabase, LeadSaver saver, JdbcTemplate db,
                       @Value("${supabase.id-column}") String idColumn) {
        this.supabase = supabase;
        this.saver = saver;
        this.db = db;
        this.idColumn = idColumn;
    }

    @Scheduled(initialDelay = 5000, fixedDelayString = "${supabase.sync-every-ms}")
    public void run() {
        String method = firstLoadDone ? "check" : "first_load";
        Instant from = firstLoadDone ? Instant.now().minus(Duration.ofDays(3)) : Instant.EPOCH;
        int received = 0;
        int saved = 0;
        String error = null;
        try {
            List<Map<String, Object>> rows = supabase.fetchSince(from);
            received = rows.size();
            if (!firstLoadDone) {
                if (rows.isEmpty()) {
                    throw new IllegalStateException(
                            "Supabase returned no leads. Check SUPABASE_TABLE and SUPABASE_SERVICE_KEY");
                }
                checkColumns(rows.get(0).keySet());
            }
            for (Map<String, Object> row : rows) {
                Object id = row.get(idColumn);
                if (row.equals(alreadySaved.get(id))) {
                    continue;
                }
                try {
                    saver.save(row);
                    alreadySaved.put(id, row);
                    saved++;
                } catch (DataAccessResourceFailureException | CannotCreateTransactionException noDatabase) {
                    throw noDatabase; // MySQL is not reachable, so stop and try again next time
                } catch (RuntimeException problem) {
                    // One bad lead must not stop the others. It is tried again next time.
                    error = "Lead " + id + ": " + problem.getMessage();
                }
            }
            firstLoadDone = true;
        } catch (RuntimeException problem) {
            error = problem.getMessage();
        }
        report(method, received, saved, error);
    }

    private void checkColumns(Set<String> found) {
        Set<String> missing = new TreeSet<>(COLUMNS);
        missing.add(idColumn);
        missing.removeAll(found);
        if (!missing.isEmpty()) {
            throw new IllegalStateException("These columns are not in the Supabase table: " + missing);
        }
        Set<String> extra = new TreeSet<>(found);
        extra.removeAll(COLUMNS);
        extra.remove(idColumn);
        if (!extra.isEmpty()) {
            log.info("These Supabase columns are not saved in MySQL: {}", extra);
        }
    }

    private void report(String method, int received, int saved, String error) {
        boolean newError = error != null && !error.equals(lastError);
        lastError = error;
        if (newError) {
            log.warn("Sync problem: {}", error);
        }
        if (saved > 0 || newError) {
            log.info("Sync {}: received {}, saved {}", method, received, saved);
            db.update("INSERT INTO sync_log (method, rows_received, rows_saved, error) VALUES (?, ?, ?, ?)",
                    method, received, saved, error);
        }
    }
}
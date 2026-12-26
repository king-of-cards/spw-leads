package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.lead.DashboardData.Agent;
import com.kingofcards.koc_leads_backend.lead.DashboardData.Branch;
import com.kingofcards.koc_leads_backend.lead.DashboardData.Campaign;
import com.kingofcards.koc_leads_backend.lead.DashboardData.Point;
import com.kingofcards.koc_leads_backend.lead.DashboardData.Received;
import com.kingofcards.koc_leads_backend.lead.LeadService.Where;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Counts the Overview numbers and keeps them in memory, so the screen does not wait for MySQL.
 * Admin sees everything, a chat agent sees their own numbers, and a store sees its branch.
 */
@Service
public class DashboardService {

    private static final Logger log = LoggerFactory.getLogger(DashboardService.class);
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final UserInfo ADMIN = new UserInfo(0, "admin", "Admin", "admin", null, null);
    private static final long REFRESH_AFTER_MS = 10_000;
    private static final long TOO_OLD_MS = 120_000;

    private record Saved(DashboardData data, long at) {
    }

    private final JdbcTemplate db;
    private final Map<String, Saved> memory = new ConcurrentHashMap<>();
    private final Set<String> refreshing = ConcurrentHashMap.newKeySet();
    private final ExecutorService background = Executors.newSingleThreadExecutor(work -> {
        Thread thread = new Thread(work, "dashboard");
        thread.setDaemon(true);
        return thread;
    });

    public DashboardService(JdbcTemplate db) {
        this.db = db;
    }

    // ---------- memory ----------

    public DashboardData get(UserInfo user) {
        String key = keyOf(user);
        Saved saved = memory.get(key);
        long age = saved == null ? Long.MAX_VALUE : System.currentTimeMillis() - saved.at();
        if (age > TOO_OLD_MS) {
            return countAndSave(key, user);
        }
        if (age > REFRESH_AFTER_MS && refreshing.add(key)) {
            // Answer now with the saved numbers, and count again behind the scenes
            background.execute(() -> {
                try {
                    countAndSave(key, user);
                } catch (RuntimeException problem) {
                    log.warn("Dashboard refresh failed: {}", problem.getMessage());
                } finally {
                    refreshing.remove(key);
                }
            });
        }
        return saved.data();
    }

    /** Keeps the admin numbers ready, so the first visit is fast too. */
    @Scheduled(initialDelay = 1000, fixedDelay = 60_000)
    public void keepAdminReady() {
        countAndSave(keyOf(ADMIN), ADMIN);
    }

    private DashboardData countAndSave(String key, UserInfo user) {
        DashboardData data = count(user);
        memory.put(key, new Saved(data, System.currentTimeMillis()));
        return data;
    }

    private static String keyOf(UserInfo user) {
        return switch (user.role()) {
            case "admin" -> "admin";
            case "store" -> "store-" + user.branchId();
            default -> user.role() + "-" + user.id();
        };
    }

    // ---------- counting ----------

    private DashboardData count(UserInfo user) {
        Where where = LeadService.visibleTo(user);
        String from = " FROM leads l " + where.sql;
        Object[] values = where.values();
        LocalDate today = LocalDate.now(INDIA);

        // Leads for each Indian day, as [sheet1, sheet2, sheet3]
        TreeMap<LocalDate, long[]> days = new TreeMap<>();
        db.query("SELECT DATE(l.created_at + INTERVAL 330 MINUTE) AS day, l.lead_type, COUNT(*) AS total" + from
                + " GROUP BY day, l.lead_type", row -> {
            long[] counts = days.computeIfAbsent(row.getObject("day", LocalDate.class), d -> new long[3]);
            counts[row.getString("lead_type").charAt(5) - '1'] = row.getLong("total");
        }, values);
        long[] all = sum(days);
        long[] now = days.getOrDefault(today, new long[3]);

        Map<String, Object> sums = db.queryForMap("SELECT COALESCE(SUM(l.remark IS NULL), 0) AS no_remark, "
                + "COALESCE(SUM(l.remark IS NULL AND l.lead_type = 'sheet2'), 0) AS no_remark_chat, "
                + "COALESCE(SUM(l.converted = 'yes'), 0) AS converted, "
                + "COALESCE(SUM(l.amount), 0) AS amount, COUNT(l.amount) AS orders" + from, values);

        Map<String, Long> states = new TreeMap<>();
        db.query("SELECT l.pincode, COUNT(*) AS total" + from + " AND l.pincode IS NOT NULL GROUP BY l.pincode",
                row -> {
                    String state = IndianStates.of(row.getString("pincode"));
                    if (state != null) {
                        states.merge(state, row.getLong("total"), Long::sum);
                    }
                }, values);

        List<Campaign> campaigns = db.query("SELECT COALESCE(l.campaign, 'unknown') AS name, COUNT(*) AS leads, "
                        + "COALESCE(SUM(l.prize = 'Flat 40% Off'), 0) AS forty, "
                        + "COALESCE(SUM(l.prize = 'Additional 10% Off'), 0) AS ten, COUNT(l.remark) AS with_remark" + from
                        + " GROUP BY name ORDER BY leads DESC, name LIMIT 5",
                (row, number) -> new Campaign(row.getString("name"), row.getLong("leads"), row.getLong("forty"),
                        row.getLong("ten"), row.getLong("with_remark")), values);

        List<Agent> agents = db.query("SELECT a.full_name AS name, COUNT(*) AS leads, "
                        + "SUM(l.remark IS NULL) AS no_remark FROM leads l JOIN users a ON a.id = l.agent_id " + where.sql
                        + " GROUP BY a.id, a.full_name ORDER BY no_remark DESC, name",
                (row, number) -> new Agent(row.getString("name"), row.getLong("leads"), row.getLong("no_remark")),
                values);

        Map<String, Long> stores = new TreeMap<>();
        List<Branch> branches = db.query("SELECT b.name, b.city, COUNT(*) AS leads, "
                + "SUM(l.remark IS NULL) AS no_remark, COUNT(l.order_id) AS orders, "
                + "COALESCE(SUM(l.amount), 0) AS amount FROM leads l JOIN branches b ON b.id = l.branch_id "
                + where.sql + " GROUP BY b.id, b.name, b.city ORDER BY leads DESC, b.name", (row, number) -> {
            // The India map uses the name Bengaluru
            String city = row.getString("city").replace("Bangalore", "Bengaluru");
            stores.merge(city, row.getLong("leads"), Long::sum);
            return new Branch(row.getString("name"), row.getLong("leads"), row.getLong("no_remark"),
                    row.getLong("orders"), row.getBigDecimal("amount"));
        }, values);

        return new DashboardData(days.isEmpty() ? today : days.firstKey(), today,
                all[0] + all[1] + all[2], now[0] + now[1] + now[2],
                number(sums, "no_remark"), number(sums, "no_remark_chat"), number(sums, "converted"),
                (BigDecimal) sums.get("amount"), number(sums, "orders"),
                Map.of("sheet1", all[0], "sheet2", all[1], "sheet3", all[2]),
                new Received(lastDays(days, today), lastWeeks(days, today), lastMonths(days, today)),
                states, stores, campaigns, agents, branches);
    }

    private static long number(Map<String, Object> row, String name) {
        return ((Number) row.get(name)).longValue();
    }

    // ---------- the chart ----------

    private static List<Point> lastDays(TreeMap<LocalDate, long[]> days, LocalDate today) {
        List<Point> points = new ArrayList<>();
        for (LocalDate day = today.minusDays(13); !day.isAfter(today); day = day.plusDays(1)) {
            points.add(point(label(day, points.isEmpty() || day.getDayOfMonth() == 1), days, day, day));
        }
        return points;
    }

    private static List<Point> lastWeeks(TreeMap<LocalDate, long[]> days, LocalDate today) {
        List<Point> points = new ArrayList<>();
        LocalDate thisWeek = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        for (LocalDate week = thisWeek.minusWeeks(10); !week.isAfter(thisWeek); week = week.plusWeeks(1)) {
            points.add(point(label(week, points.isEmpty() || week.getDayOfMonth() <= 7), days, week, week.plusDays(6)));
        }
        return points;
    }

    private static List<Point> lastMonths(TreeMap<LocalDate, long[]> days, LocalDate today) {
        List<Point> points = new ArrayList<>();
        YearMonth thisMonth = YearMonth.from(today);
        YearMonth month = thisMonth.minusMonths(5);
        if (!days.isEmpty() && YearMonth.from(days.firstKey()).isAfter(month)) {
            month = YearMonth.from(days.firstKey());
        }
        DateTimeFormatter name = DateTimeFormatter.ofPattern("MMMM", Locale.ENGLISH);
        for (; !month.isAfter(thisMonth); month = month.plusMonths(1)) {
            points.add(point(month.format(name), days, month.atDay(1), month.atEndOfMonth()));
        }
        return points;
    }

    private static Point point(String label, TreeMap<LocalDate, long[]> days, LocalDate from, LocalDate to) {
        long[] counts = sum(days.subMap(from, true, to, true));
        return new Point(label, counts[0], counts[1], counts[2]);
    }

    private static String label(LocalDate day, boolean withMonth) {
        return day.format(DateTimeFormatter.ofPattern(withMonth ? "d MMM" : "d", Locale.ENGLISH));
    }

    private static long[] sum(Map<LocalDate, long[]> days) {
        long[] total = new long[3];
        for (long[] counts : days.values()) {
            for (int i = 0; i < 3; i++) {
                total[i] += counts[i];
            }
        }
        return total;
    }
}
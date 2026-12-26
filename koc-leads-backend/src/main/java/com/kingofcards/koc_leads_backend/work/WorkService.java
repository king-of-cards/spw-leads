package com.kingofcards.koc_leads_backend.work;

import com.kingofcards.koc_leads_backend.work.WorkData.Day;
import com.kingofcards.koc_leads_backend.work.WorkData.Person;
import com.kingofcards.koc_leads_backend.work.WorkData.Work;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Counts the work of each chat agent and store executive. */
@Service
public class WorkService {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Set<Integer> PERIODS = Set.of(0, 1, 7, 30);   // days, and 0 means all time
    private static final int CHART_DAYS = 14;

    /**
     * Whose lead is it? Sheet 1: its agent. Sheet 3: its executive.
     * Sheet 2 is shared, so it belongs to the first chat agent who updated it in the app.
     */
    private static final String OWNED = """
            SELECT IF(l.lead_type = 'sheet1', l.agent_id, l.executive_id) AS person,
                   l.created_at, l.remark, l.amount, l.order_id, l.converted
            FROM leads l WHERE l.lead_type IN ('sheet1', 'sheet3')
            UNION ALL
            SELECT h.user_id, l.created_at, l.remark, l.amount, l.order_id, l.converted
            FROM leads l JOIN lead_history h ON h.id = (
                SELECT MIN(h2.id) FROM lead_history h2 JOIN users u2 ON u2.id = h2.user_id
                WHERE h2.lead_id = l.id AND u2.role = 'chat')
            WHERE l.lead_type = 'sheet2'
            """;

    private static final String PEOPLE = """
            SELECT u.id, u.full_name, u.role, u.is_active, b.name AS branch,
                   COALESCE(o.leads, 0) AS leads, COALESCE(o.with_remark, 0) AS with_remark,
                   COALESCE(o.orders, 0) AS orders, COALESCE(o.amount, 0) AS amount,
                   COALESCE(h.updated, 0) AS updated, h.last_update,
                   COALESCE(IF(u.role = 'chat', wa.waiting, wb.waiting), 0) AS waiting
            FROM users u
            LEFT JOIN branches b ON b.id = u.branch_id
            LEFT JOIN (
                SELECT person, COUNT(*) AS leads, COUNT(remark) AS with_remark, SUM(amount) AS amount,
                       SUM(amount IS NOT NULL OR order_id IS NOT NULL OR COALESCE(converted = 'yes', FALSE)) AS orders
                FROM (%s) owned WHERE created_at >= ? GROUP BY person
            ) o ON o.person = u.id
            LEFT JOIN (
                SELECT user_id, COUNT(DISTINCT IF(changed_at >= ?, lead_id, NULL)) AS updated,
                       MAX(changed_at) AS last_update
                FROM lead_history GROUP BY user_id
            ) h ON h.user_id = u.id
            LEFT JOIN (
                SELECT agent_id, COUNT(*) AS waiting FROM leads
                WHERE lead_type = 'sheet1' AND remark IS NULL GROUP BY agent_id
            ) wa ON wa.agent_id = u.id
            LEFT JOIN (
                SELECT branch_id, COUNT(*) AS waiting FROM leads
                WHERE lead_type = 'sheet3' AND remark IS NULL GROUP BY branch_id
            ) wb ON wb.branch_id = u.branch_id
            WHERE u.role IN ('chat', 'store')
            """.formatted(OWNED);

    private final JdbcTemplate db;

    public WorkService(JdbcTemplate db) {
        this.db = db;
    }

    /** Everyone. People who cannot log in any more are listed only if they have numbers in this period. */
    public List<Person> team(int days) {
        LocalDateTime start = startOf(days);
        return db.query(PEOPLE + " HAVING u.is_active OR leads > 0 OR updated > 0"
                + " ORDER BY updated DESC, leads DESC, u.full_name", (row, number) -> readPerson(row), start, start);
    }

    /** One person's numbers, and their last 14 days for the chart. */
    public Work one(int userId, int days) {
        LocalDateTime start = startOf(days);
        List<Person> found = db.query(PEOPLE + " AND u.id = ?", (row, number) -> readPerson(row),
                start, start, userId);
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found");
        }
        return new Work(found.get(0), lastDays(userId));
    }

    private List<Day> lastDays(int userId) {
        LocalDate today = LocalDate.now(INDIA);
        LocalDate first = today.minusDays(CHART_DAYS - 1L);
        Map<LocalDate, Long> counts = new HashMap<>();
        db.query("SELECT DATE(changed_at + INTERVAL 330 MINUTE) AS day, COUNT(DISTINCT lead_id) AS updated "
                + "FROM lead_history WHERE user_id = ? AND changed_at >= ? GROUP BY day", row -> {
            counts.put(row.getObject("day", LocalDate.class), row.getLong("updated"));
        }, userId, startOfDay(first));
        List<Day> days = new ArrayList<>();
        for (LocalDate day = first; !day.isAfter(today); day = day.plusDays(1)) {
            days.add(new Day(day, counts.getOrDefault(day, 0L)));
        }
        return days;
    }

    private static Person readPerson(ResultSet row) throws SQLException {
        LocalDateTime last = row.getObject("last_update", LocalDateTime.class);
        return new Person(row.getInt("id"), row.getString("full_name"), row.getString("role"),
                row.getString("branch"), row.getLong("updated"), row.getLong("leads"), row.getLong("with_remark"),
                row.getLong("waiting"), row.getLong("orders"), row.getBigDecimal("amount"),
                last == null ? null : last.toInstant(ZoneOffset.UTC));
    }

    /** The first moment of the period. 1 means today, and 7 means today and the 6 days before it. */
    private static LocalDateTime startOf(int days) {
        if (!PERIODS.contains(days)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Days must be 1, 7, 30 or 0");
        }
        return days == 0 ? LocalDateTime.of(2000, 1, 1, 0, 0) : startOfDay(LocalDate.now(INDIA).minusDays(days - 1L));
    }

    /** The days are Indian days, but MySQL has UTC times. */
    private static LocalDateTime startOfDay(LocalDate indianDay) {
        return LocalDateTime.ofInstant(indianDay.atStartOfDay(INDIA).toInstant(), ZoneOffset.UTC);
    }
}
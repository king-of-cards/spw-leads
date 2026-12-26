package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadFilter;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadPage;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadRow;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Lists leads and saves the fields that the team fills in. */
@Service
public class LeadService {

    private static final int PAGE_SIZE = 100;
    private static final int MAX_EXPORT = 20_000;
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Set<String> SHEETS = Set.of("sheet1", "sheet2", "sheet3");
    private static final Set<String> CONVERTED = Set.of("yes", "no", "already converted");

    private static final String FROM = " FROM leads l "
            + "LEFT JOIN users a ON a.id = l.agent_id "
            + "LEFT JOIN branches b ON b.id = l.branch_id "
            + "LEFT JOIN users e ON e.id = l.executive_id ";
    private static final String SELECT = "SELECT l.*, a.full_name AS agent, b.name AS branch, "
            + "e.full_name AS executive" + FROM;

    private final JdbcTemplate db;

    public LeadService(JdbcTemplate db) {
        this.db = db;
    }

    /** Collects the conditions of one SQL query, and the values for its question marks. */
    static class Where {
        final StringBuilder sql = new StringBuilder("WHERE TRUE");
        private final List<Object> values = new ArrayList<>();

        Where and(String condition, Object... conditionValues) {
            sql.append(" AND (").append(condition).append(")");
            values.addAll(List.of(conditionValues));
            return this;
        }

        Object[] values() {
            return values.toArray();
        }
    }

    // ---------- who can see what ----------

    /** Every query in this class starts here, so nobody can reach a lead that is not theirs. */
    static Where visibleTo(UserInfo user) {
        Where where = new Where();
        return switch (user.role()) {
            case "admin" -> where;
            case "chat" -> where.and("l.lead_type = 'sheet2' OR (l.lead_type = 'sheet1' AND l.agent_id = ?)",
                    user.id());
            case "store" -> where.and("l.lead_type = 'sheet3' AND l.branch_id = ?", user.branchId());
            default -> where.and("FALSE");
        };
    }

    // ---------- reading ----------

    public LeadPage list(UserInfo user, LeadFilter filter) {
        Where where = matching(user, filter);

        Where inTabs = visibleTo(user);
        addSearch(inTabs, filter.search());
        Map<String, Long> counts = new LinkedHashMap<>(Map.of("sheet1", 0L, "sheet2", 0L, "sheet3", 0L));
        db.query("SELECT l.lead_type, COUNT(*) AS total FROM leads l " + inTabs.sql + " GROUP BY l.lead_type",
                row -> {
                    counts.put(row.getString("lead_type"), row.getLong("total"));
                }, inTabs.values());

        String ownerColumn = ownerColumn(filter);
        Where owners = visibleTo(user).and("l.lead_type = ?", filter.sheet()).and(ownerColumn + " IS NOT NULL");
        List<String> ownerNames = db.queryForList(
                "SELECT DISTINCT " + ownerColumn + FROM + owners.sql + " ORDER BY 1", String.class, owners.values());

        Long total = db.queryForObject("SELECT COUNT(*)" + FROM + where.sql, Long.class, where.values());
        long skip = (Math.max(1, filter.page()) - 1L) * PAGE_SIZE;
        List<LeadRow> items = find(where, PAGE_SIZE, skip);
        return new LeadPage(items, total == null ? 0 : total, PAGE_SIZE, counts, ownerNames);
    }

    /** All leads for the Excel file, without pages. */
    public List<LeadRow> listForExport(UserInfo user, LeadFilter filter) {
        return find(matching(user, filter), MAX_EXPORT, 0);
    }

    private List<LeadRow> find(Where where, int limit, long skip) {
        return db.query(SELECT + where.sql + " ORDER BY l.created_at DESC, l.id DESC LIMIT " + limit
                + " OFFSET " + skip, (row, number) -> readLead(row), where.values());
    }

    private static String ownerColumn(LeadFilter filter) {
        return filter.sheet().equals("sheet3") ? "b.name" : "a.full_name";
    }

    private static Where matching(UserInfo user, LeadFilter filter) {
        if (!SHEETS.contains(filter.sheet())) {
            throw bad("Sheet must be sheet1, sheet2 or sheet3");
        }
        Where where = visibleTo(user).and("l.lead_type = ?", filter.sheet());
        addSearch(where, filter.search());
        if (!filter.owner().isBlank()) {
            where.and(ownerColumn(filter) + " = ?", filter.owner());
        }
        if (filter.remark().equals("has")) {
            where.and("l.remark IS NOT NULL");
        } else if (filter.remark().equals("none")) {
            where.and("l.remark IS NULL");
        }
        if (CONVERTED.contains(filter.converted())) {
            where.and("l.converted = ?", filter.converted());
        }
        // The dates are Indian days, but MySQL has UTC times
        if (filter.from() != null) {
            where.and("l.created_at >= ?", startOfDay(filter.from()));
        }
        if (filter.to() != null) {
            where.and("l.created_at < ?", startOfDay(filter.to().plusDays(1)));
        }
        return where;
    }

    public LeadRow get(UserInfo user, long id) {
        Where where = visibleTo(user).and("l.id = ?", id);
        List<LeadRow> found = db.query(SELECT + where.sql, (row, number) -> readLead(row), where.values());
        if (found.isEmpty()) {
            throw notFound();
        }
        return found.get(0);
    }

    private static void addSearch(Where where, String search) {
        String text = search.trim();
        if (text.isEmpty()) {
            return;
        }
        // A phone number can be typed as 98765 43210 or +91 98765-43210
        String digits = text.replaceAll("[\\s+()-]", "");
        if (digits.matches("\\d{3,}")) {
            String phone = digits.substring(Math.max(0, digits.length() - 10));
            where.and("l.phone_clean LIKE ? OR l.pincode LIKE ? OR l.order_id LIKE ?",
                    "%" + phone + "%", digits + "%", "%" + digits + "%");
        } else {
            String safe = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
            where.and("l.fullname LIKE ? OR l.order_id LIKE ?", "%" + safe + "%", "%" + safe + "%");
        }
    }

    // ---------- saving ----------

    @Transactional
    public LeadRow update(UserInfo user, long id, Map<String, Object> changes) {
        Where where = visibleTo(user).and("l.id = ?", id);
        // FOR UPDATE makes a second person wait, so two saves never mix
        List<Map<String, Object>> found = db.queryForList(
                "SELECT l.lead_type, l.converted, l.amount, l.order_id, l.remark, l.executive_id FROM leads l "
                        + where.sql + " FOR UPDATE", where.values());
        if (found.isEmpty()) {
            throw notFound();
        }
        Map<String, Object> old = found.get(0);
        String sheet = (String) old.get("lead_type");
        boolean changed = false;
        for (Map.Entry<String, Object> change : clean(sheet, changes).entrySet()) {
            String field = change.getKey();
            Object value = change.getValue();
            if (same(old.get(field), value)) {
                continue;
            }
            changed = true;
            // field is always one of the four names above, so it is safe inside the SQL
            db.update("UPDATE leads SET " + field + " = ? WHERE id = ?", value, id);
            db.update("INSERT INTO lead_history (lead_id, user_id, field, old_value, new_value) VALUES (?, ?, ?, ?, ?)",
                    id, user.id(), field, asText(old.get(field)), asText(value));
            if (field.equals("remark")) {
                db.update("UPDATE leads SET remark_updated_at = UTC_TIMESTAMP() WHERE id = ?", id);
            }
        }
        // The first store executive who works on the lead becomes its executive
        if (changed && sheet.equals("sheet3") && old.get("executive_id") == null && user.role().equals("store")) {
            db.update("UPDATE leads SET executive_id = ? WHERE id = ?", user.id(), id);
        }
        return get(user, id);
    }

    /** Checks the values that someone typed. Bulk upload uses the same rules for its preview. */
    static Map<String, Object> clean(String sheet, Map<String, Object> changes) {
        Set<String> refused = new TreeSet<>(changes.keySet());
        refused.removeAll(fieldsOf(sheet));
        if (!refused.isEmpty()) {
            throw bad("These fields cannot be changed: " + String.join(", ", refused));
        }
        Map<String, Object> values = new LinkedHashMap<>();
        changes.forEach((field, value) -> values.put(field, switch (field) {
            case "converted" -> readConverted(value);
            case "amount" -> readAmount(value);
            case "order_id" -> readText(value, "Order ID", 100);
            default -> readText(value, "Remark", 5000);
        }));
        return values;
    }

    static List<String> fieldsOf(String sheet) {
        return sheet.equals("sheet3")
                ? List.of("amount", "order_id", "remark")
                : List.of("converted", "amount", "order_id", "remark");
    }

    /** Finds the leads that this user can see, by phone number. */
    Map<String, List<Long>> findByPhone(UserInfo user, String sheet, Collection<String> phones) {
        Map<String, List<Long>> found = new HashMap<>();
        List<String> all = List.copyOf(phones);
        for (int start = 0; start < all.size(); start += 500) {
            List<String> part = all.subList(start, Math.min(all.size(), start + 500));
            Where where = visibleTo(user).and("l.lead_type = ?", sheet)
                    .and("l.phone_clean IN (?" + ", ?".repeat(part.size() - 1) + ")", part.toArray());
            db.query("SELECT l.id, l.phone_clean FROM leads l " + where.sql, row -> {
                found.computeIfAbsent(row.getString("phone_clean"), phone -> new ArrayList<>()).add(row.getLong("id"));
            }, where.values());
        }
        return found;
    }

    private static String readConverted(Object value) {
        String text = readText(value, "Converted", 50);
        if (text == null) {
            return null;
        }
        String choice = text.toLowerCase();
        if (!CONVERTED.contains(choice)) {
            throw bad("Converted must be yes, no or already converted");
        }
        return choice;
    }

    private static BigDecimal readAmount(Object value) {
        String text = readText(value, "Amount", 30);
        if (text == null) {
            return null;
        }
        try {
            BigDecimal amount = new BigDecimal(text.replace(",", ""));
            boolean fits = amount.signum() >= 0 && amount.compareTo(new BigDecimal("9999999999")) <= 0
                    && amount.stripTrailingZeros().scale() <= 2;
            if (fits) {
                return amount;
            }
        } catch (NumberFormatException notANumber) {
            // the message below explains it
        }
        throw bad("Amount must be a number, such as 10920");
    }

    private static String readText(Object value, String name, int longest) {
        if (value == null) {
            return null;
        }
        if (value instanceof Map || value instanceof List) {
            throw bad(name + " is not valid");
        }
        String text = value.toString().trim();
        if (text.length() > longest) {
            throw bad(name + " is too long");
        }
        return text.isEmpty() ? null : text;
    }

    private static boolean same(Object old, Object value) {
        if (old instanceof BigDecimal before && value instanceof BigDecimal after) {
            return before.compareTo(after) == 0;   // 100 and 100.00 are the same amount
        }
        return Objects.equals(old, value);
    }

    // ---------- small helpers ----------

    private static LeadRow readLead(ResultSet row) throws SQLException {
        return new LeadRow(row.getLong("id"), row.getString("lead_type"),
                time(row, "created_at"), row.getString("campaign"), row.getString("phone"),
                row.getString("fullname"), row.getString("relation"), row.getString("email"),
                row.getString("source"), row.getObject("wdate", LocalDate.class), row.getString("bgname"),
                row.getString("bgphone"), row.getObject("qty", Integer.class), row.getString("budget"),
                row.getString("pincode"), row.getString("prize"), row.getString("kind"),
                row.getObject("miss", Boolean.class), row.getString("code"), time(row, "valid_till"),
                time(row, "won_at"), row.getString("converted"), row.getBigDecimal("amount"),
                row.getString("order_id"), row.getString("remark"), time(row, "remark_updated_at"),
                row.getString("agent"), row.getString("branch"), row.getString("executive"));
    }

    private static Instant time(ResultSet row, String column) throws SQLException {
        LocalDateTime utc = row.getObject(column, LocalDateTime.class);
        return utc == null ? null : utc.toInstant(ZoneOffset.UTC);
    }

    private static LocalDateTime startOfDay(LocalDate indianDay) {
        return LocalDateTime.ofInstant(indianDay.atStartOfDay(INDIA).toInstant(), ZoneOffset.UTC);
    }

    private static String asText(Object value) {
        return value == null ? null : value.toString();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException notFound() {
        // The same answer for a lead that does not exist and one that belongs to someone else
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Lead not found");
    }
}
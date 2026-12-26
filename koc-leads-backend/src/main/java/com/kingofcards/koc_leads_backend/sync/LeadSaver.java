package com.kingofcards.koc_leads_backend.sync;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Saves one Supabase lead in MySQL.
 * A sync never changes converted, amount, order_id, remark, remark_updated_at or executive_id.
 */
@Component
public class LeadSaver {

    private final JdbcTemplate db;
    private final String idColumn;

    public LeadSaver(JdbcTemplate db, @Value("${supabase.id-column}") String idColumn) {
        this.db = db;
        this.idColumn = idColumn;
    }

    @Transactional
    public void save(Map<String, Object> row) {
        String sourceId = text(row.get(idColumn));
        String phone = text(row.get("phone"));
        if (sourceId == null || phone == null) {
            throw new IllegalArgumentException("the lead has no ID or no phone number");
        }

        Map<String, Object> lead = readColumns(row);
        lead.put("source_id", sourceId);
        lead.put("phone_clean", lastTenDigits(phone));
        lead.put("synced_at", LocalDateTime.now(ZoneOffset.UTC));

        Map<String, Object> saved = findSaved(sourceId, lastTenDigits(phone));
        if (saved == null) {
            chooseSheet(lead);
            insert(lead);
            return;
        }
        // The customer filled the form earlier and has spun the wheel now
        if (saved.get("prize") == null && lead.get("prize") != null) {
            moveIfNeeded(lead, (String) saved.get("lead_type"));
        }
        update(lead, saved.get("id"));
    }

    /** Saves a new lead from bulk upload. Returns false if the phone number already has a lead. */
    @Transactional
    public boolean saveUploaded(Map<String, Object> row) {
        Map<String, Object> lead = readColumns(row);
        String phoneClean = lastTenDigits((String) lead.get("phone"));
        if (first("SELECT 1 FROM leads WHERE phone_clean = ? LIMIT 1", phoneClean) != null) {
            return false;
        }
        lead.put("phone_clean", phoneClean);
        if (lead.get("created_at") == null) {
            lead.put("created_at", LocalDateTime.now(ZoneOffset.UTC));
        }
        chooseSheet(lead);
        insert(lead);
        return true;
    }

    // ---------- the 19 Supabase columns ----------

    private Map<String, Object> readColumns(Map<String, Object> row) {
        Map<String, Object> lead = new LinkedHashMap<>();
        for (String column : List.of("campaign", "phone", "fullname", "relation", "email", "source",
                "bgname", "bgphone", "budget", "pincode", "prize", "kind", "code")) {
            lead.put(column, text(row.get(column)));
        }
        lead.put("created_at", utcTime(row.get("created_at")));
        lead.put("valid_till", utcTime(row.get("valid_till")));
        lead.put("won_at", utcTime(row.get("won_at")));
        lead.put("wdate", date(row.get("wdate")));
        lead.put("qty", wholeNumber(row.get("qty")));
        String miss = text(row.get("miss"));
        lead.put("miss", miss == null ? null : Boolean.valueOf(miss));
        return lead;
    }

    // ---------- which sheet, and who works on it ----------

    private void chooseSheet(Map<String, Object> lead) {
        String prize = (String) lead.get("prize");
        String code = (String) lead.get("code");
        lead.put("agent_id", null);
        lead.put("branch_id", null);

        // Check chat first, because chat prizes can also be "10% OFF"
        if ("chat".equals(lead.get("campaign")) || (code != null && code.startsWith("SPIN-"))) {
            lead.put("lead_type", "sheet2");
            return;
        }
        if ("Additional 10% Off".equals(prize)) {
            Integer branchId = first("SELECT branch_id FROM pincodes WHERE pincode = ?", lead.get("pincode"));
            if (branchId != null) {
                lead.put("lead_type", "sheet3");
                lead.put("branch_id", branchId);
                return;
            }
        }
        lead.put("lead_type", "sheet1");
    }

    private void moveIfNeeded(Map<String, Object> lead, String oldSheet) {
        chooseSheet(lead);
        if (oldSheet.equals(lead.get("lead_type"))) {
            // Same sheet, so keep the agent or branch it already has
            lead.remove("lead_type");
            lead.remove("agent_id");
            lead.remove("branch_id");
        } else if ("sheet1".equals(lead.get("lead_type"))) {
            lead.put("agent_id", nextAgent());
        }
    }

    /** Gives Sheet 1 leads to the chat agents one by one. */
    private Integer nextAgent() {
        // FOR UPDATE makes a second lead wait, so two leads never take the same turn
        Integer last = first("SELECT last_agent_id FROM assignment_state WHERE id = 1 FOR UPDATE");
        String active = "SELECT id FROM users WHERE role = 'chat' AND gets_new_leads AND is_active ";
        Integer next = first(active + "AND id > ? ORDER BY id LIMIT 1", last == null ? 0 : last);
        if (next == null) {
            next = first(active + "ORDER BY id LIMIT 1");
        }
        if (next != null) {
            db.update("UPDATE assignment_state SET last_agent_id = ? WHERE id = 1", next);
        }
        return next;
    }

    // ---------- MySQL ----------

    private Map<String, Object> findSaved(String sourceId, String phoneClean) {
        String select = "SELECT id, lead_type, prize FROM leads WHERE ";
        List<Map<String, Object>> found = db.queryForList(select + "source_id = ?", sourceId);
        if (found.isEmpty()) {
            // Leads imported from Excel have no Supabase ID yet, so match them by phone
            found = db.queryForList(
                    select + "source_id IS NULL AND phone_clean = ? ORDER BY id LIMIT 1", phoneClean);
        }
        return found.isEmpty() ? null : found.get(0);
    }

    private void insert(Map<String, Object> lead) {
        if ("sheet1".equals(lead.get("lead_type"))) {
            lead.put("agent_id", nextAgent());
        }
        String columns = String.join(", ", lead.keySet());
        String marks = "?" + ", ?".repeat(lead.size() - 1);
        db.update("INSERT INTO leads (" + columns + ") VALUES (" + marks + ")", lead.values().toArray());
    }

    private void update(Map<String, Object> lead, Object id) {
        String changes = String.join(" = ?, ", lead.keySet()) + " = ?";
        List<Object> values = new ArrayList<>(lead.values());
        values.add(id);
        db.update("UPDATE leads SET " + changes + " WHERE id = ?", values.toArray());
    }

    private Integer first(String sql, Object... values) {
        List<Integer> found = db.queryForList(sql, Integer.class, values);
        return found.isEmpty() ? null : found.get(0);
    }

    // ---------- small helpers that clean one value ----------

    private static String text(Object value) {
        if (value == null) {
            return null;
        }
        String clean = value.toString().trim();
        return clean.isEmpty() ? null : clean;
    }

    private static String lastTenDigits(String phone) {
        String digits = phone.replaceAll("\\D", "");
        return digits.substring(Math.max(0, digits.length() - 10));
    }

    private static LocalDateTime utcTime(Object value) {
        String time = text(value);
        if (time == null) {
            return null;
        }
        try {
            return OffsetDateTime.parse(time).withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime();
        } catch (DateTimeParseException noTimeZone) {
            return LocalDateTime.parse(time); // Supabase saves these in UTC
        }
    }

    /** A date that cannot be read, such as year 20007, is left empty. */
    private static LocalDate date(Object value) {
        String day = text(value);
        if (day == null) {
            return null;
        }
        try {
            return LocalDate.parse(day.length() > 10 && day.charAt(10) == 'T' ? day.substring(0, 10) : day);
        } catch (DateTimeParseException notADate) {
            return null;
        }
    }

    private static Integer wholeNumber(Object value) {
        String number = text(value);
        if (number == null) {
            return null;
        }
        try {
            return (int) Double.parseDouble(number.replace(",", ""));
        } catch (NumberFormatException notANumber) {
            return null;
        }
    }
}
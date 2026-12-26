package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.LoginCheck;
import com.kingofcards.koc_leads_backend.auth.UserInfo;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RestController;

/** Who changed what on a lead, and when. The newest change comes first. */
@RestController
public class LeadHistoryController {

    public record Change(long id, String field, String oldValue, String newValue, String changedBy,
                         Instant changedAt) {
    }

    private final LeadService leads;
    private final JdbcTemplate db;

    public LeadHistoryController(LeadService leads, JdbcTemplate db) {
        this.leads = leads;
        this.db = db;
    }

    @GetMapping("/api/leads/{id}/history")
    public List<Change> history(@RequestAttribute(LoginCheck.USER) UserInfo user, @PathVariable("id") long id) {
        leads.get(user, id);   // stops here with "Lead not found" if this user may not see the lead
        return db.query("SELECT h.id, h.field, h.old_value, h.new_value, u.full_name, h.changed_at "
                        + "FROM lead_history h LEFT JOIN users u ON u.id = h.user_id "
                        + "WHERE h.lead_id = ? ORDER BY h.id DESC LIMIT 100",
                (row, number) -> new Change(row.getLong("id"), row.getString("field"),
                        row.getString("old_value"), row.getString("new_value"), row.getString("full_name"),
                        row.getObject("changed_at", LocalDateTime.class).toInstant(ZoneOffset.UTC)), id);
    }
}
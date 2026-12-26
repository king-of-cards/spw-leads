package com.kingofcards.koc_leads_backend.lead;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** The JSON that the lead APIs send. The names match src/types/lead.ts in React. */
public final class LeadData {

    private LeadData() {
    }

    public record LeadRow(long id, String leadType,
                          Instant createdAt, String campaign, String phone, String fullname, String relation, String email,
                          String source, LocalDate wdate, String bgname, String bgphone, Integer qty, String budget,
                          String pincode, String prize, String kind, Boolean miss, String code, Instant validTill, Instant wonAt,
                          String converted, BigDecimal amount, String orderId, String remark, Instant remarkUpdatedAt,
                          String agent, String branch, String executive) {
    }

    /** One page of leads, plus the numbers for the three tabs and the agent or branch list. */
    public record LeadPage(List<LeadRow> items, long total, int pageSize, Map<String, Long> counts,
                           List<String> owners) {
    }

    /** What the user searched for. Empty values mean no filter. */
    public record LeadFilter(String sheet, String search, String owner, String remark, String converted,
                             LocalDate from, LocalDate to, int page) {
    }
}
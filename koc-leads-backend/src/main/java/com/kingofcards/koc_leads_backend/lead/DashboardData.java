package com.kingofcards.koc_leads_backend.lead;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** The numbers on the Overview screen. The names match src/types/dashboard.ts in React. */
public record DashboardData(LocalDate from, LocalDate to, long total, long today,
                            long noRemark, long noRemarkChat, long converted, BigDecimal orderAmount, long orderLeads,
                            Map<String, Long> sheets, Received received, Map<String, Long> states, Map<String, Long> stores,
                            List<Campaign> campaigns, List<Agent> agents, List<Branch> branches) {

    public record Received(List<Point> day, List<Point> week, List<Point> month) {
    }

    public record Point(String label, long sheet1, long sheet2, long sheet3) {
    }

    public record Campaign(String name, long leads, long forty, long ten, long withRemark) {
    }

    public record Agent(String name, long assigned, long noRemark) {
    }

    public record Branch(String name, long leads, long noRemark, long orders, BigDecimal amount) {
    }
}
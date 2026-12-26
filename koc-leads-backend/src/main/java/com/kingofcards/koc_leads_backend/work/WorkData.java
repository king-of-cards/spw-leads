package com.kingofcards.koc_leads_backend.work;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The numbers on the My work and Team work screens. The names match src/types/work.ts in React. */
public final class WorkData {

    private WorkData() {
    }

    /** One person's numbers for the chosen period. "waiting" always covers all dates. */
    public record Person(int id, String name, String role, String branch, long updated, long leads,
                         long withRemark, long waiting, long orders, BigDecimal amount, Instant lastUpdate) {
    }

    /** How many different leads the person updated on one Indian day. */
    public record Day(LocalDate date, long updated) {
    }

    public record Work(Person person, List<Day> days) {
    }
}
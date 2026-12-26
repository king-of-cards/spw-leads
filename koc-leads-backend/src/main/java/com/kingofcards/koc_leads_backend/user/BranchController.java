package com.kingofcards.koc_leads_backend.user;

import com.kingofcards.koc_leads_backend.auth.AllowedRoles;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** The branch list for the Users screen. */
@RestController
public class BranchController {

    public record Branch(int id, String name) {
    }

    private final JdbcTemplate db;

    public BranchController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping("/api/branches")
    @AllowedRoles("admin")
    public List<Branch> list() {
        return db.query("SELECT id, name FROM branches WHERE is_active ORDER BY name",
                (row, number) -> new Branch(row.getInt("id"), row.getString("name")));
    }
}
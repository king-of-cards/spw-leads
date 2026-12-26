package com.kingofcards.koc_leads_backend.user;

import com.kingofcards.koc_leads_backend.user.UserData.NewUser;
import com.kingofcards.koc_leads_backend.user.UserData.UserChanges;
import com.kingofcards.koc_leads_backend.user.UserData.UserRow;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Lets the admin add and manage chat agents and store executives. */
@Service
public class UserService {

    private static final String SELECT = "SELECT u.id, u.username, u.full_name, u.role, u.branch_id, "
            + "b.name AS branch, u.gets_new_leads, u.is_active, u.password_hash <> '!' AS has_password "
            + "FROM users u LEFT JOIN branches b ON b.id = u.branch_id ";

    private final JdbcTemplate db;
    private final PasswordEncoder passwordEncoder;

    public UserService(JdbcTemplate db, PasswordEncoder passwordEncoder) {
        this.db = db;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserRow> list() {
        return find("ORDER BY u.role, u.username");
    }

    public UserRow create(NewUser user) {
        String username = user.username() == null ? "" : user.username().trim().toLowerCase();
        if (!username.matches("[a-z0-9._-]{3,50}")) {
            throw bad("Username must have 3 to 50 letters or numbers, without spaces");
        }
        if (isBlank(user.fullName())) {
            throw bad("Enter the full name");
        }
        boolean store = "store".equals(user.role());
        if (!store && !"chat".equals(user.role())) {
            throw bad("Role must be chat or store");
        }
        if (store) {
            checkBranch(user.branchId());
        }
        checkPassword(user.password());

        boolean getsNewLeads = !store && !Boolean.FALSE.equals(user.getsNewLeads());
        try {
            db.update("INSERT INTO users (username, full_name, password_hash, role, branch_id, gets_new_leads) "
                            + "VALUES (?, ?, ?, ?, ?, ?)",
                    username, user.fullName().trim(), passwordEncoder.encode(user.password()), user.role(),
                    store ? user.branchId() : null, getsNewLeads);
        } catch (DuplicateKeyException taken) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already used");
        }
        return find("WHERE u.username = ?", username).get(0);
    }

    public UserRow change(int id, UserChanges changes) {
        UserRow user = get(id);
        if ("admin".equals(user.role())) {
            throw bad("The admin account cannot be changed here");
        }
        boolean store = "store".equals(user.role());
        Integer branchId = user.branchId();
        if (store && changes.branchId() != null) {
            checkBranch(changes.branchId());
            branchId = changes.branchId();
        }
        String fullName = isBlank(changes.fullName()) ? user.fullName() : changes.fullName().trim();
        boolean getsNewLeads = !store
                && (changes.getsNewLeads() == null ? user.getsNewLeads() : changes.getsNewLeads());
        boolean active = changes.active() == null ? user.active() : changes.active();

        db.update("UPDATE users SET full_name = ?, branch_id = ?, gets_new_leads = ?, is_active = ? WHERE id = ?",
                fullName, branchId, getsNewLeads, active, id);
        if (!active) {
            logOutEverywhere(id);
        }
        return get(id);
    }

    public void resetPassword(int id, String password) {
        get(id);
        checkPassword(password);
        db.update("UPDATE users SET password_hash = ?, failed_logins = 0, locked_until = NULL WHERE id = ?",
                passwordEncoder.encode(password), id);
        logOutEverywhere(id);
    }

    private void logOutEverywhere(int id) {
        db.update("DELETE FROM login_sessions WHERE user_id = ?", id);
    }

    private UserRow get(int id) {
        List<UserRow> found = find("WHERE u.id = ?", id);
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        return found.get(0);
    }

    private List<UserRow> find(String where, Object... values) {
        return db.query(SELECT + where,
                (row, number) -> new UserRow(row.getInt("id"), row.getString("username"),
                        row.getString("full_name"), row.getString("role"),
                        row.getObject("branch_id", Integer.class), row.getString("branch"),
                        row.getBoolean("gets_new_leads"), row.getBoolean("is_active"),
                        row.getBoolean("has_password")),
                values);
    }

    private void checkBranch(Integer branchId) {
        Integer found = branchId == null ? 0 : db.queryForObject(
                "SELECT COUNT(*) FROM branches WHERE id = ? AND is_active", Integer.class, branchId);
        if (found == null || found == 0) {
            throw bad("Choose a branch for the store executive");
        }
    }

    private static void checkPassword(String password) {
        if (isBlank(password) || password.length() < 8
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw bad("Password must have 8 to 72 characters");
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
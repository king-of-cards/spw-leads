package com.kingofcards.koc_leads_backend.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Checks passwords and remembers who is logged in. */
@Service
public class AuthService {

    static final int SESSION_HOURS = 12;
    private static final int MAX_WRONG_TRIES = 5;
    private static final int BLOCK_MINUTES = 15;

    private final JdbcTemplate db;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();
    private final String unusedHash;

    public AuthService(JdbcTemplate db, PasswordEncoder passwordEncoder) {
        this.db = db;
        this.passwordEncoder = passwordEncoder;
        this.unusedHash = passwordEncoder.encode("no user has this password");
    }

    private record Account(int id, String passwordHash, String role, boolean active, boolean blocked) {
    }

    /** Checks the login and returns a new token for the cookie. */
    public String login(LoginRequest request) {
        if (isBlank(request.username()) || isBlank(request.password()) || isBlank(request.portal())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter your username and password");
        }

        List<Account> found = db.query(
                "SELECT id, password_hash, role, is_active, "
                        + "COALESCE(locked_until > UTC_TIMESTAMP(), FALSE) AS blocked "
                        + "FROM users WHERE username = ?",
                (row, number) -> new Account(row.getInt("id"), row.getString("password_hash"),
                        row.getString("role"), row.getBoolean("is_active"), row.getBoolean("blocked")),
                request.username().trim());
        Account account = found.isEmpty() ? null : found.get(0);

        if (account != null && account.blocked()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many wrong tries. Try again after " + BLOCK_MINUTES + " minutes");
        }
        if (!passwordIsRight(account, request.password())) {
            if (account != null) {
                countWrongTry(account.id());
            }
            // The same message for both, so nobody can find out which usernames exist
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong username or password");
        }
        if (!account.active()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is turned off. Ask the admin");
        }
        if (!account.role().equals(request.portal())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your login page");
        }

        db.update("UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP() "
                + "WHERE id = ?", account.id());
        db.update("DELETE FROM login_sessions WHERE expires_at < UTC_TIMESTAMP()");

        String token = newToken();
        db.update("INSERT INTO login_sessions (token_hash, user_id, expires_at) "
                + "VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? HOUR)", sha256(token), account.id(), SESSION_HOURS);
        return token;
    }

    /** Finds the user for this cookie. Returns null if they are not logged in or were turned off. */
    public UserInfo findUser(String token) {
        if (isBlank(token)) {
            return null;
        }
        List<UserInfo> found = db.query(
                "SELECT u.id, u.username, u.full_name, u.role, u.branch_id, b.name AS branch "
                        + "FROM login_sessions s "
                        + "JOIN users u ON u.id = s.user_id "
                        + "LEFT JOIN branches b ON b.id = u.branch_id "
                        + "WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.is_active",
                (row, number) -> new UserInfo(row.getInt("id"), row.getString("username"),
                        row.getString("full_name"), row.getString("role"),
                        row.getObject("branch_id", Integer.class), row.getString("branch")),
                sha256(token));
        return found.isEmpty() ? null : found.get(0);
    }

    public void logout(String token) {
        if (!isBlank(token)) {
            db.update("DELETE FROM login_sessions WHERE token_hash = ?", sha256(token));
        }
    }

    private boolean passwordIsRight(Account account, String password) {
        // Users without a password have "!" saved, so they can never log in
        boolean hasPassword = account != null && account.passwordHash().startsWith("$2");
        // BCrypt reads only 72 bytes, so no saved password is longer than that
        boolean lengthIsFine = password.getBytes(StandardCharsets.UTF_8).length <= 72;
        // Always do the slow check, so a wrong username takes as long as a wrong password
        boolean matches = passwordEncoder.matches(lengthIsFine ? password : "",
                hasPassword ? account.passwordHash() : unusedHash);
        return hasPassword && lengthIsFine && matches;
    }

    private void countWrongTry(int userId) {
        // locked_until is set first, because MySQL changes the columns from left to right
        db.update("UPDATE users SET "
                + "locked_until = IF(failed_logins + 1 >= ?, UTC_TIMESTAMP() + INTERVAL ? MINUTE, locked_until), "
                + "failed_logins = IF(failed_logins + 1 >= ?, 0, failed_logins + 1) "
                + "WHERE id = ?", MAX_WRONG_TRIES, BLOCK_MINUTES, MAX_WRONG_TRIES, userId);
    }

    private String newToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256(String token) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
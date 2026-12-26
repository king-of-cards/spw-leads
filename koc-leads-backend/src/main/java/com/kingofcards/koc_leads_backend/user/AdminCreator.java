package com.kingofcards.koc_leads_backend.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the first admin when the app starts, if ADMIN_PASSWORD is set in .env. */
@Component
public class AdminCreator implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminCreator.class);

    private final JdbcTemplate db;
    private final PasswordEncoder passwordEncoder;
    private final String password;

    public AdminCreator(JdbcTemplate db, PasswordEncoder passwordEncoder,
                        @Value("${ADMIN_PASSWORD:}") String password) {
        this.db = db;
        this.passwordEncoder = passwordEncoder;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (password.isBlank()) {
            return;
        }
        Integer found = db.queryForObject(
                "SELECT COUNT(*) FROM users WHERE username = 'admin'", Integer.class);
        if (found != null && found > 0) {
            log.info("Admin already exists. Nothing changed. Remove ADMIN_PASSWORD from .env");
            return;
        }
        if (password.length() < 10) {
            log.warn("Admin not created. ADMIN_PASSWORD must have at least 10 characters");
            return;
        }
        db.update("INSERT INTO users (username, full_name, password_hash, role) VALUES ('admin', 'Admin', ?, 'admin')",
                passwordEncoder.encode(password));
        log.info("Admin created. Now remove ADMIN_PASSWORD from .env");
    }
}
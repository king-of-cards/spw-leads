-- Patch 4: keeps login sessions, and blocks an account after too many wrong passwords.

CREATE TABLE login_sessions (
                                token_hash CHAR(64) PRIMARY KEY,             -- scrambled copy of the cookie, never the cookie itself
                                user_id    INT NOT NULL,
                                expires_at DATETIME NOT NULL,
                                created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
                                FOREIGN KEY (user_id) REFERENCES users(id),
                                INDEX idx_expires (expires_at)
);

ALTER TABLE users
    ADD COLUMN failed_logins INT NOT NULL DEFAULT 0,
  ADD COLUMN locked_until DATETIME NULL;
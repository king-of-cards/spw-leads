-- Patch 1: creates the 9 tables, then adds the 12 branches.
-- Flyway runs this file by itself when the backend starts. Do not run it by hand.
-- Never edit this file after it has run. Make a new patch file instead.

-- 1. The stores
CREATE TABLE branches (
                          id         INT AUTO_INCREMENT PRIMARY KEY,
                          name       VARCHAR(100) NOT NULL UNIQUE,
                          city       VARCHAR(100) NOT NULL,
                          is_active  BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2. Everyone who logs in
CREATE TABLE users (
                       id             INT AUTO_INCREMENT PRIMARY KEY,
                       username       VARCHAR(100) NOT NULL UNIQUE,
                       full_name      VARCHAR(150) NOT NULL,
                       password_hash  VARCHAR(255) NOT NULL,          -- '!' means no password set yet, so login must fail
                       role           ENUM('admin','chat','store') NOT NULL,
                       branch_id      INT NULL,                       -- needed for store users
                       gets_new_leads BOOLEAN NOT NULL DEFAULT FALSE, -- chat agents who receive Sheet 1 leads in turn
                       is_active      BOOLEAN NOT NULL DEFAULT TRUE,
                       created_at     DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
                       FOREIGN KEY (branch_id) REFERENCES branches(id),
                       CONSTRAINT store_user_needs_branch CHECK (role <> 'store' OR branch_id IS NOT NULL)
);

-- 3. Which store serves which pincode
CREATE TABLE pincodes (
                          pincode     VARCHAR(10) PRIMARY KEY,
                          city_region VARCHAR(100) NOT NULL,
                          branch_id   INT NOT NULL,
                          approx_km   DECIMAL(6,1) NULL,
                          note        VARCHAR(255) NULL,
                          FOREIGN KEY (branch_id) REFERENCES branches(id)
);

-- 4. All leads. lead_type says which sheet the lead belongs to.
--    All DATETIME values are saved in UTC. Show them in IST in the app.
CREATE TABLE leads (
                       id          BIGINT AUTO_INCREMENT PRIMARY KEY,
                       source_id   VARCHAR(64) NULL UNIQUE,           -- the lead's ID in Supabase
                       lead_type   ENUM('sheet1','sheet2','sheet3') NOT NULL,

    -- the 19 columns that come from Supabase
                       created_at  DATETIME(6) NOT NULL,
                       campaign    VARCHAR(50) NULL,
                       phone       VARCHAR(20) NOT NULL,
                       fullname    VARCHAR(200) NULL,
                       relation    VARCHAR(50) NULL,
                       email       VARCHAR(255) NULL,
                       source      VARCHAR(100) NULL,
                       wdate       DATE NULL,
                       bgname      VARCHAR(200) NULL,
                       bgphone     VARCHAR(20) NULL,
                       qty         INT NULL,
                       budget      VARCHAR(50) NULL,
                       pincode     VARCHAR(20) NULL,
                       prize       VARCHAR(100) NULL,
                       kind        VARCHAR(50) NULL,
                       miss        BOOLEAN NULL,
                       code        VARCHAR(50) NULL,
                       valid_till  DATETIME(6) NULL,
                       won_at      DATETIME(6) NULL,

    -- the extra columns your team fills in
                       converted         ENUM('yes','no','already converted') NULL,
                       amount            DECIMAL(12,2) NULL,
                       order_id          VARCHAR(100) NULL,
                       remark            TEXT NULL,
                       remark_updated_at DATETIME NULL,
                       agent_id          INT NULL,                    -- Sheet 1
                       branch_id         INT NULL,                    -- Sheet 3
                       executive_id      INT NULL,                    -- Sheet 3

                       phone_clean VARCHAR(20) NOT NULL,              -- last 10 digits, used for search and bulk upload
                       synced_at   DATETIME NULL,

                       FOREIGN KEY (agent_id) REFERENCES users(id),
                       FOREIGN KEY (branch_id) REFERENCES branches(id),
                       FOREIGN KEY (executive_id) REFERENCES users(id),
                       INDEX idx_phone (phone_clean),
                       INDEX idx_type_date (lead_type, created_at),
                       INDEX idx_agent_date (agent_id, created_at),
                       INDEX idx_branch_date (branch_id, created_at)
);

-- 5. Every change made in the app
CREATE TABLE lead_history (
                              id         BIGINT AUTO_INCREMENT PRIMARY KEY,
                              lead_id    BIGINT NOT NULL,
                              user_id    INT NULL,
                              field      VARCHAR(50) NOT NULL,
                              old_value  TEXT NULL,
                              new_value  TEXT NULL,
                              changed_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
                              FOREIGN KEY (lead_id) REFERENCES leads(id),
                              FOREIGN KEY (user_id) REFERENCES users(id),
                              INDEX idx_lead_time (lead_id, changed_at)
);

-- 6. Which agent got the last Sheet 1 lead (always one row)
CREATE TABLE assignment_state (
                                  id            INT PRIMARY KEY,
                                  last_agent_id INT NULL,
                                  FOREIGN KEY (last_agent_id) REFERENCES users(id)
);
INSERT INTO assignment_state (id, last_agent_id) VALUES (1, NULL);

-- 7. Each bulk upload
CREATE TABLE upload_batches (
                                id          BIGINT AUTO_INCREMENT PRIMARY KEY,
                                user_id     INT NOT NULL,
                                file_name   VARCHAR(255) NOT NULL,
                                upload_type ENUM('new_leads','update_sheet1','update_sheet2','update_sheet3') NOT NULL,
                                total_rows  INT NOT NULL DEFAULT 0,
                                saved_rows  INT NOT NULL DEFAULT 0,
                                error_rows  INT NOT NULL DEFAULT 0,
                                created_at  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
                                FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 8. Rows that failed in an upload
CREATE TABLE upload_errors (
                               id         BIGINT AUTO_INCREMENT PRIMARY KEY,
                               batch_id   BIGINT NOT NULL,
                               `row_number` INT NOT NULL,
                               reason     VARCHAR(255) NOT NULL,
                               row_data   JSON NULL,
                               FOREIGN KEY (batch_id) REFERENCES upload_batches(id)
);

-- 9. Result of each Supabase sync
CREATE TABLE sync_log (
                          id            BIGINT AUTO_INCREMENT PRIMARY KEY,
                          method        ENUM('webhook','check','first_load') NOT NULL,
                          rows_received INT NOT NULL DEFAULT 0,
                          rows_saved    INT NOT NULL DEFAULT 0,
                          error         TEXT NULL,
                          created_at    DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
                          INDEX idx_created (created_at)
);

INSERT INTO branches (id, name, city) VALUES
                                          (1, 'Banjara Hills', 'Hyderabad'),
                                          (2, 'Bommasandra', 'Bangalore'),
                                          (3, 'Chamarajpet', 'Bangalore'),
                                          (4, 'Chitradurga', 'Chitradurga'),
                                          (5, 'HSR Layout', 'Bangalore'),
                                          (6, 'Hoodi', 'Bangalore'),
                                          (7, 'Hubballi', 'Hubballi'),
                                          (8, 'Jayanagar', 'Bangalore'),
                                          (9, 'Kondapur', 'Hyderabad'),
                                          (10, 'Mysore', 'Mysore'),
                                          (11, 'Sahakar Nagar', 'Bangalore'),
                                          (12, 'Visakhapatnam', 'Visakhapatnam');
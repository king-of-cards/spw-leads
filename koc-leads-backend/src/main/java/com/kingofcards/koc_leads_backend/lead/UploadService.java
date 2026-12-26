package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.lead.TableReader.Line;
import com.kingofcards.koc_leads_backend.lead.UploadData.PastUpload;
import com.kingofcards.koc_leads_backend.lead.UploadData.RowError;
import com.kingofcards.koc_leads_backend.lead.UploadData.UploadResult;
import com.kingofcards.koc_leads_backend.sync.LeadSaver;
import java.io.IOException;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Bulk upload: reads the file, checks every row, and saves the good ones when the user confirms. */
@Service
public class UploadService {

    private static final Logger log = LoggerFactory.getLogger(UploadService.class);
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final int MAX_ROWS = 5000;
    private static final String NEW_LEADS = "new_leads";

    private static final List<String> NEW_LEAD_COLUMNS = List.of("phone", "fullname", "pincode", "prize",
            "campaign", "relation", "email", "source", "wdate", "bgname", "bgphone", "qty", "budget", "kind",
            "code", "created_at");
    private static final Map<String, Integer> LONGEST = Map.ofEntries(Map.entry("phone", 20),
            Map.entry("fullname", 200), Map.entry("pincode", 20), Map.entry("prize", 100),
            Map.entry("campaign", 50), Map.entry("relation", 50), Map.entry("email", 255),
            Map.entry("source", 100), Map.entry("bgname", 200), Map.entry("bgphone", 20),
            Map.entry("budget", 50), Map.entry("kind", 50), Map.entry("code", 50));

    private static final List<DateTimeFormatter> DAYS = List.of(format("uuuu-M-d"), format("d/M/uuuu"),
            format("d-M-uuuu"), format("d-MMM-uuuu"), format("d MMM uuuu"));
    private static final List<DateTimeFormatter> TIMES = List.of(format("d-MMM-uuuu h:mm:ss a"),
            format("d-MMM-uuuu h:mm a"), format("uuuu-M-d H:mm:ss"), format("d/M/uuuu H:mm"));

    private final JdbcTemplate db;
    private final LeadService leads;
    private final LeadSaver saver;

    public UploadService(JdbcTemplate db, LeadService leads, LeadSaver saver) {
        this.db = db;
        this.leads = leads;
        this.saver = saver;
    }

    /** A row that passed the checks. leadId is empty for a new lead. */
    private record GoodRow(int number, Long leadId, Map<String, Object> values) {
    }

    /** Preview and confirm run the same checks. Only confirm saves. */
    public UploadResult run(UserInfo user, String type, String fileName, byte[] file, boolean save) {
        checkType(user, type);
        List<Line> lines = readFile(fileName, file);
        List<String> headers = lines.get(0).cells().stream()
                .map(header -> header.trim().toLowerCase().replaceAll("\\s+", "_")).toList();
        List<Line> rows = lines.subList(1, lines.size());

        List<String> allowed = columnsOf(type);
        List<String> needed = type.equals(NEW_LEADS) ? List.of("phone", "fullname", "pincode") : List.of("phone");
        for (String column : needed) {
            if (!headers.contains(column)) {
                throw bad("The column " + column + " is missing. Download the template to see the columns");
            }
        }
        if (rows.isEmpty()) {
            throw bad("The file has no rows below the headers");
        }
        if (rows.size() > MAX_ROWS) {
            throw bad("The file has more than " + MAX_ROWS + " rows. Split it into smaller files");
        }

        List<RowError> errors = new ArrayList<>();
        List<GoodRow> good = check(user, type, headers, allowed, rows, errors);
        int goodRows = good.size();
        int saved = 0;
        Long batchId = null;
        if (save) {
            for (GoodRow row : good) {
                String problem = saveRow(user, row);
                if (problem == null) {
                    saved++;
                } else {
                    errors.add(new RowError(row.number(), problem));
                }
            }
            goodRows = saved;
            errors.sort(Comparator.comparingInt(RowError::rowNumber));
            batchId = remember(user, type, fileName, rows.size(), saved, errors);
        }
        List<String> ignored = headers.stream().filter(h -> !h.isEmpty() && !allowed.contains(h)).toList();
        return new UploadResult(batchId, fileName, type, rows.size(), goodRows, saved, errors, ignored);
    }

    // ---------- checking ----------

    private List<GoodRow> check(UserInfo user, String type, List<String> headers, List<String> allowed,
                                List<Line> rows, List<RowError> errors) {
        Set<String> phones = new HashSet<>();
        rows.forEach(row -> phones.add(phoneKey(row.cell(headers.indexOf("phone")))));
        boolean isNew = type.equals(NEW_LEADS);
        String sheet = type.replace("update_", "");
        Map<String, List<Long>> found = isNew ? findAnywhere(phones) : leads.findByPhone(user, sheet, phones);

        List<GoodRow> good = new ArrayList<>();
        Map<String, Integer> seen = new HashMap<>();
        for (Line row : rows) {
            try {
                Map<String, Object> values = new LinkedHashMap<>();
                for (int i = 0; i < headers.size(); i++) {
                    // An empty cell means no change, so it never erases a saved value
                    if (allowed.contains(headers.get(i)) && !row.cell(i).isEmpty()) {
                        values.put(headers.get(i), row.cell(i));
                    }
                }
                String phone = checkPhone((String) values.get("phone"));
                Integer earlier = seen.putIfAbsent(phone, row.number());
                if (earlier != null) {
                    throw bad("The same phone number is also in row " + earlier);
                }
                List<Long> ids = found.getOrDefault(phone, List.of());
                if (isNew) {
                    if (!ids.isEmpty()) {
                        throw bad("This phone number already has a lead");
                    }
                    good.add(new GoodRow(row.number(), null, checkNewLead(values)));
                } else {
                    if (ids.isEmpty()) {
                        throw bad("No lead with this phone number in your " + sheet.replace("sheet", "Sheet ") + " leads");
                    }
                    if (ids.size() > 1) {
                        throw bad("More than one lead has this phone number. Update it in the app");
                    }
                    values.remove("phone");
                    if (values.isEmpty()) {
                        throw bad("Nothing to update in this row");
                    }
                    LeadService.clean(sheet, values);
                    good.add(new GoodRow(row.number(), ids.get(0), values));
                }
            } catch (ResponseStatusException problem) {
                errors.add(new RowError(row.number(), problem.getReason()));
            }
        }
        return good;
    }

    private static Map<String, Object> checkNewLead(Map<String, Object> values) {
        if (!values.containsKey("fullname")) {
            throw bad("Full name is empty");
        }
        String country = (String) values.getOrDefault("source", "India");
        String pincode = (String) values.getOrDefault("pincode", "");
        if (country.equalsIgnoreCase("India") && !pincode.matches("[1-9]\\d{5}")) {
            throw bad("Pincode must have 6 digits");
        }
        LONGEST.forEach((column, longest) -> {
            if (values.get(column) instanceof String text && text.length() > longest) {
                throw bad(column + " is too long");
            }
        });
        if (values.get("qty") instanceof String qty && !qty.replace(",", "").matches("\\d{1,9}")) {
            throw bad("Quantity must be a whole number");
        }
        if (values.get("wdate") instanceof String day) {
            values.put("wdate", readDay(day).toString());
        }
        if (values.get("created_at") instanceof String time) {
            values.put("created_at", readTime(time).toString());
        }
        values.putIfAbsent("source", "India");
        values.putIfAbsent("campaign", "bulk upload");
        return values;
    }

    private static String checkPhone(String phone) {
        if (phone == null) {
            throw bad("Phone number is empty");
        }
        String digits = phone.replaceAll("\\D", "");
        if (!phone.matches("[\\d\\s+()-]+") || digits.length() < 10 || digits.length() > 15) {
            throw bad("Phone number is not valid");
        }
        return phoneKey(phone);
    }

    private static String phoneKey(String phone) {
        String digits = phone.replaceAll("\\D", "");
        return digits.substring(Math.max(0, digits.length() - 10));
    }

    private Map<String, List<Long>> findAnywhere(Set<String> phones) {
        Map<String, List<Long>> found = new HashMap<>();
        List<String> all = List.copyOf(phones);
        for (int start = 0; start < all.size(); start += 500) {
            List<String> part = all.subList(start, Math.min(all.size(), start + 500));
            db.query("SELECT id, phone_clean FROM leads WHERE phone_clean IN (?" + ", ?".repeat(part.size() - 1) + ")",
                    row -> {
                        found.put(row.getString("phone_clean"), List.of(row.getLong("id")));
                    }, part.toArray());
        }
        return found;
    }

    // ---------- dates ----------

    private static LocalDate readDay(String text) {
        if (text.matches("\\d{5}(\\.\\d+)?")) {
            return excelTime(text).toLocalDate();
        }
        for (DateTimeFormatter style : DAYS) {
            try {
                return LocalDate.parse(text, style);
            } catch (DateTimeParseException tryNext) {
                // go on with the next style
            }
        }
        throw bad("Wedding date is not valid. Write it like 25-12-2026");
    }

    private static OffsetDateTime readTime(String text) {
        try {
            return OffsetDateTime.parse(text);
        } catch (DateTimeParseException notThisStyle) {
            // go on below
        }
        LocalDateTime time = null;
        String clean = text.replaceAll("(?i)\\s*IST$", "").replaceAll("\\s+", " ");
        if (clean.matches("\\d{5}(\\.\\d+)?")) {
            time = excelTime(clean);
        }
        for (DateTimeFormatter style : TIMES) {
            if (time == null) {
                try {
                    time = LocalDateTime.parse(clean, style);
                } catch (DateTimeParseException tryNext) {
                    // go on with the next style
                }
            }
        }
        if (time == null) {
            throw bad("created_at is not valid. Write it like 23-Dec-2026 12:45 PM");
        }
        return time.atZone(INDIA).toOffsetDateTime().withOffsetSameInstant(ZoneOffset.UTC);
    }

    /** Excel saves a date as the number of days since 30 December 1899. */
    private static LocalDateTime excelTime(String days) {
        return LocalDateTime.of(1899, 12, 30, 0, 0).plusSeconds(Math.round(Double.parseDouble(days) * 86_400));
    }

    private static DateTimeFormatter format(String pattern) {
        return new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern(pattern)
                .toFormatter(Locale.ENGLISH).withResolverStyle(ResolverStyle.STRICT);
    }

    // ---------- saving ----------

    /** Saves one row. Returns the reason if it cannot be saved. */
    private String saveRow(UserInfo user, GoodRow row) {
        try {
            if (row.leadId() != null) {
                leads.update(user, row.leadId(), row.values());
                return null;
            }
            return saver.saveUploaded(row.values()) ? null : "This phone number already has a lead";
        } catch (ResponseStatusException problem) {
            return problem.getReason();
        } catch (RuntimeException problem) {
            log.error("Bulk upload could not save row {}", row.number(), problem);
            return "Could not be saved. Try this row again";
        }
    }

    private Long remember(UserInfo user, String type, String fileName, int total, int saved, List<RowError> errors) {
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        String shortName = fileName.substring(Math.max(0, fileName.length() - 255));
        db.update(connection -> {
            PreparedStatement insert = connection.prepareStatement("INSERT INTO upload_batches "
                            + "(user_id, file_name, upload_type, total_rows, saved_rows, error_rows) VALUES (?, ?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            insert.setInt(1, user.id());
            insert.setString(2, shortName);
            insert.setString(3, type);
            insert.setInt(4, total);
            insert.setInt(5, saved);
            insert.setInt(6, errors.size());
            return insert;
        }, key);
        long batchId = key.getKey().longValue();
        db.batchUpdate("INSERT INTO upload_errors (batch_id, `row_number`, reason) VALUES (?, ?, ?)",
                errors.stream().map(e -> new Object[] {batchId, e.rowNumber(), e.reason()}).toList());
        return batchId;
    }

    // ---------- templates and past uploads ----------

    public byte[] template(UserInfo user, String type) throws IOException {
        checkType(user, type);
        return ExcelFile.make(type, columnsOf(type), List.of());
    }

    public List<PastUpload> past(UserInfo user) {
        boolean admin = user.role().equals("admin");
        return db.query("SELECT b.*, u.full_name FROM upload_batches b JOIN users u ON u.id = b.user_id "
                        + (admin ? "" : "WHERE b.user_id = ? ") + "ORDER BY b.id DESC LIMIT 50",
                (row, number) -> new PastUpload(row.getLong("id"), row.getString("file_name"),
                        row.getString("upload_type"), row.getInt("total_rows"), row.getInt("saved_rows"),
                        row.getInt("error_rows"), row.getString("full_name"),
                        row.getObject("created_at", LocalDateTime.class).toInstant(ZoneOffset.UTC)),
                admin ? new Object[0] : new Object[] {user.id()});
    }

    /** Who can upload what. Returns the type if it is allowed. */
    String checkType(UserInfo user, String type) {
        List<String> allowed = switch (user.role()) {
            case "admin" -> List.of(NEW_LEADS, "update_sheet1", "update_sheet2", "update_sheet3");
            case "chat" -> List.of("update_sheet1", "update_sheet2");
            case "store" -> List.of("update_sheet3");
            default -> List.of();
        };
        if (!allowed.contains(type)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot use this upload type");
        }
        return type;
    }

    private static List<String> columnsOf(String type) {
        if (type.equals(NEW_LEADS)) {
            return NEW_LEAD_COLUMNS;
        }
        List<String> columns = new ArrayList<>(List.of("phone"));
        columns.addAll(LeadService.fieldsOf(type.replace("update_", "")));
        return columns;
    }

    private static List<Line> readFile(String fileName, byte[] file) {
        try {
            List<Line> lines = TableReader.read(fileName, file);
            if (lines.isEmpty()) {
                throw bad("The file is empty");
            }
            return lines;
        } catch (IOException problem) {
            throw bad(problem.getMessage());
        }
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
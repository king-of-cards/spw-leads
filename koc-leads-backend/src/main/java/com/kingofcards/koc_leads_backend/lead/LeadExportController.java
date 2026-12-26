package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.AllowedRoles;
import com.kingofcards.koc_leads_backend.auth.LoginCheck;
import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadFilter;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadRow;
import java.io.IOException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Downloads the filtered leads as Excel, with the same column names as the Google Sheet. */
@RestController
public class LeadExportController {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final LeadService leads;

    public LeadExportController(LeadService leads) {
        this.leads = leads;
    }

    @GetMapping("/api/leads/export")
    @AllowedRoles("admin")
    public ResponseEntity<byte[]> export(
            @RequestAttribute(LoginCheck.USER) UserInfo user,
            @RequestParam(name = "sheet") String sheet,
            @RequestParam(name = "search", defaultValue = "") String search,
            @RequestParam(name = "owner", defaultValue = "") String owner,
            @RequestParam(name = "remark", defaultValue = "") String remark,
            @RequestParam(name = "converted", defaultValue = "") String converted,
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) throws IOException {
        List<LeadRow> rows = leads.listForExport(user,
                new LeadFilter(sheet, search, owner, remark, converted, from, to, 1));
        String fileName = sheet + "-leads-" + LocalDate.now(INDIA) + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .body(makeExcel(sheet, rows));
    }

    private static Map<String, Function<LeadRow, Object>> columnsOf(String sheet) {
        Map<String, Function<LeadRow, Object>> columns = new LinkedHashMap<>();
        columns.put("created_at", LeadRow::createdAt);
        columns.put("campaign", LeadRow::campaign);
        columns.put("phone", LeadRow::phone);
        columns.put("fullname", LeadRow::fullname);
        columns.put("relation", LeadRow::relation);
        columns.put("email", LeadRow::email);
        columns.put("source", LeadRow::source);
        columns.put("wdate", LeadRow::wdate);
        columns.put("bgname", LeadRow::bgname);
        columns.put("bgphone", LeadRow::bgphone);
        columns.put("qty", LeadRow::qty);
        columns.put("budget", LeadRow::budget);
        columns.put("pincode", LeadRow::pincode);
        columns.put("prize", LeadRow::prize);
        columns.put("kind", LeadRow::kind);
        columns.put("miss", LeadRow::miss);
        columns.put("code", LeadRow::code);
        columns.put("valid_till", LeadRow::validTill);
        columns.put("won_at", LeadRow::wonAt);
        if (sheet.equals("sheet3")) {
            columns.put("Branch", LeadRow::branch);
            columns.put("Executive name", LeadRow::executive);
        } else {
            columns.put("Converted", LeadRow::converted);
        }
        columns.put("Amount", LeadRow::amount);
        if (sheet.equals("sheet1")) {
            columns.put("Agent", LeadRow::agent);
        }
        columns.put("Order ID", LeadRow::orderId);
        columns.put("Remark", LeadRow::remark);
        columns.put("Remark Updated At", LeadRow::remarkUpdatedAt);
        return columns;
    }

    private static byte[] makeExcel(String sheet, List<LeadRow> leads) throws IOException {
        Map<String, Function<LeadRow, Object>> columns = columnsOf(sheet);
        List<List<Object>> rows = new ArrayList<>();
        for (LeadRow lead : leads) {
            List<Object> row = new ArrayList<>();
            columns.values().forEach(column -> row.add(column.apply(lead)));
            rows.add(row);
        }
        return ExcelFile.make(sheet, List.copyOf(columns.keySet()), rows);
    }
}
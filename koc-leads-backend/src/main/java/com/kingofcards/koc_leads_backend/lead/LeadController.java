package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.LoginCheck;
import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadFilter;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadPage;
import com.kingofcards.koc_leads_backend.lead.LeadData.LeadRow;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/leads")
public class LeadController {

    private final LeadService leads;

    public LeadController(LeadService leads) {
        this.leads = leads;
    }

    @GetMapping
    public LeadPage list(
            @RequestAttribute(LoginCheck.USER) UserInfo user,
            @RequestParam(name = "sheet") String sheet,
            @RequestParam(name = "search", defaultValue = "") String search,
            @RequestParam(name = "owner", defaultValue = "") String owner,
            @RequestParam(name = "remark", defaultValue = "") String remark,
            @RequestParam(name = "converted", defaultValue = "") String converted,
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "page", defaultValue = "1") int page) {
        return leads.list(user, new LeadFilter(sheet, search, owner, remark, converted, from, to, page));
    }

    @GetMapping("/{id}")
    public LeadRow get(@RequestAttribute(LoginCheck.USER) UserInfo user, @PathVariable("id") long id) {
        return leads.get(user, id);
    }

    @PatchMapping("/{id}")
    public LeadRow update(@RequestAttribute(LoginCheck.USER) UserInfo user, @PathVariable("id") long id,
                          @RequestBody Map<String, Object> changes) {
        return leads.update(user, id, changes);
    }
}
package com.kingofcards.koc_leads_backend.lead;

import com.kingofcards.koc_leads_backend.auth.LoginCheck;
import com.kingofcards.koc_leads_backend.auth.UserInfo;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DashboardController {

    private final DashboardService dashboard;

    public DashboardController(DashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @GetMapping("/api/dashboard")
    public DashboardData get(@RequestAttribute(LoginCheck.USER) UserInfo user) {
        return dashboard.get(user);
    }
}
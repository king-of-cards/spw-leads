package com.kingofcards.koc_leads_backend.work;

import com.kingofcards.koc_leads_backend.auth.AllowedRoles;
import com.kingofcards.koc_leads_backend.auth.LoginCheck;
import com.kingofcards.koc_leads_backend.auth.UserInfo;
import com.kingofcards.koc_leads_backend.work.WorkData.Person;
import com.kingofcards.koc_leads_backend.work.WorkData.Work;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/work")
public class WorkController {

    private final WorkService work;

    public WorkController(WorkService work) {
        this.work = work;
    }

    /** Chat agents and store executives see only their own numbers. */
    @GetMapping
    @AllowedRoles({"chat", "store"})
    public Work mine(@RequestAttribute(LoginCheck.USER) UserInfo user,
                     @RequestParam(name = "days", defaultValue = "30") int days) {
        return work.one(user.id(), days);
    }

    @GetMapping("/team")
    @AllowedRoles("admin")
    public List<Person> team(@RequestParam(name = "days", defaultValue = "30") int days) {
        return work.team(days);
    }

    @GetMapping("/{id}")
    @AllowedRoles("admin")
    public Work one(@PathVariable("id") int id, @RequestParam(name = "days", defaultValue = "30") int days) {
        return work.one(id, days);
    }
}
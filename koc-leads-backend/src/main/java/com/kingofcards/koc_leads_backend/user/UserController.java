package com.kingofcards.koc_leads_backend.user;

import com.kingofcards.koc_leads_backend.auth.AllowedRoles;
import com.kingofcards.koc_leads_backend.user.UserData.NewPassword;
import com.kingofcards.koc_leads_backend.user.UserData.NewUser;
import com.kingofcards.koc_leads_backend.user.UserData.UserChanges;
import com.kingofcards.koc_leads_backend.user.UserData.UserRow;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@AllowedRoles("admin")
public class UserController {

    private final UserService users;

    public UserController(UserService users) {
        this.users = users;
    }

    @GetMapping
    public List<UserRow> list() {
        return users.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserRow create(@RequestBody NewUser newUser) {
        return users.create(newUser);
    }

    @PatchMapping("/{id}")
    public UserRow change(@PathVariable("id") int id, @RequestBody UserChanges changes) {
        return users.change(id, changes);
    }

    @PostMapping("/{id}/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@PathVariable("id") int id, @RequestBody NewPassword newPassword) {
        users.resetPassword(id, newPassword.password());
    }
}
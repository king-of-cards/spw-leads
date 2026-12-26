package com.kingofcards.koc_leads_backend.user;

/** The JSON that the user APIs receive and send. */
public final class UserData {

    private UserData() {
    }

    /** One row in the user list. It never contains the password. */
    public record UserRow(Integer id, String username, String fullName, String role, Integer branchId,
                          String branch, boolean getsNewLeads, boolean active, boolean hasPassword) {
    }

    public record NewUser(String username, String fullName, String password, String role,
                          Integer branchId, Boolean getsNewLeads) {
    }

    /** Leave out anything that should stay the same. */
    public record UserChanges(String fullName, Integer branchId, Boolean getsNewLeads, Boolean active) {
    }

    public record NewPassword(String password) {
    }
}
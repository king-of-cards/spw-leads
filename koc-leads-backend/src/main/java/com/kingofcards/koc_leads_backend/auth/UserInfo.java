package com.kingofcards.koc_leads_backend.auth;

/** The logged-in user. It never contains the password. */
public record UserInfo(Integer id, String username, String fullName, String role,
                       Integer branchId, String branch) {
}
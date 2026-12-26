package com.kingofcards.koc_leads_backend.auth;

/** What the login page sends. Portal is the page they used: admin, chat or store. */
public record LoginRequest(String username, String password, String portal) {
}
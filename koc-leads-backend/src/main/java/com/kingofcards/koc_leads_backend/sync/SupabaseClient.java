package com.kingofcards.koc_leads_backend.sync;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Reads leads from Supabase. It never writes anything there. */
@Component
public class SupabaseClient {

    private static final int PAGE_SIZE = 1000;

    private final RestClient http;
    private final String table;
    private final String idColumn;

    public SupabaseClient(
            @Value("${supabase.url}") String url,
            @Value("${supabase.key}") String key,
            @Value("${supabase.table}") String table,
            @Value("${supabase.id-column}") String idColumn) {
        SimpleClientHttpRequestFactory timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(Duration.ofSeconds(10));
        timeouts.setReadTimeout(Duration.ofSeconds(30));
        this.http = RestClient.builder()
                .requestFactory(timeouts)
                .baseUrl(url)
                .defaultHeader("apikey", key)
                .defaultHeader("Authorization", "Bearer " + key)
                .build();
        this.table = table;
        this.idColumn = idColumn;
    }

    /** All leads created at or after this time, oldest first. */
    public List<Map<String, Object>> fetchSince(Instant from) {
        List<Map<String, Object>> all = new ArrayList<>();
        while (true) {
            int offset = all.size();
            List<Map<String, Object>> page = http.get()
                    .uri(uri -> uri.path("/rest/v1/{table}")
                            .queryParam("select", "*")
                            .queryParam("created_at", "gte.{from}")
                            .queryParam("order", "created_at.asc,{id}.asc")
                            .queryParam("limit", PAGE_SIZE)
                            .queryParam("offset", offset)
                            .build(table, from.toString(), idColumn))
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<Map<String, Object>>>() { });
            if (page == null || page.isEmpty()) {
                return all;
            }
            all.addAll(page);
        }
    }
}
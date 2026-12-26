package com.kingofcards.koc_leads_backend.common;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Logs each API call. It never logs passwords, cookies or customer details. */
@Component
public class RequestLogFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RequestLogFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        long start = System.currentTimeMillis();
        try {
            chain.doFilter(request, response);
        } finally {
            long time = System.currentTimeMillis() - start;
            String line = "{} {} -> {} ({} ms)";
            if (response.getStatus() >= 400) {
                log.warn(line, request.getMethod(), request.getRequestURI(), response.getStatus(), time);
            } else {
                log.info(line, request.getMethod(), request.getRequestURI(), response.getStatus(), time);
            }
        }
    }
}
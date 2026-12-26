package com.kingofcards.koc_leads_backend.auth;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;

/** Runs before every API. No login gives 401, and the wrong role gives 403. */
@Component
public class LoginCheck implements HandlerInterceptor {

    /** Controllers read the logged-in user with @RequestAttribute(LoginCheck.USER). */
    public static final String USER = "loggedInUser";

    private final AuthService auth;

    public LoginCheck(AuthService auth) {
        this.auth = auth;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        UserInfo user = auth.findUser(readCookie(request));
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in");
        }
        AllowedRoles allowed = findRule(handler);
        if (allowed != null && !List.of(allowed.value()).contains(user.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this");
        }
        request.setAttribute(USER, user);
        return true;
    }

    private static AllowedRoles findRule(Object handler) {
        if (!(handler instanceof HandlerMethod method)) {
            return null;
        }
        AllowedRoles onMethod = method.getMethodAnnotation(AllowedRoles.class);
        return onMethod != null ? onMethod : method.getBeanType().getAnnotation(AllowedRoles.class);
    }

    private static String readCookie(HttpServletRequest request) {
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (AuthController.COOKIE.equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }
}
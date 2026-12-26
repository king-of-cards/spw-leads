package com.kingofcards.koc_leads_backend.auth;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Every API needs a login, except the ones used to log in and out. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final LoginCheck loginCheck;

    public WebConfig(LoginCheck loginCheck) {
        this.loginCheck = loginCheck;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(loginCheck)
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/auth/**");
    }
}
package com.vornics.live_coding_platform.config;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Configuration
public class AppConfig {

    /**
     * Single shared ObjectMapper used by:
     *  - Spring MVC (JSON request/response serialisation)
     *  - RedisConfig (value serialiser)
     *  - WebSocketHandler / MessageRouter (manual JSON building)
     *
     * Declaring it as @Primary ensures Spring MVC picks this one up over
     * any auto-configured default.
     */
    @Bean
    @Primary
    public ObjectMapper objectMapper() {
        return new ObjectMapper()
                .registerModule(new JavaTimeModule())
                // Write LocalDateTime as ISO-8601 string, not a Unix timestamp array
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
                // Ignore unknown JSON fields so API additions don't break old clients
                .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    }
}

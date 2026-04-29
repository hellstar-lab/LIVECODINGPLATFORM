package com.vornics.live_coding_platform.websocket;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final WebSocketHandler webSocketHandler;
    private final TerminalHandler terminalHandler;

    @Value("${allowed.origins:http://localhost:3000,http://localhost:5173,http://localhost:3005}")
    private String allowedOriginsRaw;

    public WebSocketConfig(WebSocketHandler webSocketHandler, TerminalHandler terminalHandler) {
        this.webSocketHandler = webSocketHandler;
        this.terminalHandler = terminalHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        String[] origins = allowedOriginsRaw.split(",");
        for (int i = 0; i < origins.length; i++) origins[i] = origins[i].trim();

        registry.addHandler(webSocketHandler, "/ws/room/**").setAllowedOrigins(origins);
        registry.addHandler(terminalHandler, "/ws/terminal").setAllowedOrigins(origins);
    }

    @Bean
    public ServletServerContainerFactoryBean createWebSocketContainer() {
        ServletServerContainerFactoryBean container = new ServletServerContainerFactoryBean();
        container.setMaxTextMessageBufferSize(64 * 1024); // 64KB
        return container;
    }
}

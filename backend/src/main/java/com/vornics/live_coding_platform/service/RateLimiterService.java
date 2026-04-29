package com.vornics.live_coding_platform.service;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
public class RateLimiterService {

    private final StringRedisTemplate redisTemplate;

    public RateLimiterService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /**
     * Sliding-window rate-limit check using Redis Sorted Sets.
     */
    public boolean isAllowed(String userId, String action, int maxRequests, long windowMillis) {
        String key = "ratelimit:" + userId + ":" + action;
        long now = System.currentTimeMillis();
        long windowStart = now - windowMillis;

        // 1. Remove old requests
        redisTemplate.opsForZSet().removeRangeByScore(key, 0, windowStart);

        // 2. Count current requests
        Long currentCount = redisTemplate.opsForZSet().zCard(key);

        if (currentCount != null && currentCount < maxRequests) {
            // 3. Add new request (score = now, value = UUID to ensure uniqueness)
            redisTemplate.opsForZSet().add(key, UUID.randomUUID().toString(), now);
            // 4. Set TTL on the key to automatically clean up
            redisTemplate.expire(key, windowMillis, TimeUnit.MILLISECONDS);
            return true;
        }

        return false;
    }

    public boolean canExecuteCode(String userId) {
        return isAllowed(userId, "execute", 10, 60_000L);
    }

    public boolean canCreateRoom(String userId) {
        return isAllowed(userId, "create_room", 5, 3_600_000L);
    }

    public boolean canMakeApiRequest(String userId) {
        return isAllowed(userId, "api_request", 100, 60_000L);
    }
}


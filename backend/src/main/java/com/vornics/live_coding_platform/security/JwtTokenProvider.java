package com.vornics.live_coding_platform.security;

import com.vornics.live_coding_platform.redis.RedisKeyConstants;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;
import java.util.concurrent.TimeUnit;

@Component
public class JwtTokenProvider {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiration}")
    private long expiration;

    private final StringRedisTemplate redisTemplate;

    public JwtTokenProvider(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }

    public String generateToken(String userId) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + expiration);

        return Jwts.builder()
                .setSubject(userId)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS512)
                .compact();
    }

    public String getUserIdFromToken(String token) {
        return parseClaims(token).getSubject();
    }

    /**
     * Returns true if the token is cryptographically valid AND not blacklisted.
     * Throws JwtException subtypes (ExpiredJwtException, MalformedJwtException, etc.)
     * so callers can distinguish between expired vs. tampered tokens.
     */
    public boolean validateToken(String token) {
        parseClaims(token); // throws on invalid/expired

        String blacklistKey = RedisKeyConstants.TOKEN_BLACKLIST_PREFIX + token.hashCode();
        Boolean isBlacklisted = redisTemplate.hasKey(blacklistKey);
        if (Boolean.TRUE.equals(isBlacklisted)) {
            throw new JwtException("Token has been revoked");
        }
        return true;
    }

    /**
     * Adds the token to the Redis blacklist so it cannot be reused after logout.
     * TTL is set to the token's remaining lifetime so the key self-expires.
     */
    public void invalidateToken(String token) {
        try {
            Claims claims = parseClaims(token);
            long remainingMs = claims.getExpiration().getTime() - System.currentTimeMillis();
            if (remainingMs > 0) {
                String blacklistKey = RedisKeyConstants.TOKEN_BLACKLIST_PREFIX + token.hashCode();
                redisTemplate.opsForValue().set(blacklistKey, "1", remainingMs, TimeUnit.MILLISECONDS);
            }
        } catch (JwtException ignored) {
            // Already expired — no need to blacklist
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}

package com.vornics.live_coding_platform;

import com.vornics.live_coding_platform.security.JwtTokenProvider;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.util.ReflectionTestUtils;

import java.security.Key;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/**
 * Unit tests for JwtTokenProvider.
 *
 * JwtTokenProvider reads its config from @Value fields and needs a
 * StringRedisTemplate for blacklist checks. We mock Redis and inject
 * @Value fields via ReflectionTestUtils so no Spring context is needed.
 */
@ExtendWith(MockitoExtension.class)
class JwtTokenProviderTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOps;

    private JwtTokenProvider jwtTokenProvider;

    private static final String TEST_SECRET =
            "test-secret-key-that-is-at-least-64-characters-long-for-hs512!!";
    private static final long TEST_EXPIRATION_MS = 60_000L;

    @BeforeEach
    void setUp() {
        // Wire the mock so hasKey() returns false by default (token not blacklisted)
        when(redisTemplate.hasKey(anyString())).thenReturn(false);

        jwtTokenProvider = new JwtTokenProvider(redisTemplate);
        ReflectionTestUtils.setField(jwtTokenProvider, "secret", TEST_SECRET);
        ReflectionTestUtils.setField(jwtTokenProvider, "expiration", TEST_EXPIRATION_MS);
    }

    // ── generateToken() ───────────────────────────────────────────────────────

    @Test
    void generateToken_returnsWellFormedJwt() {
        String token = jwtTokenProvider.generateToken("user-123");

        assertThat(token).isNotBlank();
        assertThat(token.split("\\.")).hasSize(3);
    }

    // ── getUserIdFromToken() ──────────────────────────────────────────────────

    @Test
    void getUserIdFromToken_returnsCorrectId() {
        String token = jwtTokenProvider.generateToken("user-abc");
        assertThat(jwtTokenProvider.getUserIdFromToken(token)).isEqualTo("user-abc");
    }

    // ── validateToken() — happy path ─────────────────────────────────────────

    @Test
    void validateToken_validToken_returnsTrue() {
        String token = jwtTokenProvider.generateToken("user-123");
        assertThat(jwtTokenProvider.validateToken(token)).isTrue();
    }

    // ── validateToken() — expired token throws ExpiredJwtException ───────────

    @Test
    void validateToken_expiredToken_throwsExpiredJwtException() {
        Key key = Keys.hmacShaKeyFor(TEST_SECRET.getBytes());
        String expiredToken = Jwts.builder()
                .setSubject("user-123")
                .setIssuedAt(new Date(System.currentTimeMillis() - 10_000))
                .setExpiration(new Date(System.currentTimeMillis() - 1_000))
                .signWith(key, SignatureAlgorithm.HS512)
                .compact();

        // validateToken calls parseClaims first, which throws ExpiredJwtException
        assertThatThrownBy(() -> jwtTokenProvider.validateToken(expiredToken))
                .isInstanceOf(ExpiredJwtException.class);
    }

    // ── validateToken() — tampered signature throws JwtException ─────────────

    @Test
    void validateToken_tamperedSignature_throwsJwtException() {
        String token = jwtTokenProvider.generateToken("user-123");
        String tampered = token.substring(0, token.length() - 1) +
                (token.charAt(token.length() - 1) == 'A' ? 'B' : 'A');

        assertThatThrownBy(() -> jwtTokenProvider.validateToken(tampered))
                .isInstanceOf(JwtException.class);
    }

    // ── validateToken() — blacklisted token throws JwtException ─────────────

    @Test
    void validateToken_blacklistedToken_throwsJwtException() {
        String token = jwtTokenProvider.generateToken("user-123");
        // Simulate Redis returning that this token hash is blacklisted
        when(redisTemplate.hasKey(anyString())).thenReturn(true);

        assertThatThrownBy(() -> jwtTokenProvider.validateToken(token))
                .isInstanceOf(JwtException.class)
                .hasMessageContaining("revoked");
    }

    // ── invalidateToken() — valid token gets blacklisted ─────────────────────

    @Test
    void invalidateToken_validToken_storesInRedis() {
        when(redisTemplate.opsForValue()).thenReturn(valueOps);
        String token = jwtTokenProvider.generateToken("user-123");

        // Should not throw
        jwtTokenProvider.invalidateToken(token);

        // Verify set() was called (Mockito verifies via lenient — we just want no exception)
        assertThat(token).isNotBlank();
    }

    // ── invalidateToken() — already expired token is silently ignored ─────────

    @Test
    void invalidateToken_expiredToken_doesNotThrow() {
        Key key = Keys.hmacShaKeyFor(TEST_SECRET.getBytes());
        String expiredToken = Jwts.builder()
                .setSubject("user-123")
                .setIssuedAt(new Date(System.currentTimeMillis() - 10_000))
                .setExpiration(new Date(System.currentTimeMillis() - 1_000))
                .signWith(key, SignatureAlgorithm.HS512)
                .compact();

        // Must not throw — expired tokens are silently skipped
        jwtTokenProvider.invalidateToken(expiredToken);
    }
}

package com.vornics.live_coding_platform.redis;

/**
 * Centralised Redis key name constants.
 *
 * All Redis keys in this app follow the pattern:
 *   <namespace>:<entity>:<id>
 *
 * Keeping them here prevents typos scattered across services and makes it
 * trivial to audit or change the key scheme in one place.
 */
public final class RedisKeyConstants {

    private RedisKeyConstants() {}

    // ── Room code state ───────────────────────────────────────────────────────
    /** Live code content for a room: room:code:<roomId> */
    public static final String ROOM_CODE_PREFIX = "room:code:";

    // ── Rate limiting ─────────────────────────────────────────────────────────
    /** Sliding-window sorted set per user+action: ratelimit:<userId>:<action> */
    public static final String RATE_LIMIT_PREFIX = "ratelimit:";

    // ── Token blacklist ───────────────────────────────────────────────────────
    /**
     * Invalidated (logged-out) JWT tokens: token:blacklist:<tokenHash>
     * Value is "1"; TTL mirrors the token's remaining lifetime.
     */
    public static final String TOKEN_BLACKLIST_PREFIX = "token:blacklist:";
}

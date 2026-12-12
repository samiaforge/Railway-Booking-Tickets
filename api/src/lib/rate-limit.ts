import type { NextFunction, Request, Response } from "express";

type RateLimitOptions = {
  windowMs: number;
  max: number;
  key: (req: Request) => string | null;
};

type RateLimitRule = RateLimitOptions & {
  name: string;
  message: string;
};

type Bucket = {
  timestamps: number[];
};

const buckets = new Map<string, Bucket>();
let requestsSinceSweep = 0;
const TEN_MINUTES_MS = 10 * 60 * 1000;

function prune(bucket: Bucket, now: number, windowMs: number) {
  const cutoff = now - windowMs;
  // timestamps are in chronological order
  while (bucket.timestamps.length > 0 && (bucket.timestamps[0] as number) <= cutoff) {
    bucket.timestamps.shift();
  }
}

function sweepStaleBuckets(now: number, windowMs: number) {
  requestsSinceSweep += 1;
  if (requestsSinceSweep < 100) {
    return;
  }

  requestsSinceSweep = 0;
  for (const [key, bucket] of buckets.entries()) {
    prune(bucket, now, windowMs);
    if (bucket.timestamps.length === 0) {
      buckets.delete(key);
    }
  }
}

function getBucket(key: string, now: number, windowMs: number) {
  const bucket = buckets.get(key);
  if (!bucket) {
    return null;
  }

  prune(bucket, now, windowMs);
  if (bucket.timestamps.length === 0) {
    buckets.delete(key);
    return null;
  }

  return bucket;
}

function recordHit(key: string, now: number, windowMs: number) {
  const existing = getBucket(key, now, windowMs);
  const bucket = existing ?? { timestamps: [] };
  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return bucket;
}

function getRetryAfterSeconds(bucket: Bucket, now: number, windowMs: number) {
  const oldest = bucket.timestamps[0];
  if (typeof oldest !== "number") {
    return 1;
  }

  const msUntilReset = Math.max(0, windowMs - (now - oldest));
  return Math.max(1, Math.ceil(msUntilReset / 1000));
}

function checkLimit(options: RateLimitOptions, req: Request, now: number) {
  const key = options.key(req);
  if (!key) {
    return { key: null, limited: false as const };
  }

  const bucket = getBucket(key, now, options.windowMs);
  const count = bucket?.timestamps.length ?? 0;
  if (count >= options.max) {
    return {
      key,
      limited: true as const,
      retryAfterSeconds: getRetryAfterSeconds(bucket as Bucket, now, options.windowMs),
    };
  }

  return { key, limited: false as const };
}

function getClientIp(req: Request) {
  // Existing Express config does not enable trust proxy, so do not trust X-Forwarded-For.
  // Use the socket-derived IP that Express resolves under the current configuration.
  const ip = typeof req.ip === "string" && req.ip.trim() ? req.ip.trim() : "";
  if (ip) return ip;

  const socketIp = req.socket?.remoteAddress?.trim();
  if (socketIp) return socketIp;

  return "unknown";
}

function sendRateLimitResponse(res: Response, message: string, retryAfterSeconds: number) {
  res.setHeader("Retry-After", String(retryAfterSeconds));
  res.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message,
    },
  });
}

export function createRateLimit(rule: RateLimitRule) {
  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
    const now = Date.now();
    sweepStaleBuckets(now, rule.windowMs);

    const result = checkLimit(rule, req, now);
    if (result.limited) {
      sendRateLimitResponse(res, rule.message, result.retryAfterSeconds);
      return;
    }

    if (result.key) {
      recordHit(result.key, now, rule.windowMs);
    }

    next();
  };
}

export function createCombinedRateLimit(rules: RateLimitRule[]) {
  return function combinedRateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
    const now = Date.now();
    for (const rule of rules) {
      sweepStaleBuckets(now, rule.windowMs);
    }

    const checked = rules.map((rule) => ({ rule, result: checkLimit(rule, req, now) }));
    const limited = checked.find((entry) => entry.result.limited);
    if (limited && limited.result.limited) {
      sendRateLimitResponse(res, limited.rule.message, limited.result.retryAfterSeconds);
      return;
    }

    // Record hits only when all applicable checks pass.
    for (const entry of checked) {
      if (entry.result.key) {
        recordHit(entry.result.key, now, entry.rule.windowMs);
      }
    }

    next();
  };
}

export const authRateLimit = createRateLimit({
  name: "auth-ip",
  windowMs: TEN_MINUTES_MS,
  max: 60,
  key: (req) => `auth:ip:${getClientIp(req)}`,
  message: "Too many authentication requests. Please try again later.",
});

export const checkoutSessionRateLimit = createCombinedRateLimit([
  {
    name: "payment-checkout-ip",
    windowMs: TEN_MINUTES_MS,
    max: 20,
    key: (req) => `payment-checkout:ip:${getClientIp(req)}`,
    message: "Too many payment requests. Please try again later.",
  },
  {
    name: "payment-checkout-user",
    windowMs: TEN_MINUTES_MS,
    max: 5,
    key: (req) => (req.authUser?.id ? `payment-checkout:user:${req.authUser.id}` : null),
    message: "Too many payment requests. Please try again later.",
  },
]);

export const holdRateLimit = createCombinedRateLimit([
  {
    name: "booking-hold-ip",
    windowMs: TEN_MINUTES_MS,
    max: 30,
    key: (req) => `booking-hold:ip:${getClientIp(req)}`,
    message: "Too many hold requests. Please try again later.",
  },
  {
    name: "booking-hold-user",
    windowMs: TEN_MINUTES_MS,
    max: 10,
    key: (req) => (req.authUser?.id ? `booking-hold:user:${req.authUser.id}` : null),
    message: "Too many hold requests. Please try again later.",
  },
]);

export const chatRateLimit = createCombinedRateLimit([
  {
    name: "chat-ip",
    windowMs: TEN_MINUTES_MS,
    max: 30,
    key: (req) => `chat:ip:${getClientIp(req)}`,
    message: "Too many chat requests. Please try again later.",
  },
  {
    name: "chat-user",
    windowMs: TEN_MINUTES_MS,
    max: 10,
    key: (req) => (req.authUser?.id ? `chat:user:${req.authUser.id}` : null),
    message: "Too many chat requests. Please try again later.",
  },
]);

import type { NextFunction, Request, Response } from "express";

type RateLimitOptions = {
  windowMs: number;
  max: number;
  key: (req: Request) => string | null;
};

type Bucket = {
  timestamps: number[];
};

const buckets = new Map<string, Bucket>();
let requestsSinceSweep = 0;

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

const TEN_MINUTES_MS = 10 * 60 * 1000;

export function chatRateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  sweepStaleBuckets(now, TEN_MINUTES_MS);

  const ipOptions: RateLimitOptions = {
    windowMs: TEN_MINUTES_MS,
    max: 30,
    key: (r) => `chat:ip:${getClientIp(r)}`,
  };

  const userOptions: RateLimitOptions = {
    windowMs: TEN_MINUTES_MS,
    max: 10,
    key: (r) => (r.authUser?.id ? `chat:user:${r.authUser.id}` : null),
  };

  const ipLimit = checkLimit(ipOptions, req, now);
  if (ipLimit.limited) {
    res.setHeader("Retry-After", String(ipLimit.retryAfterSeconds));
    res.status(429).json({
      error: {
        code: "RATE_LIMITED",
        message: "Too many chat requests. Please try again later.",
      },
    });
    return;
  }

  const userLimit = checkLimit(userOptions, req, now);
  if (userLimit.limited) {
    res.setHeader("Retry-After", String(userLimit.retryAfterSeconds));
    res.status(429).json({
      error: {
        code: "RATE_LIMITED",
        message: "Too many chat requests. Please try again later.",
      },
    });
    return;
  }

  if (ipLimit.key) {
    recordHit(ipLimit.key, now, ipOptions.windowMs);
  }
  if (userLimit.key) {
    recordHit(userLimit.key, now, userOptions.windowMs);
  }

  next();
}

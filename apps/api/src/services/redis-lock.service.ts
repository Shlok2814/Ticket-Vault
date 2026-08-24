import { lockRedis } from '../config/redis.js';

export class RedisLockService {
  private static readonly RELEASE_SCRIPT = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;

  private static readonly EXTEND_SCRIPT = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("pexpire", KEYS[1], ARGV[2])
    else
      return 0
    end
  `;

  static async acquireLock(
    resourceKey: string,
    lockToken: string,
    ttlMs: number
  ): Promise<boolean> {
    const result = await lockRedis.set(
      `lock:${resourceKey}`,
      lockToken,
      'PX',
      ttlMs,
      'NX'
    );
    return result === 'OK';
  }

  static async releaseLock(
    resourceKey: string,
    lockToken: string
  ): Promise<boolean> {
    const result = await lockRedis.eval(
      this.RELEASE_SCRIPT,
      1,
      `lock:${resourceKey}`,
      lockToken
    );
    return result === 1;
  }

  static async extendLock(
    resourceKey: string,
    lockToken: string,
    ttlMs: number
  ): Promise<boolean> {
    const result = await lockRedis.eval(
      this.EXTEND_SCRIPT,
      1,
      `lock:${resourceKey}`,
      lockToken,
      ttlMs
    );
    return result === 1;
  }

  static async getLockHolder(resourceKey: string): Promise<string | null> {
    return lockRedis.get(`lock:${resourceKey}`);
  }
}

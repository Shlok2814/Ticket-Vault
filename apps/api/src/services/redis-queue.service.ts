import { queueRedis } from '../config/redis.js';

export class RedisQueueService {
  private static getQueueKey(showId: string): string {
    return `waitlist:${showId}`;
  }

  static async enqueue(showId: string, userId: string, priorityScore?: number): Promise<number> {
    const key = this.getQueueKey(showId);
    const score = priorityScore ?? Date.now();
    await queueRedis.zadd(key, score, userId);
    const rank = await queueRedis.zrank(key, userId);
    return rank !== null ? rank + 1 : 1;
  }

  static async dequeue(showId: string): Promise<string | null> {
    const key = this.getQueueKey(showId);
    const result = await queueRedis.zpopmin(key, 1);
    if (!result || result.length === 0) {
      return null;
    }
    return result[0];
  }

  static async getPosition(showId: string, userId: string): Promise<number | null> {
    const key = this.getQueueKey(showId);
    const rank = await queueRedis.zrank(key, userId);
    return rank !== null ? rank + 1 : null;
  }

  static async getQueueLength(showId: string): Promise<number> {
    const key = this.getQueueKey(showId);
    return queueRedis.zcard(key);
  }

  static async remove(showId: string, userId: string): Promise<boolean> {
    const key = this.getQueueKey(showId);
    const removedCount = await queueRedis.zrem(key, userId);
    return removedCount > 0;
  }

  static async getTopUsers(showId: string, limit: number = 10): Promise<string[]> {
    const key = this.getQueueKey(showId);
    return queueRedis.zrange(key, 0, limit - 1);
  }
}

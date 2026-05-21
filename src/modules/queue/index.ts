import { Queue } from "bullmq";

const redisConnection = {
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
};

export const domainQueue = new Queue("domain", {
  connection: redisConnection,
});

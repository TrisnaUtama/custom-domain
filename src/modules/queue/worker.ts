import { Worker, Job } from "bullmq";
import { domainService } from "../domain/service";
import { domainRepo } from "../domain/repo";
import { log } from "../../utils/logger";

export interface SubdomainJobData {
  domainId: string;
  slug: string;
  companyId: string;
}

export interface CustomDomainJobData {
  domainId: string;
  customDomain: string;
  companyId: string;
}

export type DomainJobData = SubdomainJobData | CustomDomainJobData;

const redisConnection = {
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
};

const worker = new Worker(
  "domain",
  async (job: Job<DomainJobData>) => {
    if (job.name === "verify-subdomain") {
      await handleSubdomainJob(job as Job<SubdomainJobData>);
    } else if (job.name === "verify-custom-dns") {
      await handleCustomDomainJob(job as Job<CustomDomainJobData>);
    } else {
      throw new Error(`Unknown job name: ${job.name}`);
    }
  },
  { connection: redisConnection },
);

// ─── Handler: subdomain (zone kita, Cloudflare API) ──────────────────────────
async function handleSubdomainJob(job: Job<SubdomainJobData>) {
  const { domainId, slug } = job.data;
  const attempt = job.attemptsMade + 1;

  log.info(`[Worker:subdomain] attempt ${attempt} — slug: ${slug}`);

  const existing = await domainRepo.findById(domainId);
  if (!existing) throw new Error(`Domain record not found: ${domainId}`);
  if (existing.status === "ACTIVE") {
    log.info(`[Worker:subdomain] Already active, skipping: ${slug}`);
    return;
  }
  if (existing.status === "FAILED") {
    log.info(`[Worker:subdomain] Domain already marked FAILED: ${slug}`);
    return;
  }
  if (!existing.verificationToken || !existing.txtRecord) {
    throw new Error(`Missing token or txtRecord for domain: ${domainId}`);
  }

  // Verifikasi via Cloudflare API (TXT ada di zone kita)
  const verified = await domainService.verifyTXTRecord(
    existing.txtRecord,
    existing.verificationToken,
  );

  if (!verified) {
    log.info(
      `[Worker:subdomain] TXT belum propagasi (attempt ${attempt}), retry...`,
    );
    throw new Error(`TXT record not propagated yet for ${slug}`);
  }

  log.info(`[Worker:subdomain] TXT verified, creating CNAME: ${slug}`);
  await domainService.createSubdomainDNS(slug);
  await domainService.activateDomain(domainId);
  log.info(
    `[Worker:subdomain] Domain activated: ${slug}.${process.env.BASE_DOMAIN}`,
  );
}

// ─── Handler: custom domain (DNS publik milik client) ────────────────────────
async function handleCustomDomainJob(job: Job<CustomDomainJobData>) {
  const { domainId, customDomain } = job.data;
  const attempt = job.attemptsMade + 1;
  const maxAttempts = job.opts.attempts ?? 40;

  log.info(
    `[Worker:custom] attempt ${attempt}/${maxAttempts} — domain: ${customDomain}`,
  );

  const existing = await domainRepo.findById(domainId);
  if (!existing) throw new Error(`Domain record not found: ${domainId}`);

  if (existing.status === "ACTIVE") {
    log.info(`[Worker:custom] Already active: ${customDomain}`);
    return;
  }

  if (existing.status === "FAILED") {
    log.info(`[Worker:custom] Domain already marked FAILED: ${customDomain}`);
    return;
  }

  if (!existing.verificationToken || !existing.txtRecord) {
    throw new Error(`Missing token or txtRecord for domain: ${domainId}`);
  }

  // Step 1: Verify TXT record (works with ANY provider)
  const txtVerified = await domainService.verifyCustomDomainTXT(
    existing.txtRecord,
    existing.verificationToken,
  );

  if (!txtVerified) {
    log.info(
      `[Worker:custom] TXT belum ada di public DNS (attempt ${attempt}/${maxAttempts}), retry...`,
    );
    throw new Error(`TXT record not found in public DNS for ${customDomain}`);
  }

  log.info(
    `[Worker:custom] TXT verified for ${customDomain}, checking CNAME record...`,
  );

  // Step 2: Verify CNAME record (works with ANY provider)
  // This ensures traffic is actually routed to our server
  const cnameVerified =
    await domainService.verifyCustomDomainCNAME(customDomain);

  if (!cnameVerified) {
    log.info(
      `[Worker:custom] CNAME belum dikonfigurasi (attempt ${attempt}/${maxAttempts}), retry...`,
    );
    throw new Error(`CNAME record not found for ${customDomain}`);
  }

  log.info(
    `[Worker:custom] CNAME record verified, activating: ${customDomain}`,
  );

  await domainService.activateDomain(domainId);
  log.info(`[Worker:custom] Domain ACTIVE: ${customDomain}`);
}

worker.on("completed", (job) => {
  log.info(`[Worker] Job ${job.id} (${job.name}) completed successfully`);
});

worker.on("failed", async (job, err) => {
  if (!job) {
    log.error(`[Worker] Unknown job failed: ${err.message}`);
    return;
  }

  const attempt = job.attemptsMade + 1;
  const maxAttempts = job.opts.attempts ?? 1;

  log.error(
    `[Worker] Job ${job.id} (${job.name}) failed (attempt ${attempt}/${maxAttempts}): ${err.message}`,
  );

  // Mark domain as FAILED if max attempts exceeded
  if (attempt >= maxAttempts) {
    await domainService.failDomain(job.data.domainId);
    log.error(
      `[Worker] Domain marked FAILED after ${maxAttempts} attempts: ${job.data.domainId}`,
    );
  }
});

export default worker;

import { domainRepo } from "./repo";
import { domainQueue } from "../queue";
import { cloudflareConfig } from "../../configs/cloudflare";
import crypto from "crypto";
import { log } from "../../utils/logger";
// import * as dns from "node:dns";
import { Resolver } from "dns/promises";
const resolver = new Resolver();
resolver.setServers(["1.1.1.1", "8.8.8.8"]);

const CF_API = "https://api.cloudflare.com/client/v4";
// const promises = dns.promises;

function generateVerificationToken(): string {
  return `verify=${crypto.randomBytes(24).toString("hex")}`;
}

const cfHeaders = () => ({
  Authorization: `Bearer ${cloudflareConfig.apiToken}`,
  "Content-Type": "application/json",
});

export interface CustomDomainInstructions {
  domain: string;
  verificationToken: string;
  txtRecord: string;
  cnameRecord: {
    name: string;
    pointsTo: string;
  };
  status: string;
}

class DomainService {
  async retryCustomDomain(domainId: string, companyId: string) {
    const record = await domainRepo.findById(domainId);
    if (!record || record.companyId !== companyId) {
      throw new Error("Domain not found");
    }
    if (record.status === "ACTIVE") {
      return { status: "ACTIVE" };
    }

    await domainRepo.updateStatus(domainId, "PENDING");
    await domainQueue.add(
      "verify-custom-dns",
      { domainId: record.id, customDomain: record.domain, companyId },
      { attempts: 40, backoff: { type: "fixed", delay: 30_000 } },
    );

    return {
      status: "PENDING",
      message: "Verification restarted",
      instructions: {
        txtRecord: record.txtRecord,
        verificationToken: record.verificationToken,
        cnameRecord: {
          name: record.domain,
          pointsTo:
            process.env.ASSESSMENT_TARGET_DOMAIN ??
            cloudflareConfig.assessmentDomain,
        },
      },
    };
  }

  async createCustomDomain(
    company: { id: string },
    customDomain: string,
  ): Promise<CustomDomainInstructions> {
    const cleanDomain = customDomain
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/$/, "");

    const existing = await domainRepo.findByDomain(cleanDomain);
    if (existing) {
      throw new Error(`Domain already registered: ${cleanDomain}`);
    }
    const finalDomain = `assessment.${cleanDomain}`;
    const txtRecord = `_verify.${finalDomain}`;

    const verificationToken = generateVerificationToken();
    const record = await domainRepo.create({
      companyId: company.id,
      domain: finalDomain,
      type: "CUSTOM",
      status: "PENDING",
      verificationToken,
      txtRecord,
    });

    await domainQueue.add(
      "verify-custom-dns",
      {
        domainId: record.id,
        customDomain: finalDomain,
        companyId: company.id,
      },
      {
        attempts: 40, // ~20 menit dengan delay 30 detik
        backoff: { type: "fixed", delay: 30_000 },
      },
    );

    log.info(
      `Custom domain registered, waiting for client DNS setup: ${cleanDomain}`,
    );

    return {
      domain: finalDomain,
      verificationToken,
      txtRecord,
      cnameRecord: {
        name: finalDomain,
        pointsTo:
          process.env.ASSESSMENT_TARGET_DOMAIN ??
          cloudflareConfig.assessmentDomain,
      },
      status: "PENDING",
    };
  }

  async verifyCustomDomainTXT(
    txtRecord: string,
    expectedToken: string,
  ): Promise<boolean> {
    try {
      const records = await Promise.race([
        resolver.resolveTxt(txtRecord),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("DNS query timeout")), 5000),
        ),
      ]);
      if (!records || records.length === 0) {
        log.error(`No TXT records found for ${txtRecord}`);
        return false;
      }

      // Join them and compare with expected token
      for (const record of records) {
        const value = Array.isArray(record) ? record.join("") : record;
        if (value.trim() === expectedToken.trim()) {
          log.info(`TXT record verified for ${txtRecord}`);
          return true;
        }
      }

      log.info(
        `TXT record mismatch for ${txtRecord}. Expected: ${expectedToken}, Got: ${records}`,
      );
      return false;
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      if (error.code === "ENOTFOUND" || error.code === "ENODATA") {
        log.debug(`TXT record belum ada untuk ${txtRecord}`);
      } else {
        log.error(`TXT verification error untuk ${txtRecord}:`, err);
      }
      return false;
    }
  }

  /**
   * Verifikasi CNAME: pastikan domain mengarah ke server kita.
   *
   * Ini opsional tapi good practice — memastikan traffic benar-benar
   * sudah diarahkan sebelum kita mark domain sebagai ACTIVE.
   */
  async verifyCustomDomainCNAME(customDomain: string): Promise<boolean> {
    const expectedTarget =
      process.env.ASSESSMENT_TARGET_DOMAIN ?? cloudflareConfig.assessmentDomain;

    log.info(
      `Checking CNAME for ${customDomain}, expected target: ${expectedTarget}`,
    );

    try {
      const cnames = await Promise.race([
        resolver.resolveCname(customDomain),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("DNS query timeout")), 8000),
        ),
      ]);

      if (!cnames || cnames.length === 0) {
        log.debug(`No CNAME records found for ${customDomain}`);
        return false;
      }

      log.info(`CNAME result: ${JSON.stringify(cnames)}`);

      const pointsToCorrectTarget = cnames.some((c) =>
        c.toLowerCase().includes(expectedTarget.toLowerCase()),
      );

      if (!pointsToCorrectTarget) {
        log.info(
          `CNAME wrong target. Expected: ${expectedTarget}, Got: ${cnames.join(", ")}`,
        );
        return false;
      }

      log.info(`CNAME verified for ${customDomain} → ${cnames.join(", ")}`);
      return true;
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      if (error.code === "ENOTFOUND" || error.code === "ENODATA") {
        log.debug(`CNAME not propagated yet for ${customDomain}`);
      } else {
        log.error(
          `CNAME error for ${customDomain}: code=${error.code} message=${error.message}`,
        );
      }
      return false;
    }
  }

  async getCustomDomainInstructions(
    domainId: string,
  ): Promise<CustomDomainInstructions | null> {
    const record = await domainRepo.findById(domainId);
    if (!record || record.type !== "CUSTOM") return null;

    return {
      domain: record.domain,
      verificationToken: record.verificationToken ?? "",
      txtRecord: record.txtRecord ?? "",
      cnameRecord: {
        name: record.domain,
        pointsTo:
          process.env.ASSESSMENT_TARGET_DOMAIN ??
          cloudflareConfig.assessmentDomain,
      },
      status: record.status,
    };
  }

  async createSubdomain(company: { id: string; slug: string }) {
    const domain = `${company.slug}.${process.env.BASE_DOMAIN}`;
    const verificationToken = generateVerificationToken();
    const txtRecord = `_verify.${company.slug}.${process.env.BASE_DOMAIN}`;

    const record = await domainRepo.create({
      companyId: company.id,
      domain,
      type: "SUBDOMAIN",
      status: "PENDING",
      verificationToken,
      txtRecord,
    });
    await this.createTXTRecord(txtRecord, verificationToken);
    await domainQueue.add(
      "verify-dns",
      { domainId: record.id, slug: company.slug, companyId: company.id },
      { attempts: 20, backoff: { type: "fixed", delay: 30_000 } },
    );

    return record;
  }

  async createSubdomainDNS(slug: string): Promise<string> {
    const name = `${slug}.${cloudflareConfig.baseDomain}`;
    const checkRes = await fetch(
      `${CF_API}/zones/${cloudflareConfig.zoneId}/dns_records?name=${name}&type=CNAME`,
      { headers: cfHeaders() },
    );
    const checkData = (await checkRes.json()) as any;

    if (checkData.success && checkData.result?.length > 0) {
      log.info(`DNS record already exists, skipping: ${name}`);
      return name;
    }

    const res = await fetch(
      `${CF_API}/zones/${cloudflareConfig.zoneId}/dns_records`,
      {
        method: "POST",
        headers: cfHeaders(),
        body: JSON.stringify({
          type: "CNAME",
          name,
          content: cloudflareConfig.assessmentDomain,
          proxied: true,
          ttl: 1,
        }),
      },
    );

    const data = (await res.json()) as any;
    if (!data.success) {
      throw new Error(`Cloudflare error: ${JSON.stringify(data.errors)}`);
    }

    log.info(`DNS record created: ${name}`);
    return name;
  }

  async activateDomain(domainId: string) {
    return domainRepo.updateStatus(domainId, "ACTIVE");
  }

  async failDomain(domainId: string) {
    return domainRepo.updateStatus(domainId, "FAILED");
  }

  async resolveDomain(host: string) {
    return domainRepo.findByDomain(host);
  }

  async createTXTRecord(name: string, value: string): Promise<void> {
    const res = await fetch(
      `${CF_API}/zones/${cloudflareConfig.zoneId}/dns_records`,
      {
        method: "POST",
        headers: cfHeaders(),
        body: JSON.stringify({
          type: "TXT",
          name,
          content: value,
          ttl: 60,
        }),
      },
    );
    const data = (await res.json()) as any;
    if (!data.success) {
      throw new Error(`CF TXT error: ${JSON.stringify(data.errors)}`);
    }
    log.info(`TXT record created: ${name}`);
  }

  async verifyTXTRecord(txtRecord: string, token: string): Promise<boolean> {
    const res = await fetch(
      `${CF_API}/zones/${cloudflareConfig.zoneId}/dns_records?name=${txtRecord}&type=TXT`,
      { headers: cfHeaders() },
    );
    const data = (await res.json()) as any;
    if (!data.success || !data.result?.length) return false;

    return data.result.some((r: any) => r.content === token);
  }
}

export const domainService = new DomainService();

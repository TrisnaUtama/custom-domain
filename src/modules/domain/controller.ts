import type { Request, Response } from "express";
import { domainService } from "./service";
import { log } from "../../utils/logger";

class DomainController {
  // ── POST /domains/subdomain ──────────────────────────────────────────────────
  async createSubdomain(req: Request, res: Response) {
    try {
      const { companyId, slug } = req.body;
      const domain = await domainService.createSubdomain({
        id: companyId,
        slug,
      });
      return res.json({ success: true, data: domain });
    } catch (err) {
      log.error("createSubdomain error", err);
      return res
        .status(500)
        .json({ success: false, message: "Failed to create subdomain" });
    }
  }

  // ── POST /domains/custom ─────────────────────────────────────────────────────
  /**
   * Client memanggil endpoint ini untuk mendaftarkan custom domain mereka.
   *
   * Response berisi instruksi DNS yang harus client tambahkan sendiri
   * di dashboard DNS provider mereka (GoDaddy, Cloudflare, Namecheap, dll).
   *
   * Request body:
   * {
   *   "companyId": "uuid",
   *   "domain": "assessment.honda.com"   <- domain milik client
   * }
   *
   * Response:
   * {
   *   "success": true,
   *   "data": {
   *     "domain": "assessment.honda.com",
   *     "status": "PENDING",
   *     "instructions": {
   *       "txtRecord": {
   *         "type": "TXT",
   *         "name": "_verify.assessment.honda.com",
   *         "value": "verify=abc123..."
   *       },
   *       "cnameRecord": {
   *         "type": "CNAME",
   *         "name": "assessment.honda.com",
   *         "value": "assessment.kita.com"
   *       },
   *       "note": "Setelah menambahkan record, sistem akan otomatis memverifikasi dalam ~30 menit"
   *     }
   *   }
   * }
   */
  async createCustomDomain(req: Request, res: Response) {
    try {
      const { companyId, domain } = req.body;

      if (!companyId || !domain) {
        return res.status(400).json({
          success: false,
          message: "companyId and domain are required",
        });
      }

      const result = await domainService.createCustomDomain(
        { id: companyId },
        domain,
      );

      return res.status(201).json({
        success: true,
        data: {
          domain: result.domain,
          status: result.status,
          instructions: {
            txtRecord: {
              type: "TXT",
              name: result.txtRecord,
              value: result.verificationToken,
              description:
                "Tambahkan record ini untuk membuktikan kepemilikan domain",
            },
            cnameRecord: {
              type: "CNAME",
              name: result.cnameRecord.name,
              value: result.cnameRecord.pointsTo,
              description:
                "Tambahkan record ini agar domain mengarah ke server kami",
            },
            note: "Setelah menambahkan kedua record di atas, sistem akan otomatis memverifikasi dalam maksimal 20 menit. DNS propagation bisa memakan waktu lebih lama tergantung TTL yang Anda gunakan.",
          },
        },
      });
    } catch (err: any) {
      log.error("createCustomDomain error", err);

      // Domain sudah terdaftar
      if (err.message?.includes("already registered")) {
        return res.status(409).json({
          success: false,
          message: err.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: "Failed to register custom domain",
      });
    }
  }

  // ── GET /domains/:domainId/instructions ──────────────────────────────────────
  /**
   * Client bisa panggil ini kapan saja untuk melihat ulang instruksi
   * dan status verifikasi domain mereka.
   */
  async getCustomDomainInstructions(req: Request, res: Response) {
    try {
      const { domainId } = req.params;
      const instructions = await domainService.getCustomDomainInstructions(
        domainId!.toString(),
      );

      if (!instructions) {
        return res.status(404).json({
          success: false,
          message: "Domain not found or not a custom domain",
        });
      }

      return res.json({ success: true, data: instructions });
    } catch (err) {
      log.error("getCustomDomainInstructions error", err);
      return res
        .status(500)
        .json({ success: false, message: "Internal error" });
    }
  }

  async retryDomain(req: Request, res: Response) {
    try {
      const { domainId, companyId } = req.body;
      const instructions = await domainService.retryCustomDomain(
        domainId!.toString(),
        companyId,
      );

      if (!instructions) {
        return res.status(404).json({
          success: false,
          message: "Domain not found or not a custom domain",
        });
      }

      return res.json({ success: true, data: instructions });
    } catch (err) {
      log.error("error retry", err);
      return res
        .status(500)
        .json({ success: false, message: "Internal error" });
    }
  }
}

export const domainController = new DomainController();

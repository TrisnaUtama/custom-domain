import type { Request, Response } from "express";
import { companyService } from "./service";

export class CompanyController {
  async create(req: Request, res: Response) {
    try {
      const { name } = req.body;
      const company = await companyService.createCompany({ name });
      return res.json({
        success: true,
        data: company,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: "Failed to create company",
      });
    }
  }
}

import { companyRepo } from "./repo";
import { domainService } from "../domain/service";

function generateSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-");
}

class CompanyService {
  async createCompany(data: { name: string }) {
    const slug = generateSlug(data.name);
    const company = await companyRepo.create({
      name: data.name,
      slug,
    });

    await domainService.createSubdomain(company);
    return company;
  }
}

export const companyService = new CompanyService();

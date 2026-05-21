import { prisma } from "../../configs/prisma";

export class CompanyRepository {
  async create(data: { name: string; slug: string }) {
    return prisma.company.create({ data });
  }

  async findBySlug(slug: string) {
    return prisma.company.findUnique({
      where: { slug },
    });
  }
}

export const companyRepo = new CompanyRepository();

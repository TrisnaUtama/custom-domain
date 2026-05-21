import { prisma } from "../../configs/prisma";

export class DomainRepository {
  async create(data: {
    companyId: string;
    domain: string;
    verificationToken: string;
    txtRecord: string;
    type: "SUBDOMAIN" | "CUSTOM";
    status: "PENDING" | "ACTIVE" | "FAILED";
  }) {
    return prisma.domain.create({ data });
  }

  async updateStatus(id: string, status: "ACTIVE" | "FAILED" | "PENDING") {
    return prisma.domain.update({
      where: { id },
      data: { status },
    });
  }

  async findByDomain(domain: string) {
    return prisma.domain.findFirst({
      where: { domain },
    });
  }

  async findById(id: string) {
    return prisma.domain.findUnique({
      where: { id },
    });
  }
}

export const domainRepo = new DomainRepository();

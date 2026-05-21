import { prisma } from "../../configs/prisma";

export class UserRepository {
  async create() {
    await prisma.user.create({
      data: {
        name: "John Dough",
        email: `john-${Math.random()}@example.com`,
      },
    });
  }

  async getAll() {
    return prisma.user.findMany();
  }
}

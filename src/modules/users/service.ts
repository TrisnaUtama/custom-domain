import { UserRepository } from "./repo";

export class UserService {
  private userRepo: UserRepository;
  constructor() {
    this.userRepo = new UserRepository();
  }

  async create() {
    return this.userRepo.create();
  }

  async getAll() {
    return this.userRepo.getAll();
  }
}

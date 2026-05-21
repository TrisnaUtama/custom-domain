import { UserService } from "./service";
import type { Response, Request } from "express";

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  async insert(req: Request, res: Response) {
    try {
      const data = await this.userService.create();
      return res.status(201).json({
        success: true,
        data,
      });
    } catch (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }

  async getAll(req: Request, res: Response) {
    try {
      const data = await this.userService.getAll();

      return res.status(200).json({
        success: true,
        message: "Success",
        data,
      });
    } catch (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }
}

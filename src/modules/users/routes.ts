import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router } from "express";
import { UserController } from "./controller";

export const userRegistry = new OpenAPIRegistry();
const router = Router();
const userController = new UserController();

userRegistry.registerPath({
  method: "get",
  path: "/users",
  tags: ["USER"],
  responses: {
    200: {
      description: "Success - Returns list of all assessment",
      content: {
        "application/json": {
          schema: {},
        },
      },
    },
    500: {
      description: "Internal Server Error",
      content: {
        "application/json": {
          schema: {},
        },
      },
    },
  },
});

userRegistry.registerPath({
  method: "post",
  path: "/users",
  tags: ["USER"],
  responses: {
    200: {
      description: "Success - Insert user",
      content: {
        "application/json": {
          schema: {},
        },
      },
    },
    500: {
      description: "Internal Server Error",
      content: {
        "application/json": {
          schema: {},
        },
      },
    },
  },
});

router.get("/", userController.getAll.bind(userController));
router.post("/", userController.insert.bind(userController));

export default router;

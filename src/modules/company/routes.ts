import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router } from "express";
import { CompanyController } from "./controller";

export const companyRegistry = new OpenAPIRegistry();
const router = Router();
const controller = new CompanyController();

companyRegistry.registerPath({
  method: "post",
  path: "/companies",
  tags: ["COMPANY"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              name: {
                type: "string",
                example: "Alpha Tech",
              },
            },
            required: ["name"],
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Success - Create company + auto subdomain",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              data: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  name: { type: "string" },
                  slug: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    500: {
      description: "Internal Server Error",
    },
  },
});

router.post("/", controller.create.bind(controller));

export default router;

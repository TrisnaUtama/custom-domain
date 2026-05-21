import type { Express, Request, Response } from "express";
import { version } from "../../package.json";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import { apiReference } from "@scalar/express-api-reference";
import { userRegistry } from "../modules/users/routes";
import { domainRegistry } from "../modules/domain/route";
import { companyRegistry } from "../modules/company/routes";

function generateOpenAPIDocument() {
  const registry = new OpenAPIRegistry([
    // router
    userRegistry,
    domainRegistry,
    companyRegistry
  ]);
  // Bearer
  registry.registerComponent("securitySchemes", "bearerAuth", {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
  });
  // API KEY
  registry.registerComponent("securitySchemes", "ApiKeyAuth", {
    type: "apiKey",
    in: "header",
    name: "x-api-key",
  });
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      version: version,
      title: "Swagger API",
    },
    externalDocs: {
      description: "View the raw OpenAPI Specification in JSON format",
      url: "/swagger.json",
    },
  });
}

const openApiSpec = generateOpenAPIDocument();

function swaggerDocs(app: Express, port: number) {
  // scalar page
  app.use(
    "/api-v1",
    apiReference({
      content: openApiSpec,
      theme: "purple",
      layout: "modern",
      pageTitle: "Jenjang API DOC - Mobile",
      documentDownloadType: "none",
      hideClientButton: true,
    }),
  );

  // Docs in JSON format
  app.get("/docs.json", (req: Request, res: Response) => {
    res.setHeader("Content-Type", "application/json");
    res.send(openApiSpec);
  });
  console.log(`Docs available at http://localhost:${port}/api-v1`);
}

export default swaggerDocs;

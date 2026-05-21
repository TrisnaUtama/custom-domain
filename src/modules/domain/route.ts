import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router } from "express";
import { domainController } from "./controller";
import { z } from "zod";

export const domainRegistry = new OpenAPIRegistry();
const router = Router();

domainRegistry.registerPath({
  method: "post",
  path: "/domains/subdomain",
  tags: ["DOMAIN"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              companyId: {
                type: "string",
                example: "uuid-company-id",
              },
              slug: {
                type: "string",
                example: "alpha-tech",
              },
            },
            required: ["companyId", "slug"],
          },
        },
      },
    },
  },
  responses: {
    201: {
      description: "Success - Create subdomain",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: { type: "boolean", example: true },
              data: {
                type: "object",
                properties: {
                  id: {
                    type: "string",
                    example: "domain-uuid",
                  },
                  domain: {
                    type: "string",
                    example: "alpha-tech.kita.com",
                  },
                  status: {
                    type: "string",
                    example: "ACTIVE",
                  },
                },
              },
            },
          },
        },
      },
    },
    400: {
      description: "Bad Request",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: { type: "boolean", example: false },
              message: {
                type: "string",
                example: "companyId and slug are required",
              },
            },
          },
        },
      },
    },
    500: {
      description: "Internal Server Error",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: { type: "boolean", example: false },
              message: { type: "string" },
            },
          },
        },
      },
    },
  },
});

domainRegistry.registerPath({
  method: "post",
  path: "/domains/custom",
  tags: ["DOMAIN"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              companyId: {
                type: "string",
                example: "uuid-company-id",
              },
              domain: {
                type: "string",
                example: "assessment.honda.com",
              },
            },
            required: ["companyId", "domain"],
          },
        },
      },
    },
  },
  responses: {
    201: {
      description: "Success - Register custom domain",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: true,
              },
              data: {
                type: "object",
                properties: {
                  domain: {
                    type: "string",
                    example: "assessment.honda.com",
                  },
                  status: {
                    type: "string",
                    example: "PENDING",
                  },
                  instructions: {
                    type: "object",
                    properties: {
                      txtRecord: {
                        type: "object",
                        properties: {
                          type: {
                            type: "string",
                            example: "TXT",
                          },
                          name: {
                            type: "string",
                            example: "_verify.assessment.honda.com",
                          },
                          value: {
                            type: "string",
                            example: "verify=abc123xyz",
                          },
                          description: {
                            type: "string",
                            example:
                              "Tambahkan record ini untuk membuktikan kepemilikan domain",
                          },
                        },
                      },
                      cnameRecord: {
                        type: "object",
                        properties: {
                          type: {
                            type: "string",
                            example: "CNAME",
                          },
                          name: {
                            type: "string",
                            example: "assessment.honda.com",
                          },
                          value: {
                            type: "string",
                            example: "assessment.kita.com",
                          },
                          description: {
                            type: "string",
                            example:
                              "Tambahkan record ini agar domain mengarah ke server kami",
                          },
                        },
                      },
                      note: {
                        type: "string",
                        example:
                          "Setelah menambahkan kedua record di atas, sistem akan otomatis memverifikasi dalam maksimal 20 menit.",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    400: {
      description: "Bad Request",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "companyId and domain are required",
              },
            },
          },
        },
      },
    },
    409: {
      description: "Conflict - Domain already registered",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Domain already registered",
              },
            },
          },
        },
      },
    },
    500: {
      description: "Internal Server Error",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Failed to register custom domain",
              },
            },
          },
        },
      },
    },
  },
});

domainRegistry.registerPath({
  method: "get",
  path: "/domains/{domainId}/instructions",
  tags: ["DOMAIN"],
  request: {
    params: z.object({
      domainId: z.string(),
    }),
  },
  responses: {
    200: {
      description: "Success - Get custom domain instructions",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: true,
              },
              data: {
                type: "object",
                properties: {
                  domain: {
                    type: "string",
                    example: "assessment.honda.com",
                  },
                  status: {
                    type: "string",
                    example: "PENDING",
                  },
                  instructions: {
                    type: "object",
                    properties: {
                      txtRecord: {
                        type: "object",
                      },
                      cnameRecord: {
                        type: "object",
                      },
                      note: {
                        type: "string",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    404: {
      description: "Domain not found",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Domain not found or not a custom domain",
              },
            },
          },
        },
      },
    },
    500: {
      description: "Internal Server Error",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Internal error",
              },
            },
          },
        },
      },
    },
  },
});

domainRegistry.registerPath({
  method: "post",
  path: "/domains/retry",
  tags: ["DOMAIN"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              domainId: {
                type: "string",
                example: "uuid-company-id",
              },
              companyId: {
                type: "string",
                example: "assessment.honda.com",
              },
            },
            required: ["companyId", "domain"],
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Success - retry custom domain",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: true,
              },
              data: {
                type: "object",
                properties: {
                  domain: {
                    type: "string",
                    example: "assessment.honda.com",
                  },
                  status: {
                    type: "string",
                    example: "PENDING",
                  },
                  instructions: {
                    type: "object",
                    properties: {
                      txtRecord: {
                        type: "object",
                      },
                      cnameRecord: {
                        type: "object",
                      },
                      note: {
                        type: "string",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    404: {
      description: "Domain not found",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Domain not found or not a custom domain",
              },
            },
          },
        },
      },
    },
    500: {
      description: "Internal Server Error",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Internal error",
              },
            },
          },
        },
      },
    },
  },
});

/**
 * ── Routes ─────────────────────────────────────────────────────────────────
 */
router.post(
  "/subdomain",
  domainController.createSubdomain.bind(domainController),
);

router.post(
  "/custom",
  domainController.createCustomDomain.bind(domainController),
);

router.get(
  "/:domainId/instructions",
  domainController.getCustomDomainInstructions.bind(domainController),
);

router.post(
  "/retry",
  domainController.retryDomain.bind(domainController),
);

export default router;

import express from "express";
import type { Request, Response } from "express";
import swaggerDocs from "./src/utils/swagger";
import registerModule from "./src/modules";
import { log, loggerMiddleware } from "./src/utils/logger";
import "./src/modules/queue/worker";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

const app = express();
const port = Number(process.env.PORT) || 8080;

app.use(express.json());

app.use(loggerMiddleware);
registerModule(app);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

app.listen(port, "0.0.0.0", () => {
  swaggerDocs(app, port);
  log.info(`Server running on port ${port}`);
});

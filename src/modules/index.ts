import user from "./users/routes";
import domain from "./domain/route";
import company from "./company/routes";

export const registerModule = (app: any) => {
  app.use("/users", user);
  app.use("/domains", domain);
  app.use("/companies", company);
};

export default registerModule;

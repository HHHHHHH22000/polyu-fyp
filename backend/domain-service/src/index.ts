import { createDomainApp } from "./app.js";
import { DOMAIN_SERVICE_PORT } from "./config/env.js";

const HOST = "0.0.0.0";
const app = createDomainApp();

app.listen(DOMAIN_SERVICE_PORT, HOST, () => {
  console.log(
    `domain-service listening on http://${HOST}:${DOMAIN_SERVICE_PORT}`,
  );
});

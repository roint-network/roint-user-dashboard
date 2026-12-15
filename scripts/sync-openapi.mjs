// Copies the ROInt Open API spec (the source of truth in roint-network-core) into this app as
// JSON, served at /v1/openapi.json. Run after editing the spec: npm run spec:sync
import { readFileSync, writeFileSync } from "node:fs";
import yaml from "js-yaml";

const source = process.argv[2] ?? "../roint-network-core/openapi/roint-v1.yaml";
const spec = yaml.load(readFileSync(source, "utf8"));
writeFileSync("app/lib/openapi-v1.json", `${JSON.stringify(spec, null, 2)}\n`);
console.log(`Synced ${source} → app/lib/openapi-v1.json (${Object.keys(spec.paths).length} paths).`);

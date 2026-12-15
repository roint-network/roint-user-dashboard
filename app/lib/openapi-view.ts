// Turns the OpenAPI spec into what the developer portal renders: operations grouped by tag,
// resolved parameters and fields, and code samples. Pure, so the reference can never drift
// from the spec the API is checked against.

type Json = Record<string, unknown>;
export type Spec = { info: Json; tags?: { name: string }[]; paths: Record<string, Record<string, Json>>; components: Json };

export type Field = { name: string; type: string; required: boolean; description: string | null; values: string[] | null; children: Field[] };
export type Param = { name: string; in: "path" | "query"; required: boolean; type: string; description: string | null; values: string[] | null; example: string | null; defaultValue: string | null };
export type Response = { status: string; description: string; fields: Field[] };
export type Operation = {
  id: string;
  method: "get" | "post";
  path: string;
  tag: string;
  summary: string;
  description: string | null;
  params: Param[];
  body: Field[] | null;
  bodyExample: string | null;
  responses: Response[];
};

/** Follows a local $ref ("#/components/…"). */
export function deref(spec: Spec, node: unknown): Json {
  let current = (node ?? {}) as Json;
  for (let guard = 0; typeof current.$ref === "string" && guard < 20; guard += 1) {
    const parts = (current.$ref as string).replace(/^#\//, "").split("/");
    current = parts.reduce<unknown>((value, part) => (value as Json)?.[part], spec) as Json;
  }
  return current ?? {};
}

/** A schema with $ref resolved and allOf merged into one object schema. */
export function flatten(spec: Spec, node: unknown): Json {
  const schema = deref(spec, node);
  if (!Array.isArray(schema.allOf)) return schema;
  const parts = (schema.allOf as unknown[]).map((part) => flatten(spec, part));
  return {
    ...schema,
    type: "object",
    properties: Object.assign({}, ...parts.map((part) => (part.properties as Json) ?? {})),
    required: parts.flatMap((part) => (part.required as string[]) ?? []),
  };
}

export function typeLabel(spec: Spec, node: unknown): string {
  const schema = flatten(spec, node);
  const ref = (node as Json)?.$ref;
  const named = typeof ref === "string" ? ref.split("/").at(-1) : null;
  const types = Array.isArray(schema.type) ? (schema.type as string[]) : schema.type ? [schema.type as string] : [];
  const nullable = types.includes("null");
  const base = types.filter((type) => type !== "null")[0] ?? (schema.properties ? "object" : "any");
  let label = base === "array" ? `${typeLabel(spec, schema.items)}[]` : named && base === "object" ? named : base;
  if (schema.format) label += ` (${schema.format as string})`;
  return nullable ? `${label} | null` : label;
}

/** Object properties as a field list, nested `depth` levels deep. */
export function fields(spec: Spec, node: unknown, depth = 2): Field[] {
  const schema = flatten(spec, node);
  const target = schema.type === "array" || (Array.isArray(schema.type) && (schema.type as string[]).includes("array")) ? flatten(spec, schema.items) : schema;
  const properties = (target.properties as Record<string, unknown>) ?? {};
  const required = new Set((target.required as string[]) ?? []);
  return Object.entries(properties).map(([name, value]) => {
    const resolved = flatten(spec, value);
    const values = Array.isArray(resolved.enum) ? (resolved.enum as unknown[]).map(String) : null;
    const nested = depth > 1 && (resolved.properties || (resolved.items && flatten(spec, resolved.items).properties)) ? fields(spec, value, depth - 1) : [];
    return { name, type: typeLabel(spec, value), required: required.has(name), description: (resolved.description as string) ?? null, values, children: nested };
  });
}

function paramExample(spec: Spec, param: Json): string | null {
  const schema = deref(spec, param.schema);
  const examples = (schema.examples ?? deref(spec, (param.schema as Json)?.$ref ? param.schema : {}).examples) as unknown[] | undefined;
  if (examples?.length) return String(examples[0]);
  if (schema.default !== undefined) return String(schema.default);
  return null;
}

export function operations(spec: Spec): Operation[] {
  const out: Operation[] = [];
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, raw] of Object.entries(methods)) {
      const op = raw as Json;
      const params = ((op.parameters as unknown[]) ?? []).map((item) => {
        const param = deref(spec, item);
        const schema = deref(spec, param.schema);
        return {
          name: param.name as string,
          in: param.in as "path" | "query",
          required: Boolean(param.required),
          type: typeLabel(spec, param.schema),
          description: (param.description as string) ?? (schema.description as string) ?? null,
          values: Array.isArray(schema.enum) ? (schema.enum as unknown[]).map(String) : null,
          example: paramExample(spec, param),
          defaultValue: schema.default !== undefined ? String(schema.default) : null,
        };
      });
      const requestSchema = ((op.requestBody as Json)?.content as Json)?.["application/json"] as Json | undefined;
      const responses = Object.entries((op.responses as Json) ?? {})
        .filter(([status]) => !["401", "429"].includes(status))
        .map(([status, value]) => {
          const response = deref(spec, value);
          const content = (response.content as Json) ?? {};
          const json = content["application/json"] as Json | undefined;
          return { status, description: (response.description as string) ?? "", fields: json ? fields(spec, json.schema) : [] };
        });
      out.push({
        id: (op.operationId as string) ?? `${method}-${path}`,
        method: method as "get" | "post",
        path,
        tag: ((op.tags as string[]) ?? ["Other"])[0]!,
        summary: (op.summary as string) ?? path,
        description: (op.description as string) ?? null,
        params,
        body: requestSchema ? fields(spec, requestSchema.schema) : null,
        bodyExample: requestSchema ? (path.includes("predict") ? '{ "features": [0.6, 0.4, 2.8, 0.1] }' : "{}") : null,
        responses,
      });
    }
  }
  return out;
}

/** Operations grouped by the spec's tag order. */
export function groups(spec: Spec): { tag: string; operations: Operation[] }[] {
  const list = operations(spec);
  const order = spec.tags?.map((tag) => tag.name) ?? [...new Set(list.map((op) => op.tag))];
  return order.map((tag) => ({ tag, operations: list.filter((op) => op.tag === tag) })).filter((group) => group.operations.length > 0);
}

/** The request URL with path parameters filled (placeholders kept as {name} when unknown). */
export function requestUrl(base: string, op: Operation, values: Record<string, string>): string {
  const path = op.path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(values[name] || `{${name}}`));
  const query = new URLSearchParams(op.params.filter((param) => param.in === "query" && values[param.name]).map((param) => [param.name, values[param.name]!])).toString();
  return `${base}${path === "/" ? "" : path}${query ? `?${query}` : ""}`;
}

/** curl, JavaScript (fetch), and Python (requests) for one call. */
export function samples(op: Operation, url: string, withKey: boolean) {
  const key = "YOUR_API_KEY";
  const post = op.method === "post";
  const body = op.bodyExample ?? "{}";
  const curl = [`curl${post ? " -X POST" : ""} "${url}"`, withKey ? `  -H "X-API-Key: ${key}"` : null, post ? `  -H "Content-Type: application/json" -d '${body}'` : null].filter(Boolean).join(" \\\n");
  const headers = [withKey ? `"X-API-Key": "${key}"` : null, post ? `"Content-Type": "application/json"` : null].filter(Boolean);
  const js = `const response = await fetch("${url}"${post || withKey ? `, {\n  ${[post ? 'method: "POST"' : null, headers.length ? `headers: { ${headers.join(", ")} }` : null, post ? `body: JSON.stringify(${body})` : null].filter(Boolean).join(",\n  ")},\n}` : ""});\nconst { data } = await response.json();`;
  const pyHeaders = [withKey ? `"X-API-Key": "${key}"` : null].filter(Boolean);
  const python = `import requests\n\nresponse = requests.${op.method}(\n    "${url}",${pyHeaders.length ? `\n    headers={${pyHeaders.join(", ")}},` : ""}${post ? `\n    json=${body.replace(/\s/g, "").replace(/:/g, ": ").replace(/,/g, ", ")},` : ""}\n)\ndata = response.json()["data"]`;
  return { curl, js, python };
}

import { TryIt } from "@/app/components/developers/TryIt";
import type { Field, Operation } from "@/app/lib/openapi-view";

function FieldList({ fields }: { fields: Field[] }) {
  return (
    <ul className="api-fields">
      {fields.map((field) => (
        <li key={field.name}>
          <div>
            <code>{field.name}</code> <span className="api-fields__type">{field.type}</span>
            {field.required && <em>required</em>}
          </div>
          {field.description && <p>{field.description}</p>}
          {field.values && <p className="api-fields__values">One of {field.values.map((value) => <code key={value}>{value}</code>)}</p>}
          {field.children.length > 0 && (
            <details>
              <summary>{field.children.length} fields</summary>
              <FieldList fields={field.children} />
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}

/** One endpoint: what it does, its parameters and fields, code samples, and Try it. */
export function OperationSection({ op }: { op: Operation }) {
  const ok = op.responses.find((response) => response.status.startsWith("2"));
  const errors = op.responses.filter((response) => !response.status.startsWith("2"));
  return (
    <section id={op.id} className="api-op">
      <a href={`#${op.id}`} className="api-op__line">
        <span className="api-method" data-method={op.method}>{op.method.toUpperCase()}</span>
        <code>/v1{op.path === "/" ? "" : op.path}</code>
      </a>
      <h3>{op.summary}</h3>
      {op.description && <p className="api-op__desc">{op.description}</p>}
      <div className="api-op__grid">
        <div className="min-w-0">
          {op.params.length > 0 && (
            <>
              <h4>Parameters</h4>
              <ul className="api-fields">
                {op.params.map((param) => (
                  <li key={param.name}>
                    <div>
                      <code>{param.name}</code> <span className="api-fields__type">{param.type} · {param.in}</span>
                      {param.required && <em>required</em>}
                    </div>
                    {param.description && <p>{param.description}</p>}
                    {param.values && <p className="api-fields__values">One of {param.values.map((value) => <code key={value}>{value}</code>)}{param.defaultValue ? ` (default ${param.defaultValue})` : ""}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {op.body && (
            <>
              <h4>Request body</h4>
              <FieldList fields={op.body} />
            </>
          )}
          {ok && (
            <>
              <h4>Response <span className="api-status">{ok.status}</span></h4>
              <p className="api-op__desc">{ok.description}</p>
              {ok.fields.length > 0 ? <FieldList fields={ok.fields} /> : <p className="text-sm text-muted">See the description.</p>}
            </>
          )}
          <p className="api-op__errors">
            Errors: {errors.map((response) => <span key={response.status}><span className="api-status" data-error>{response.status}</span> {response.description} </span>)}
            <span><span className="api-status" data-error>401</span> unknown key </span>
            <span><span className="api-status" data-error>429</span> rate limited</span>
          </p>
        </div>
        <TryIt op={op} />
      </div>
    </section>
  );
}

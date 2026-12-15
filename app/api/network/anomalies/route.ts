// The explorer's own feed of unusual air: the same handler as /v1/anomalies, outside the public
// API gate so site visitors don't spend their API allowance.
export { GET } from "@/app/v1/anomalies/route";

import { notFound } from "next/navigation";

/** Any path that isn't a page shows the 404 in the visitor's language. */
export default function Missing() {
  notFound();
}

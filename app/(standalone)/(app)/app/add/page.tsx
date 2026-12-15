import type { Metadata } from "next";
import { PageHead } from "@/app/components/app/AppPages";
import { AddNode } from "@/app/components/join/AddNode";

export const metadata: Metadata = {
  title: "Add node",
  description: "Turn an ESP32 and an MQ gas sensor into a verified ROInt node: pick hardware, follow the generated wiring, flash from the browser, verify, and go live.",
};

export default function Page() {
  return (
    <>
      <PageHead
        eyebrow="Add node · about 15 minutes"
        title="Turn your ESP32 into a ROInt Node"
        lead="You need an ESP32, an MQ-135 or MQ-3 sensor, two resistors, a USB cable, and Chrome or Edge. One wallet can run as many nodes as you like."
      />
      <AddNode />
    </>
  );
}

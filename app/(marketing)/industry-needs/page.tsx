import type { Metadata } from "next";

import { IndustryNeedsClient } from "./industry-needs-client";

export const metadata: Metadata = {
  title: "Industry Needs",
  description: "See the roles and skills employers say their industries need.",
};

export default function IndustryNeedsPage() {
  return <IndustryNeedsClient />;
}

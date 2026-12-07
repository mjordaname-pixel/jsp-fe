import type { Metadata } from "next";

import { ResumesClient } from "./resumes-client";


export const metadata: Metadata = { title: "Resumes" };

export default async function ResumesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  return <ResumesClient initialQuery={(params.q ?? "").trim().slice(0, 500)} />;
}

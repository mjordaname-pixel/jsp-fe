import type { Metadata } from "next";

import { JobsClient } from "./_components/jobs-client";
import {
  discoveryCollections,
  isDiscoveryCollection,
  type DiscoveryCollectionKey,
} from "@/lib/job-discovery-collections";

const validTimelines = new Set([
  "urgent",
  "next-6-months",
  "just-browsing",
  "imminent-career-change",
  "medium-term-career-planning",
  "long-term-planning",
]);

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    discover?: string;
    country?: string;
    region?: string;
    city?: string;
    location?: string;
    job_type?: string;
    workplace_type?: string;
    experience_level?: string;
    mode?: string;
    timeline?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const discover: DiscoveryCollectionKey | "" = isDiscoveryCollection(params.discover)
    ? params.discover
    : "";
  const collectionQuery = discover
    ? discoveryCollections[discover].topics[0]?.query ?? ""
    : "";
  const initialFilters = {
    q: params.q ?? collectionQuery,
    discover,
    country: /^[a-z]{2}$/i.test(params.country ?? "")
      ? params.country!.toLowerCase()
      : "us",
    region: params.region ?? "",
    // Keep old links using `location` working while new searches expose City
    // and State/Region as separate controls.
    location: params.city ?? params.location ?? "",
    jobType: params.job_type ?? "",
    workplaceType: params.workplace_type ?? "",
    experienceLevel: params.experience_level ?? "",
    searchMode: params.mode === "hybrid" ? ("hybrid" as const) : ("keyword" as const),
    timeline: params.timeline && validTimelines.has(params.timeline) ? params.timeline : "",
    page: Math.max(Number(params.page) || 1, 1),
  };
  const criteriaKey = JSON.stringify(initialFilters);

  return (
    <JobsClient
      key={criteriaKey}
      initialFilters={initialFilters}
    />
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness, Loader2, MapPin, Plus, Rocket, Search, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { AiQueryInput } from "@/components/search/ai-query-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/api-client";
import {
  discoveryCollections,
  type DiscoveryCollectionKey,
} from "@/lib/job-discovery-collections";
import {
  countryOptions,
  regionOptionsForCountry,
} from "@/lib/job-search-locations";
import { useAuthStore } from "@/lib/store/auth-store";
import type {
  Job,
  JobRecommendations,
  JobExperienceLevel,
  JobList,
  JobType,
  WorkplaceType,
  ExternalJobList,
} from "@/lib/types";

const jobTypeOptions: { label: string; value: JobType }[] = [
  { label: "Full-time", value: "full-time" },
  { label: "Part-time", value: "part-time" },
  { label: "Contract", value: "contract" },
  { label: "Internship", value: "internship" },
  { label: "Freelance", value: "freelance" },
  { label: "Fractional", value: "fractional" },
];

const workplaceOptions: { label: string; value: WorkplaceType }[] = [
  { label: "On-site", value: "on-site" },
  { label: "Hybrid", value: "hybrid" },
  { label: "Remote", value: "remote" },
];

const experienceLevelOptions: { label: string; value: JobExperienceLevel }[] = [
  { label: "Entry level", value: "entry" },
  { label: "Mid level", value: "mid" },
  { label: "Senior level", value: "senior" },
  { label: "Lead", value: "lead" },
  { label: "Executive", value: "executive" },
];

type JobFilters = {
  q: string;
  discover: DiscoveryCollectionKey | "";
  country: string;
  region: string;
  location: string;
  jobType: string;
  workplaceType: string;
  experienceLevel: string;
  searchMode: "keyword" | "hybrid";
  timeline: string;
  page: number;
};

export function JobsClient({ initialFilters }: { initialFilters: JobFilters }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState(initialFilters);
  const [showCreate, setShowCreate] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const queryClient = useQueryClient();
  const regionOptions = regionOptionsForCountry(filters.country);
  // Profile preferences belong in recommendation ranking. Applying all of them
  // as invisible hard filters makes the default feed empty as profiles become
  // more complete. Only filters the user explicitly submits constrain search.
  const effectiveQuery = initialFilters.q;
  const effectiveWorkplace = initialFilters.workplaceType;
  const effectiveLocation = [initialFilters.location, initialFilters.region]
    .filter(Boolean)
    .join(", ");
  const effectiveExperience = initialFilters.experienceLevel;
  const isDefaultJobSeekerFeed =
    user?.role === "job_seeker" &&
    initialFilters.page === 1 &&
    !initialFilters.q &&
    !initialFilters.location &&
    !initialFilters.region &&
    !initialFilters.jobType &&
    !initialFilters.workplaceType &&
    !initialFilters.experienceLevel;

  const queryString = new URLSearchParams();
  if (effectiveQuery) queryString.set("q", effectiveQuery);
  queryString.set("country", initialFilters.country);
  if (effectiveLocation) queryString.set("location", effectiveLocation);
  if (initialFilters.jobType) queryString.set("job_type", initialFilters.jobType);
  if (effectiveWorkplace) queryString.set("workplace_type", effectiveWorkplace);
  if (effectiveExperience) queryString.set("experience_level", effectiveExperience);
  if (initialFilters.searchMode === "hybrid") queryString.set("mode", "hybrid");
  if (initialFilters.searchMode === "hybrid" && initialFilters.timeline) {
    queryString.set("timeline", initialFilters.timeline);
  }
  queryString.set("page", String(initialFilters.page));

  const navigationQueryString = new URLSearchParams();
  if (initialFilters.q) navigationQueryString.set("q", initialFilters.q);
  if (initialFilters.discover) navigationQueryString.set("discover", initialFilters.discover);
  navigationQueryString.set("country", initialFilters.country);
  if (initialFilters.region) navigationQueryString.set("region", initialFilters.region);
  if (initialFilters.location) navigationQueryString.set("city", initialFilters.location);
  if (initialFilters.jobType) navigationQueryString.set("job_type", initialFilters.jobType);
  if (initialFilters.workplaceType) navigationQueryString.set("workplace_type", initialFilters.workplaceType);
  if (initialFilters.experienceLevel) navigationQueryString.set("experience_level", initialFilters.experienceLevel);
  if (initialFilters.searchMode === "hybrid") navigationQueryString.set("mode", "hybrid");
  if (initialFilters.searchMode === "hybrid" && initialFilters.timeline) {
    navigationQueryString.set("timeline", initialFilters.timeline);
  }
  navigationQueryString.set("page", String(initialFilters.page));

  const jobsQuery = useQuery({
    queryKey: ["jobs", queryString.toString()],
    queryFn: () =>
      apiRequest<JobList>("/search/jobs" + (queryString.size ? "?" + queryString : "")),
  });
  const recommendationsQuery = useQuery({
    queryKey: ["job-recommendations", user?.id],
    queryFn: () => apiRequest<JobRecommendations>("/recommendations/jobs?limit=6"),
    enabled: isDefaultJobSeekerFeed,
    staleTime: 5 * 60 * 1000,
  });
  const externalQueryString = new URLSearchParams();
  if (effectiveQuery) externalQueryString.set("q", effectiveQuery);
  externalQueryString.set("country", initialFilters.country);
  if (effectiveLocation) externalQueryString.set("location", effectiveLocation);
  if (initialFilters.jobType) externalQueryString.set("job_type", initialFilters.jobType);
  if (effectiveWorkplace) externalQueryString.set("workplace_type", effectiveWorkplace);
  if (effectiveExperience) externalQueryString.set("experience_level", effectiveExperience);
  const externalJobsQuery = useQuery({
    queryKey: ["external-jobs", externalQueryString.toString()],
    queryFn: () =>
      apiRequest<ExternalJobList>("/search/external-jobs?" + externalQueryString),
    enabled: Boolean(
      initialFilters.page === 1 &&
        effectiveQuery &&
        jobsQuery.data?.external_search_suggested,
    ),
    retry: 1,
  });
  const displayedJobs = jobsQuery.data
    ? [
        ...jobsQuery.data.items,
        ...(externalJobsQuery.data?.items ?? []).filter(
          (externalJob) =>
            !jobsQuery.data.items.some((localJob) => localJob.id === externalJob.id),
        ),
      ]
    : [];
  const manageJob = useMutation({
    mutationFn: ({ job, action }: { job: Job; action: "close" | "delete" }) =>
      apiRequest<void | Job>(`/jobs/${job.id}`, {
        method: action === "delete" ? "DELETE" : "PATCH",
        body: action === "close" ? JSON.stringify({ status: "closed" }) : undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (filters.q.trim()) params.set("q", filters.q.trim());
    if (filters.discover) params.set("discover", filters.discover);
    params.set("country", filters.country);
    if (filters.region) params.set("region", filters.region);
    if (filters.location.trim()) params.set("city", filters.location.trim());
    if (filters.jobType) params.set("job_type", filters.jobType);
    if (filters.workplaceType) params.set("workplace_type", filters.workplaceType);
    if (filters.experienceLevel) params.set("experience_level", filters.experienceLevel);
    params.set("page", "1");
    if (user?.role === "job_seeker" && filters.q.trim()) {
      void apiRequest<void>("/recommendations/events", {
        method: "POST",
        body: JSON.stringify({
          event_type: "search",
          query: filters.q.trim(),
          country_code: filters.country,
          location: [filters.location.trim(), filters.region].filter(Boolean).join(", ") || null,
        }),
      })
        .then(() => queryClient.invalidateQueries({ queryKey: ["job-recommendations"] }))
        .catch(() => undefined);
    }
    router.push("/jobs" + (params.size ? "?" + params : ""));
  };

  return (
    <div className="w-full min-w-0 space-y-8">
      <PageHeader
        eyebrow={user?.role === "recruiter" ? "Recruiting workspace" : "Job discovery"}
        title={user?.role === "recruiter" ? "Jobs" : "Find your next opportunity"}
        description={
          user?.role === "recruiter"
            ? "Publish roles and see the opportunities currently available on CirWork."
            : "Search open roles or describe what you want to the CirWork assistant."
        }
        action={
          user?.role === "recruiter" ? (
            <Button
              onClick={() => {
                setEditingJob(null);
                setShowCreate((value) => !value);
              }}
              className="h-11 rounded-xl"
            >
              <Plus aria-hidden="true" />
              Post a job
            </Button>
          ) : undefined
        }
      />

      {(showCreate || editingJob) && (
        <CreateJobPanel
          key={editingJob?.id ?? "new"}
          job={editingJob}
          onClose={() => {
            setShowCreate(false);
            setEditingJob(null);
          }}
        />
      )}

      <AiQueryInput
        placeholder="Ask CirWork to find a role, explain your options, or guide your next step..."
      />

      {user?.role === "job_seeker" && (
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-6">
          <div className="flex flex-wrap gap-2" aria-label="Job discovery views">
            <Button asChild variant={!initialFilters.discover ? "default" : "outline"} className="rounded-xl">
              <Link href="/jobs">All jobs</Link>
            </Button>
            {(Object.entries(discoveryCollections) as [DiscoveryCollectionKey, (typeof discoveryCollections)[DiscoveryCollectionKey]][]).map(([key, collection]) => (
              <Button key={key} asChild variant={initialFilters.discover === key ? "default" : "outline"} className="rounded-xl">
                <Link href={`/jobs?discover=${key}`}>{collection.label}</Link>
              </Button>
            ))}
          </div>
          {initialFilters.discover && (
            <div className="mt-5 rounded-2xl bg-gradient-to-br from-blue-950 to-blue-800 p-5 text-white sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-blue-100">
                  {initialFilters.discover === "emerging" ? <Sparkles className="size-5" aria-hidden="true" /> : <Rocket className="size-5" aria-hidden="true" />}
                </span>
                <div>
                  <h2 className="text-lg font-bold">{discoveryCollections[initialFilters.discover].label}</h2>
                  <p className="mt-1 text-sm leading-6 text-blue-100">{discoveryCollections[initialFilters.discover].description}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {discoveryCollections[initialFilters.discover].topics.map((topic) => {
                  const selected = initialFilters.q === topic.query;
                  const params = new URLSearchParams({ discover: initialFilters.discover, q: topic.query });
                  return (
                    <Link
                      key={topic.query}
                      href={`/jobs?${params}`}
                      className={selected ? "rounded-full bg-white px-3 py-2 text-sm font-bold text-blue-900" : "rounded-full bg-white/10 px-3 py-2 text-sm font-semibold text-blue-50 ring-1 ring-white/20 transition hover:bg-white/20"}
                    >
                      {topic.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      <form
        onSubmit={applyFilters}
        className="flex flex-wrap gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200"
      >
        <label className="relative w-full lg:min-w-72 lg:flex-[2_1_20rem]">
          <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-slate-400" />
          <Input
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            placeholder="Title, skill, or keyword"
            className="h-11 pl-9"
          />
        </label>
        <label className="relative w-full sm:min-w-44 sm:flex-1">
          <MapPin aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 size-4 text-slate-400" />
          <select
            value={filters.country}
            onChange={(event) =>
              setFilters({
                ...filters,
                country: event.target.value,
                region: "",
                location: "",
              })
            }
            className="h-11 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-ring/50"
            aria-label="Country"
          >
            {countryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {regionOptions.length > 0 && (
          <select
            value={filters.region}
            onChange={(event) => setFilters({ ...filters, region: event.target.value })}
            className="h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-ring/50 sm:min-w-40 sm:flex-1"
            aria-label={filters.country === "us" ? "State" : "Region"}
          >
            <option value="">
              {filters.country === "us" ? "All states" : "All UK regions"}
            </option>
            {regionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
        <Input
          value={filters.location}
          onChange={(event) => setFilters({ ...filters, location: event.target.value })}
          placeholder="City"
          aria-label="City"
          className="h-11 w-full sm:min-w-40 sm:flex-1"
        />
        <select
          value={filters.jobType}
          onChange={(event) => setFilters({ ...filters, jobType: event.target.value })}
          className="h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-ring/50 sm:min-w-40 sm:flex-1"
          aria-label="Job type"
        >
          <option value="">All job types</option>
          {jobTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select
          value={filters.workplaceType}
          onChange={(event) => setFilters({ ...filters, workplaceType: event.target.value })}
          className="h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-ring/50 sm:min-w-40 sm:flex-1"
          aria-label="Workplace"
        >
          <option value="">Any workplace</option>
          {workplaceOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          value={filters.experienceLevel}
          onChange={(event) => setFilters({ ...filters, experienceLevel: event.target.value })}
          className="h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-ring/50 sm:min-w-40 sm:flex-1"
          aria-label="Experience level"
        >
          <option value="">Any experience</option>
          {experienceLevelOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Button type="submit" className="h-11 w-full rounded-xl px-5 sm:w-auto sm:min-w-28">
          Search
        </Button>
      </form>

      {isDefaultJobSeekerFeed && (
        <section className="rounded-2xl bg-gradient-to-br from-blue-950 to-blue-800 p-5 text-white sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-200 uppercase">
                Personalized for you
              </p>
              <h2 className="mt-1 text-xl font-bold">Recommended opportunities</h2>
              <p className="mt-2 max-w-2xl text-sm text-blue-100">
                Based on your profile, preferences, searches, and application activity.
              </p>
            </div>
            <Link href="/profile" className="text-sm font-semibold text-blue-100 hover:text-white">
              Refine preferences →
            </Link>
          </div>
          {recommendationsQuery.isLoading && (
            <div className="mt-5 flex items-center gap-2 text-sm text-blue-100">
              <Loader2 className="size-4 animate-spin" /> Building your recommendations…
            </div>
          )}
          {recommendationsQuery.data?.items.length === 0 && (
            <p className="mt-5 rounded-xl bg-white/10 px-4 py-3 text-sm text-blue-50">
              Add target roles and skills to your profile to improve your recommendations.
            </p>
          )}
          {recommendationsQuery.data && recommendationsQuery.data.items.length > 0 && (
            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              {recommendationsQuery.data.items.map((item) => (
                <JobCard
                  key={item.job.id}
                  job={item.job}
                  recommendationReasons={item.reasons}
                  canManage={false}
                  busy={false}
                  onEdit={() => undefined}
                  onClose={() => undefined}
                  onDelete={() => undefined}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {jobsQuery.isLoading && <JobLoadingGrid />}
      {jobsQuery.isError && (
        <StatePanel
          title="We couldn't find any jobs right now"
          description="Please try again in a moment."
        />
      )}
      {manageJob.isError && (
        <StatePanel
          title="The job could not be updated"
          description="Please try again in a moment."
        />
      )}
      {externalJobsQuery.isFetching && (
        <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          Finding more opportunities that match your search...
        </div>
      )}
      {jobsQuery.data?.items.length === 0 &&
        !externalJobsQuery.isFetching &&
        displayedJobs.length === 0 &&
        !(isDefaultJobSeekerFeed && recommendationsQuery.isLoading) &&
        !(
          isDefaultJobSeekerFeed &&
          (recommendationsQuery.data?.items.length ?? 0) > 0
        ) && (
        <StatePanel
          title={isDefaultJobSeekerFeed ? "New roles are on the way" : "No roles matched this search"}
          description={
            isDefaultJobSeekerFeed
              ? "We are refreshing opportunities for your profile. Check back shortly or search for a specific role."
              : "Try a broader title, remove a filter, or ask CirWork to suggest another direction."
          }
        />
      )}
      {jobsQuery.data && displayedJobs.length > 0 && (
        <div>
          <p className="mb-4 text-sm font-semibold text-slate-500">
            {jobsQuery.data.total + (externalJobsQuery.data?.items.length ?? 0)} open {jobsQuery.data.total + (externalJobsQuery.data?.items.length ?? 0) === 1 ? "role" : "roles"}
          </p>
          <div className="grid gap-4 xl:grid-cols-2">
            {displayedJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                canManage={job.source === "direct" && user?.role === "recruiter" && user.id === job.recruiter_id}
                busy={manageJob.isPending}
                onEdit={() => {
                  setShowCreate(false);
                  setEditingJob(job);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onClose={() => {
                  if (window.confirm("Close this job listing?")) {
                    manageJob.mutate({ job, action: "close" });
                  }
                }}
                onDelete={() => {
                  if (window.confirm("Delete this job permanently?")) {
                    manageJob.mutate({ job, action: "delete" });
                  }
                }}
              />
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <Button
              variant="outline"
              disabled={!jobsQuery.data.has_previous}
              onClick={() => {
                const params = new URLSearchParams(navigationQueryString);
                params.set("page", String(initialFilters.page - 1));
                router.push("/jobs?" + params);
              }}
            >
              Previous
            </Button>
            <span className="text-sm text-slate-500">
              Page {jobsQuery.data.page} of {Math.max(jobsQuery.data.total_pages, 1)}
            </span>
            <Button
              variant="outline"
              disabled={!jobsQuery.data.has_next}
              onClick={() => {
                const params = new URLSearchParams(navigationQueryString);
                params.set("page", String(initialFilters.page + 1));
                router.push("/jobs?" + params);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function JobCard({
  job,
  recommendationReasons,
  canManage,
  busy,
  onEdit,
  onClose,
  onDelete,
}: {
  job: Job;
  recommendationReasons?: string[];
  canManage: boolean;
  busy: boolean;
  onEdit: () => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const salary =
    job.salary_min !== null && job.salary_max !== null
      ? "$" + job.salary_min.toLocaleString() + " – $" + job.salary_max.toLocaleString()
      : "Salary not listed";
  const company =
    job.source === "external"
      ? job.external_company_name ?? "Company not specified"
      : job.recruiter?.company_name ?? job.recruiter?.full_name ?? "CirWork employer";
  const content = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
        <BriefcaseBusiness aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        {recommendationReasons && recommendationReasons.length > 0 && (
          <p className="mb-2 text-xs font-semibold text-blue-700">
            {recommendationReasons.join(" · ")}
          </p>
        )}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-950 group-hover:text-blue-700">{job.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{company}</p>
          </div>
          <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{job.job_type}</span>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden="true" className="size-4 text-blue-600" />{job.location}</span>
          <span className="font-semibold text-slate-700">{salary}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{workplaceOptions.find((option) => option.value === job.workplace_type)?.label}</span>
          {job.experience_levels.map((level) => (
            <span key={level} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{experienceLevelOptions.find((option) => option.value === level)?.label ?? level}</span>
          ))}
        </div>
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{job.description}</p>
      </div>
    </>
  );
  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5">
      <Link href={"/jobs/" + job.id} className="flex items-start gap-4 p-5">{content}</Link>
      <div className="flex justify-end border-t border-slate-100 px-5 py-3">
        {!canManage ? (
          <Button asChild className="w-full sm:w-auto"><Link href={"/jobs/" + job.id}>View job details</Link></Button>
        ) : null}
      </div>
      {canManage && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <Button type="button" variant="outline" disabled={busy} onClick={onEdit}>Edit</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Close</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={onDelete}>Delete</Button>
        </div>
      )}
    </article>
  );
}

function CreateJobPanel({ job, onClose }: { job: Job | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: job?.title ?? "",
    skills: job?.skills.join(", ") ?? "",
    description: job?.description ?? "",
    requirements: job?.requirements ?? "",
    location: job?.location ?? "",
    country_code: job?.country_code ?? "us",
    job_type: job?.job_type ?? ("full-time" as JobType),
    workplace_type: job?.workplace_type ?? ("on-site" as WorkplaceType),
    salary_min: job?.salary_min?.toString() ?? "",
    salary_max: job?.salary_max?.toString() ?? "",
    experience_levels: job?.experience_levels ?? (["entry", "mid"] as JobExperienceLevel[]),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest<Job>(job ? `/jobs/${job.id}` : "/jobs", {
        method: job ? "PATCH" : "POST",
        body: JSON.stringify({
          ...form,
          skills: form.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
          salary_min: form.salary_min ? Number(form.salary_min) : null,
          salary_max: form.salary_max ? Number(form.salary_max) : null,
        }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      onClose();
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
      className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6"
    >
      <div className="mb-5">
        <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">
          {job ? "Manage listing" : "New listing"}
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-950">
          {job ? "Edit job" : "Post a job"}
        </h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          required
          minLength={2}
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
          placeholder="Job title"
          className="h-11"
        />
        <select
          value={form.country_code}
          onChange={(event) => setForm({ ...form, country_code: event.target.value })}
          className="h-11 rounded-md border border-input bg-white px-3 text-sm"
          aria-label="Country"
        >
          {countryOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <Input
          required
          value={form.location}
          onChange={(event) => setForm({ ...form, location: event.target.value })}
          placeholder="Location"
          className="h-11"
        />
        <select
          value={form.job_type}
          onChange={(event) => setForm({ ...form, job_type: event.target.value as JobType })}
          className="h-11 rounded-md border border-input bg-white px-3 text-sm"
        >
          {jobTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select
          value={form.workplace_type}
          onChange={(event) => setForm({ ...form, workplace_type: event.target.value as WorkplaceType })}
          className="h-11 rounded-md border border-input bg-white px-3 text-sm"
          aria-label="Workplace"
        >
          {workplaceOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <Input
          required
          value={form.skills}
          onChange={(event) => setForm({ ...form, skills: event.target.value })}
          placeholder="Skills (comma separated)"
          className="h-11"
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            min={0}
            value={form.salary_min}
            onChange={(event) => setForm({ ...form, salary_min: event.target.value })}
            placeholder="Min salary"
            className="h-11"
          />
          <Input
            type="number"
            min={0}
            value={form.salary_max}
            onChange={(event) => setForm({ ...form, salary_max: event.target.value })}
            placeholder="Max salary"
            className="h-11"
          />
        </div>
        <fieldset className="md:col-span-2">
          <legend className="text-sm font-semibold text-slate-800">Experience levels</legend>
          <p className="mt-1 text-xs text-slate-500">Choose every experience level eligible for this opportunity.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {experienceLevelOptions.map((option) => {
              const selected = form.experience_levels.includes(option.value);
              return (
                <label
                  key={option.value}
                  className={
                    selected
                      ? "cursor-pointer rounded-full border border-blue-600 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                      : "cursor-pointer rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-300"
                  }
                >
                  <input
                    type="checkbox"
                    value={option.value}
                    checked={selected}
                    onChange={() =>
                      setForm({
                        ...form,
                        experience_levels: selected
                          ? form.experience_levels.filter((value) => value !== option.value)
                          : [...form.experience_levels, option.value],
                      })
                    }
                    className="sr-only"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
        <Textarea
          required
          minLength={20}
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
          placeholder="Describe the role"
          className="min-h-28 md:col-span-2"
        />
        <Textarea
          required
          minLength={10}
          value={form.requirements}
          onChange={(event) => setForm({ ...form, requirements: event.target.value })}
          placeholder="Skills and experience required"
          className="min-h-24 md:col-span-2"
        />
      </div>
      {mutation.isError && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          The job could not be published. Check the fields and try again.
        </p>
      )}
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={mutation.isPending || form.experience_levels.length === 0 || !form.skills.trim()}
        >
          {mutation.isPending ? "Saving..." : job ? "Save changes" : "Publish job"}
        </Button>
      </div>
    </form>
  );
}

function StatePanel({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <Sparkles aria-hidden="true" className="mx-auto size-6 text-blue-600" />
      <h2 className="mt-4 font-bold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

function JobLoadingGrid() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      ))}
    </div>
  );
}

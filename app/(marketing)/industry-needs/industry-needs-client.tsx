"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CalendarClock,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/api-client";
import { useAuthStore } from "@/lib/store/auth-store";
import type { IndustryNeed, IndustryNeedList } from "@/lib/types";

type NeedDraft = {
  title: string;
  industry: string;
  location: string;
  roles: string;
  skills: string;
  timeframe: string;
  description: string;
};

const EMPTY_DRAFT: NeedDraft = {
  title: "",
  industry: "",
  location: "",
  roles: "",
  skills: "",
  timeframe: "",
  description: "",
};

function splitValues(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function IndustryNeedsClient() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<NeedDraft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState<IndustryNeed | null>(null);

  const query = useQuery({
    queryKey: ["industry-needs", search, page],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), page_size: "12" });
      if (search) params.set("q", search);
      return apiRequest<IndustryNeedList>(`/industry-needs?${params}`);
    },
  });

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        title: draft.title.trim(),
        industry: draft.industry.trim(),
        location: draft.location.trim() || null,
        roles_needed: splitValues(draft.roles),
        skills_needed: splitValues(draft.skills),
        timeframe: draft.timeframe.trim() || null,
        description: draft.description.trim(),
      };
      return apiRequest<IndustryNeed>(
        editing ? `/industry-needs/${editing.id}` : "/industry-needs",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
    },
    onSuccess: () => {
      setDraft(EMPTY_DRAFT);
      setEditing(null);
      setPage(1);
      void queryClient.invalidateQueries({ queryKey: ["industry-needs"] });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/industry-needs/${id}`, { method: "DELETE" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["industry-needs"] }),
  });

  const startEditing = (need: IndustryNeed) => {
    setEditing(need);
    setDraft({
      title: need.title,
      industry: need.industry,
      location: need.location ?? "",
      roles: need.roles_needed.join(", "),
      skills: need.skills_needed.join(", "),
      timeframe: need.timeframe ?? "",
      description: need.description,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
      <div className="max-w-3xl">
        <p className="text-sm font-bold tracking-[0.14em] text-blue-600 uppercase">Workforce signals</p>
        <h1 className="mt-3 text-4xl font-bold tracking-[-0.04em] text-slate-950 sm:text-5xl">
          What industries need next
        </h1>
        <p className="mt-5 text-lg leading-8 text-slate-600">
          Recruiters can share the roles and skills their industries need, helping job seekers, schools, and public organisations prepare.
        </p>
      </div>

      {user?.role === "recruiter" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
          className="mt-10 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-8"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">Recruiter contribution</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-950">
                {editing ? "Update industry need" : "Share an industry need"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Share a clear need that other people can understand and act on.
              </p>
            </div>
            {editing && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditing(null);
                  setDraft(EMPTY_DRAFT);
                }}
              >
                Cancel editing
              </Button>
            )}
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <Field label="Headline">
              <Input required minLength={3} maxLength={160} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Skilled technicians needed for clean-energy projects" className="h-11" />
            </Field>
            <Field label="Industry">
              <Input required minLength={2} maxLength={100} value={draft.industry} onChange={(event) => setDraft({ ...draft, industry: event.target.value })} placeholder="Renewable energy" className="h-11" />
            </Field>
            <Field label="Location">
              <Input maxLength={160} value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Country, state, or city" className="h-11" />
            </Field>
            <Field label="Expected timeframe">
              <Input maxLength={80} value={draft.timeframe} onChange={(event) => setDraft({ ...draft, timeframe: event.target.value })} placeholder="Next 12 months" className="h-11" />
            </Field>
            <Field label="Roles needed" hint="Separate multiple roles with commas.">
              <Input value={draft.roles} onChange={(event) => setDraft({ ...draft, roles: event.target.value })} placeholder="Solar technician, Project manager" className="h-11" />
            </Field>
            <Field label="Skills needed" hint="Separate multiple skills with commas.">
              <Input value={draft.skills} onChange={(event) => setDraft({ ...draft, skills: event.target.value })} placeholder="Electrical systems, Safety compliance" className="h-11" />
            </Field>
            <Field label="Why this is needed" className="md:col-span-2">
              <Textarea required minLength={10} maxLength={2000} rows={4} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Explain the need and what schools, job seekers, or workforce partners should know." />
            </Field>
          </div>

          {save.isError && <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">The industry need could not be saved. Please check the fields and try again.</p>}
          <div className="mt-6 flex justify-end">
            <Button type="submit" disabled={save.isPending} className="h-11 rounded-xl px-5">
              <Plus aria-hidden="true" />
              {save.isPending ? "Saving..." : editing ? "Save changes" : "Publish need"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-10 flex flex-col gap-4 rounded-2xl bg-blue-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-bold">Recruiters can share what their industries need</h2>
            <p className="mt-2 text-sm leading-6 text-blue-100">Create a recruiter account to publish roles, skills, and workforce priorities.</p>
          </div>
          {!user && <Button asChild variant="secondary" className="shrink-0"><Link href="/auth/signup?role=recruiter">Create recruiter account</Link></Button>}
        </div>
      )}

      <section className="mt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">Published industry needs</h2>
            <p className="mt-2 text-sm text-slate-600">Browse what employers say they will need from the workforce.</p>
          </div>
          <form
            className="flex w-full max-w-md gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSearch(searchDraft.trim());
            }}
          >
            <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Search industry, role, skill..." className="h-11 bg-white" />
            <Button type="submit" className="h-11"><Search aria-hidden="true" />Search</Button>
          </form>
        </div>

        {query.isLoading && <div className="mt-6 grid gap-5 md:grid-cols-2"><div className="h-72 animate-pulse rounded-2xl bg-slate-200" /><div className="h-72 animate-pulse rounded-2xl bg-slate-200" /></div>}
        {query.isError && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Industry needs could not be loaded. Please try again.</p>}
        {query.data?.items.length === 0 && <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm text-slate-500">No industry needs matched this search.</div>}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {query.data?.items.map((need) => (
            <article key={need.id} className="flex h-full flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{need.industry}</span>
                  <h3 className="mt-4 text-xl font-bold leading-7 text-slate-950">{need.title}</h3>
                  <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-slate-500"><Building2 className="size-4 text-blue-600" />{need.company_name}</p>
                </div>
                {user?.id === need.recruiter_id && (
                  <div className="flex shrink-0 gap-1">
                    <Button type="button" variant="ghost" size="icon" onClick={() => startEditing(need)} aria-label="Edit industry need"><Pencil aria-hidden="true" /></Button>
                    <Button type="button" variant="ghost" size="icon" disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this industry need?")) remove.mutate(need.id); }} aria-label="Delete industry need"><Trash2 aria-hidden="true" /></Button>
                  </div>
                )}
              </div>
              <p className="mt-5 flex-1 text-sm leading-7 text-slate-600">{need.description}</p>
              <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm text-slate-600 sm:grid-cols-2">
                {need.location && <p className="inline-flex items-center gap-2"><MapPin className="size-4 text-blue-600" />{need.location}</p>}
                {need.timeframe && <p className="inline-flex items-center gap-2"><CalendarClock className="size-4 text-blue-600" />{need.timeframe}</p>}
              </div>
              {need.roles_needed.length > 0 && <TagGroup icon={UsersRound} label="Roles" values={need.roles_needed} />}
              {need.skills_needed.length > 0 && <TagGroup icon={Wrench} label="Skills" values={need.skills_needed} />}
            </article>
          ))}
        </div>

        {query.data && query.data.total_pages > 1 && (
          <div className="mt-8 flex items-center justify-between">
            <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="text-sm font-medium text-slate-500">Page {page} of {query.data.total_pages}</span>
            <Button type="button" variant="outline" disabled={page >= query.data.total_pages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        )}
      </section>
    </div>
  );
}

function Field({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={className ?? "block"}>
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function TagGroup({ icon: Icon, label, values }: { icon: typeof UsersRound; label: string; values: string[] }) {
  return (
    <div className="mt-5">
      <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-500 uppercase"><Icon className="size-4 text-blue-600" />{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">{values.map((value) => <span key={value} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{value}</span>)}</div>
    </div>
  );
}

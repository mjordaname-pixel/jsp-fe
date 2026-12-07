export type IndustryNeed = {
  id: string;
  recruiter_id: string;
  company_name: string;
  title: string;
  industry: string;
  location: string | null;
  roles_needed: string[];
  skills_needed: string[];
  timeframe: string | null;
  description: string;
  created_at: string;
  updated_at: string;
};

export type IndustryNeedList = {
  items: IndustryNeed[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type UserRole = "job_seeker" | "recruiter";
export type ExperienceLevel = "entry" | "mid" | "senior" | "lead" | "executive";

export type User = {
  id: string;
  is_active: boolean;
  email_verified_at: string | null;
  email: string;
  role: UserRole;
  full_name: string;
  location: string | null;
  skills: string[] | null;
  experience_level: ExperienceLevel | null;
  preferences: Record<string, unknown>;
  company_name: string | null;
  company_logo_url: string | null;
  created_at: string;
  updated_at: string;
};

export type AuthResponse = {
  access_token: string;
  token_type: "bearer";
  user: User;
};

export type SignupVerificationResponse = {
  requires_email_verification: true;
  email: string;
};

export type SignupResponse = AuthResponse | SignupVerificationResponse;

export type JobType =
  | "full-time"
  | "part-time"
  | "contract"
  | "internship"
  | "freelance"
  | "fractional";
export type WorkplaceType = "on-site" | "hybrid" | "remote";
export type JobExperienceLevel = "entry" | "mid" | "senior" | "lead" | "executive";

export type Job = {
  id: string;
  recruiter_id: string | null;
  source: "direct" | "external";
  external_company_name: string | null;
  apply_url: string | null;
  posted_at: string | null;
  title: string;
  skills: string[];
  description: string;
  requirements: string;
  location: string;
  country_code: string;
  job_type: JobType;
  workplace_type: WorkplaceType;
  experience_levels: JobExperienceLevel[];
  salary_min: number | null;
  salary_max: number | null;
  status: "open" | "closed";
  created_at: string;
  updated_at: string;
  recruiter: {
    id: string;
    full_name: string;
    company_name: string | null;
    company_logo_url: string | null;
  } | null;
};

export type JobList = {
  items: Job[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
  semantic_available?: boolean;
  external_search_suggested?: boolean;
};

export type ExternalJobList = {
  items: Job[];
  cached: boolean;
};

export type JobApplication = {
  id: string;
  job_id: string;
  applicant_id: string;
  resume_id: string | null;
  phone_number: string;
  cover_note: string | null;
  status: "submitted" | "reviewing" | "shortlisted" | "rejected" | "withdrawn";
  created_at: string;
  updated_at: string;
};

export type JobApplicant = {
  id: string;
  applicant_id: string;
  full_name: string;
  email: string;
  location: string | null;
  skills: string[];
  experience_level: ExperienceLevel | null;
  resume_id: string | null;
  resume_file_name: string | null;
  phone_number: string;
  cover_note: string | null;
  status: "submitted" | "reviewing" | "shortlisted" | "rejected" | "withdrawn";
  created_at: string;
};

export type Resume = {
  id: string;
  file_name: string;
  content_type: string;
  skills: string[];
  experience_level: ExperienceLevel | null;
  recruiter_visible: boolean;
  indexing_status: "pending" | "indexed";
  created_at: string;
  updated_at: string;
};

export type Candidate = {
  id: string;
  user_id: string;
  full_name: string;
  location: string | null;
  skills: string[];
  experience_level: ExperienceLevel | null;
  score: number;
  indexing_status: "pending" | "indexed";
};

export type CandidateList = {
  items: Candidate[];
  total: number;
  page: number;
  page_size: number;
  semantic_available: boolean;
};

export type QueryResponse = {
  intent: "job_search" | "faq" | "assistant_redirect" | "general";
  answer: string;
  redirect_url: string | null;
  assistant: string | null;
};

export type TalentAction = {
  id: string;
  title: string;
  completed: boolean;
};

export type TalentWorkspace = {
  identify_talent: TalentAction[];
  attract_talent: TalentAction[];
  support_talent: TalentAction[];
  retain_talent: TalentAction[];
  create_value: TalentAction[];
};

export type JobPreferences = {
  target_roles: string[];
  job_types: JobType[];
  workplace_types: WorkplaceType[];
  preferred_country: string;
  preferred_locations: string[];
  salary_min: number | null;
  salary_max: number | null;
  career_goals: string;
  support_needs: string[];
};

export type RecommendedJob = {
  job: Job;
  score: number;
  reasons: string[];
};

export type JobRecommendations = {
  items: RecommendedJob[];
  generated_at: string;
  cached: boolean;
  semantic_available: boolean;
  personalization_signals: string[];
};

export type MessageRead = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  retrieved_context?: {
    resources?: Array<{
      id?: string;
      title: string;
      category: string;
      description: string;
      location: string | null;
      country_code?: string | null;
      source_url: string;
    }>;
    relevant_jobs?: Array<{
      id: string;
      title: string;
      location: string;
      job_type: string;
      workplace_type: string;
      skills: string[];
    }>;
    candidates?: Array<{
      resume_id: string;
      user_id: string;
      full_name: string;
      skills: string[];
      experience_level: string | null;
      location: string | null;
      score: number;
    }>;
    web_sources?: Array<{
      title: string;
      url: string;
    }>;
    personalization?: { history_summary: string };
    [key: string]: unknown;
  };
};

export type AssistantChatResponse = {
  conversation_id: string;
  message: MessageRead;
};

export type ConversationSummary = {
  id: string;
  assistant_type:
    | "resume"
    | "career"
    | "candidate-review"
    | "support"
    | "hiring-retention";
  created_at: string;
  updated_at: string;
  preview: string | null;
};

export type ConversationDetail = {
  conversation: ConversationSummary;
  messages: MessageRead[];
};

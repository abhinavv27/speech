export type ReviewStatus = "draft" | "in_review" | "approved" | "rejected";
export type ReviewerRole = "deaf_isl_signer" | "isl_interpreter";

export type SignReviewer = {
  id: string;
  role: ReviewerRole;
  reviewedAt: string;
  decision: "approve" | "request_changes" | "reject";
  notes?: string;
};

export type BonePose = {
  bone: string;
  rotation: [number, number, number];
};

export type SignKeyframe = {
  atMs: number;
  poses: BonePose[];
  facialMarkers?: Record<string, number>;
};

export type SignClip = {
  id: string;
  gloss: string;
  dialect: string;
  meaning: string;
  animationAsset: string;
  assetSha256: string;
  source: { creator: string; url?: string; capturedWithConsent: boolean };
  license: { name: string; url: string; redistributionAllowed: boolean };
  durationMs: number;
  keyframes: SignKeyframe[];
  nonManualMarkers: Record<string, string>;
  review: { status: ReviewStatus; reviewers: SignReviewer[] };
};

export type DemoPhrase = {
  id: string;
  text: string;
  gloss: string[];
  keywords: string[];
  contentStatus: "illustrative_only";
};

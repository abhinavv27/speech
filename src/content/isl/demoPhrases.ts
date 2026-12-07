import type { DemoPhrase, SignClip } from "./types";

// These are text-matching examples, not signer-reviewed ISL translations.
export const DEMO_PHRASES: DemoPhrase[] = [
  { id: "demo-hello", text: "Hello, how are you?", gloss: ["HELLO", "YOU", "HOW"], keywords: ["hello", "how are you"], contentStatus: "illustrative_only" },
  { id: "demo-thanks", text: "Thank you", gloss: ["THANK-YOU"], keywords: ["thank", "thanks"], contentStatus: "illustrative_only" },
  { id: "demo-repeat", text: "Please repeat that", gloss: ["PLEASE", "REPEAT"], keywords: ["repeat", "again"], contentStatus: "illustrative_only" },
  { id: "demo-understand", text: "I understand", gloss: ["I", "UNDERSTAND"], keywords: ["understand", "got it"], contentStatus: "illustrative_only" },
];

// Empty until licensed sign media and Deaf signer/interpreter review are recorded.
export const SIGN_CLIPS: SignClip[] = [];

export function isPlaybackApproved(clip: SignClip) {
  const reviewers = clip.review.reviewers;
  const signerApproved = reviewers.some((reviewer) => reviewer.role === "deaf_isl_signer" && reviewer.decision === "approve");
  const interpreterApproved = reviewers.some((reviewer) => reviewer.role === "isl_interpreter" && reviewer.decision === "approve");
  const validDigest = /^[a-f0-9]{64}$/i.test(clip.assetSha256);
  const permittedAssetPath = /^\/assets\/isl\/[a-z0-9/_-]+\.(glb|vrm|mp4|webm)$/i.test(clip.animationAsset);
  const isVideo = /\.(mp4|webm)$/i.test(clip.animationAsset);
  const keyframesValid = clip.durationMs > 0
    && (isVideo || clip.keyframes.length > 0)
    && clip.keyframes.every((frame) => frame.atMs >= 0 && frame.atMs <= clip.durationMs
      && frame.poses.every((pose) => pose.bone.length > 0 && pose.rotation.every(Number.isFinite)));
  return clip.review.status === "approved"
    && signerApproved
    && interpreterApproved
    && clip.source.capturedWithConsent
    && clip.license.redistributionAllowed
    && validDigest
    && permittedAssetPath
    && keyframesValid
    && clip.source.creator.trim().length > 0
    && clip.license.name.trim().length > 0
    && Boolean(clip.license.url);
}

export function getPlayableClip(gloss: string) {
  return SIGN_CLIPS.find((clip) => clip.gloss === gloss && isPlaybackApproved(clip));
}

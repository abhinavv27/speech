from __future__ import annotations

import argparse
import csv
import json
import platform
import statistics
import sys
from datetime import datetime, timezone
from importlib.metadata import version
import time
import unicodedata
from collections import defaultdict
from pathlib import Path


def normalize(text: str) -> list[str]:
    normalized = unicodedata.normalize("NFKC", text).casefold()
    return "".join(char if char.isalnum() or char.isspace() else " " for char in normalized).split()


def edit_distance(reference: list[str], hypothesis: list[str]) -> int:
    previous = list(range(len(hypothesis) + 1))
    for i, ref_token in enumerate(reference, 1):
        current = [i]
        for j, hyp_token in enumerate(hypothesis, 1):
            current.append(min(current[-1] + 1, previous[j] + 1, previous[j - 1] + (ref_token != hyp_token)))
        previous = current
    return previous[-1]


def percentile(values: list[float], p: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, round((len(ordered) - 1) * p))]


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate Faster-Whisper WER and inference latency on consented speech samples.")
    parser.add_argument("manifest", type=Path, help="CSV with audio, reference, language, and consent_verified columns")
    parser.add_argument("--model", default="small", choices=("base", "small", "medium", "large-v3"))
    parser.add_argument("--device", default="cpu", choices=("cpu", "cuda"))
    parser.add_argument("--compute-type", default="int8")
    parser.add_argument("--output", type=Path, default=Path("speech-eval-report.json"))
    args = parser.parse_args()

    from faster_whisper import WhisperModel

    model_load_started = time.perf_counter()
    model = WhisperModel(args.model, device=args.device, compute_type=args.compute_type)
    model_load_seconds = time.perf_counter() - model_load_started
    groups: dict[str, dict[str, object]] = defaultdict(lambda: {"errors": 0, "reference_words": 0, "latency_seconds": [], "audio_seconds": []})
    rows = []
    manifest_root = args.manifest.resolve().parent
    with args.manifest.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if row.get("consent_verified", "").strip().lower() != "true":
                raise SystemExit("Refusing to evaluate a row without consent_verified=true")
            audio_path = (manifest_root / row["audio"]).resolve()
            if not audio_path.is_file():
                raise SystemExit(f"Audio file not found: {audio_path}")
            lang = row["language"].strip()
            cohort = row.get("cohort", lang).strip() or lang
            reference = normalize(row["reference"])
            start = time.perf_counter()
            segments, info = model.transcribe(str(audio_path), language=lang, beam_size=5, vad_filter=True, condition_on_previous_text=False)
            decoded = list(segments)  # Faster-Whisper decodes lazily; consume before stopping the timer.
            hypothesis = " ".join(segment.text for segment in decoded)
            latency = time.perf_counter() - start
            audio_seconds = float(info.duration or 0)
            errors = edit_distance(reference, normalize(hypothesis))
            group = groups[cohort]
            group["errors"] = int(group["errors"]) + errors
            group["reference_words"] = int(group["reference_words"]) + len(reference)
            group["latency_seconds"].append(latency)  # type: ignore[union-attr]
            group["audio_seconds"].append(audio_seconds)  # type: ignore[union-attr]
            rows.append({"sample_id": row.get("sample_id", audio_path.stem), "language": lang, "cohort": cohort, "reference_words": len(reference), "word_errors": errors, "wer": errors / max(1, len(reference)), "latency_seconds": latency, "audio_seconds": audio_seconds, "real_time_factor": latency / max(audio_seconds, 0.001), "hypothesis": hypothesis})

    summary = {}
    for cohort, group in groups.items():
        latencies = group["latency_seconds"]
        summary[cohort] = {"language_code": next(row["language"] for row in rows if row["cohort"] == cohort), "samples": len(latencies), "reference_words": group["reference_words"], "wer": int(group["errors"]) / max(1, int(group["reference_words"])), "latency_mean_seconds": statistics.mean(latencies), "latency_p50_seconds": percentile(latencies, 0.50), "latency_p95_seconds": percentile(latencies, 0.95), "mean_real_time_factor": statistics.mean(row["real_time_factor"] for row in rows if row["cohort"] == cohort)}
    report = {"timestamp_utc": datetime.now(timezone.utc).isoformat(), "python": sys.version, "platform": platform.platform(), "faster_whisper_version": version("faster-whisper"), "model_load_seconds": model_load_seconds, "model": args.model, "device": args.device, "compute_type": args.compute_type, "method": "word-level Levenshtein WER after Unicode normalization; latency includes decode wall time and excludes model initialization", "by_language": summary, "samples": rows}
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

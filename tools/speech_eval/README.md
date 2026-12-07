# Speech benchmark

Use only recordings with documented participant consent. Keep audio and the completed manifest local and out of public Git. The benchmark stops if any row does not set `consent_verified=true`.

```powershell
.\.venv\Scripts\python.exe tools\speech_eval\evaluate.py .\private-eval\manifest.csv --model small --device cpu --compute-type int8 --output .\private-eval\report.json
```

CSV columns: `sample_id,audio,language,reference,consent_verified`. Audio paths are relative to the manifest. Use language codes `en`, `hi`, `bn`, `ta`, `te`, `mr`; Hinglish can use `hi` but report it as a separate cohort in the manifest/analysis. WER is word-level edit distance divided by reference token count after Unicode normalization. Reports include per-language WER, mean/p50/p95 decode wall time, and real-time factor. These measurements are inference-only and exclude model load time; measure end-to-end live latency separately on target Windows machines. Include multiple speakers, accents, recording conditions, and enough samples per language before drawing conclusions.

Do not publish participant audio, transcripts, or identifiers. Publish only aggregate metrics with model/device versions, sample counts, consent summary, and methodology. This tool does not certify transcription accuracy.

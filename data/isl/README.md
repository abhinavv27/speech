# ISL dataset and evaluation starter

This repository does not include sign recordings or a trained ISL recognition model. Keep the data pipeline consent-first and signer-aware; do not upload recordings without explicit informed consent and a compatible license.

## Collection record

Use `samples.template.csv` to register metadata only. Store video in a controlled, access-restricted location, not this public repo. Dataset rows need consent status, license, signer pseudonym, camera conditions, label, gloss/meaning, regional variant, and reviewer status. Do not put names, contact details, or raw identity data in the CSV.

## Evaluation plan

- Split by signer, never randomly by frame. A signer must not occur in both training and evaluation partitions.
- Keep an untouched signer-independent test partition.
- Report top-1 and top-5 accuracy, per-class precision/recall/F1, confusion matrix, abstention rate, and end-to-end latency.
- Report results by lighting, camera, signing speed, and regional variant where consent and sample size allow.
- Publish dataset version, consent/licensing summary, model hash, environment, and reproducible command with every score.
- A model score does not establish translation quality. Deaf ISL signers must review comprehension and failure cases.

No recognition badge should be displayed until this protocol has been run on a consented dataset and externally reviewed.

## Experimental LSTM baseline

The Sign input page exports consent-confirmed sequences with signer pseudonym and region. Install optional research packages with pip install -r tools/speech_eval/requirements-isl.txt, then run:

`powershell
.\.venv\Scripts\python.exe tools\speech_eval\train_sign_model.py .\private-eval\landmarks --output .\private-eval\isl-sequence-model.pt
`

The trainer holds out whole signers, refuses samples without explicit consent metadata, requires each class to appear in both partitions, and reports top-1, coverage, abstention-conditioned accuracy, and confusion matrix. Its small-data model is experimental and is not loaded by the live application. Do not treat its score as an ISL quality claim. Independent Deaf ISL signer comprehension review remains required.

# ISL content review and contribution guide

Aster does not ship invented or unreviewed sign animations as ISL. The four visible phrase mappings are illustrative UI examples only. The playable sign catalog is intentionally empty until actual assets and review records exist.

## Required review record

Every sign clip must include:

- ISL gloss, meaning, context, dialect/region, and known variants.
- A signer-created or signer-approved source asset with explicit consent for this use.
- Asset attribution, redistribution license, and SHA-256 digest.
- Timing/keyframes and non-manual markers (for example, facial or head movement) where applicable.
- Approval from at least one Deaf ISL signer and one qualified ISL interpreter.
- Date and reviewer identifiers, with no sensitive personal information in the public catalog.

`src/content/isl/types.ts` defines the record; `isPlaybackApproved` is the gate. Do not bypass it in the UI. A record must not be playable merely because its gloss resembles an English word.

## How to contribute

1. Work with Deaf ISL signers and interpreters on the phrase's meaning and natural signing.
2. Obtain documented informed consent covering recording, model/animation creation, redistribution, and future product use.
3. Preserve regional variants and disagreement rather than overwriting them with one canonical form.
4. Add the clip and its metadata, record the asset digest, and request both reviewer roles.
5. Evaluate comprehension with signers who did not create the clip before including it in a release.

No sign clip or training dataset should be added without consent and a compatible license. Aster's procedural 3D figure is a stage placeholder; it is not a validated signer or interpreter.

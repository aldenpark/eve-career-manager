# Fitting import boundary

The app accepts no live EVE fitting write. The first fitting-library primitive is a pure parser for the EFT clipboard format described by [CCP's Fitting Formats guide](https://developers.eveonline.com/docs/guides/fitting/).

## Supported now

- `[Ship name, fitting name]` headers;
- low, medium, high, rig, subsystem and service blocks;
- `/offline` as preserved source metadata;
- quantity suffixes such as `Mining Drone I x2` and `Tritanium x42`;
- explicit `[Empty <name> slot]` markers;
- user-entered provenance and warnings for incomplete or ambiguous input.
- an optional exact-name resolution pass against the pinned public ship/module catalogues.

The parser does not put raw fit text into public generated data, Firestore, Apps Script logs or fixtures containing private characters. It returns structured local data that a later fitting-library UI can validate against the pinned public module and ship catalogues.

## Deliberate limits

The EFT format can omit empty slot sections, and a single quantity block does not identify whether its contents are drones or cargo. The parser reports those cases as `partial` and keeps the rows in `unclassifiedItems`; it never guesses. A later resolver may use public SDE type IDs/names to classify items, but localization and duplicate names must remain explicit.

Resolution is intentionally exact after Unicode/whitespace normalization. Unknown or duplicate names remain unresolved, and inventory rows are not treated as modules. A fit whose hull and slot modules all resolve uniquely can be applied to the local resource checker; quantities are multiplied for CPU, powergrid, calibration, slot and hardpoint counts. This is not fit legality: module-to-ship restrictions, charges, subsystem/mode rules, clone/account restrictions, rig size, capacitor behavior and full Dogma simulation remain separate checks. The existing read-only resource/structure validator continues to report `unknown` when source evidence is missing.

## Private saved fits

The fitting panel can save user-entered EFT text for the configured owner in the private Firestore path `owners/{ownerUid}/fits/{fitId}`. The persisted record is allowlisted to the fit name, raw EFT text, parser status, source labels and update timestamp. It contains no EVE token, Google credential, character snapshot or generated public catalogue data. Parsing and SDE resolution still happen in the browser; saving does not write to EVE.

Firestore Rules restrict this collection to the configured owner and reject extra fields, non-user-entered sources, invalid parser states, names over 80 characters and raw text over 20,000 characters. The browser does not load a public fit list and treats malformed stored records as unavailable. This is a bounded personal library, not a legal-fit validator or a shared fitting service.


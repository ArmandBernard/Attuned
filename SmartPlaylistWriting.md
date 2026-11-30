# Writing smart playlists: status and open items

The back-end writer is done: `PlaylistWriter.ApplyPatch` edits a smart playlist's name, limit, live updating and rules in
the library XML. The API controller, the DTOs that can read rules, and front end editing are not started.

The code documents the bytes (`CriteriaLayout.cs`, `InfoWriter.cs`, `BooleanStorage`, `RatingScale`). This file only
records what the code can't say.

## What has been checked against iTunes

Generated from scratch, `Smart Info` and `Smart Criteria` match what iTunes wrote for every smart playlist that has been
compared: 52 from an old library, plus TEST playlists made in iTunes on purpose (kept as fixtures in
`iTunesParserTests/Xml/TestPlaylists/`). There are two exceptions, and neither is a mistake in the writer: `Smart Info`
byte 21 (below), and the order of a rule and a group in the same list, which `Conjunction` doesn't keep (the encoder
takes the existing criteria to keep it).

Every field the dialog offers is supported. Not everything has been seen in a playlist, though:

- **Numbers:** Plays, Skips, BPM, Bit Rate, Duration, Sample Rate, Year, Track Number, Season, Compilation are assumed to
  be plain numbers like the ones that were checked (Rating, Size, Disc Number as a range, Movement Number, Album Rating).
  Size is in bytes, and the dialog's megabytes are 1,048,576 bytes. The units for Duration, Sample Rate and Bit Rate
  are unknown. The other operators for Disc Number are untried.
- **Dates:** only "in the range", "greater than" and "in the last" have been seen, not "is" and "less than".
- **Lists:** Love and iCloud Status. Album Love is assumed to use the same values as Love. Media kinds Podcast and
  iTunes Extras are stored as one of a list, and iTunes U is taken to be the same from iTunes' code only.
- **Limits:** only Items has been seen as a unit (the rest are from iTunes' code), and "match only ticked items"
  (`Smart Info` byte 12) has never been seen set.
- **Sort Artist** (0x50): the field is real, and the name is inferred.

To check one: make a playlist whose name starts with "TEST", save the library, and add the playlist's `<dict>` (up to the
end of `Smart Criteria`) to `Xml/TestPlaylists/` and to `SmartPlaylistTestData.SmartPlaylists`. That gives it the
from-scratch, unchanged-patch and validator tests.

## `Smart Info` byte 21

It is 0 in some playlists and 1 in others (18 of 63 in the newer library) and doesn't follow anything saved with the
playlist. Every playlist made fresh in iTunes has 0, so new playlists get 0, and editing keeps what is there.

A read of iTunes 12.13.12.3's code (static, nothing was run, so inferred) found one place that sets it: the upgrade of a
library saved by an older version, which adds a group of Media Kind rules to ordinary smart playlists that didn't have
one. The new and edit dialogs add that group themselves, when a kind of media is chosen at the top, and leave the byte at 0.
With "all media" there is no group and the rules are directly in the top list.

This matters for creating playlists: the shape iTunes makes is all of [any of the Media Kind rules, all of the person's
rules] (Music is Music and Music Video), unless it is for all media. The front end hides those rules
(`Conjunctions.tsx`), so creating needs to add the group, and editing needs to keep it.

## Found in iTunes' code but not handled

Inferred from the code, never seen in a playlist:

- Operator bytes `0x20` (used for Rating) and `0x80` (for Disc Number), which `Operator` doesn't have. The dialog makes
  neither for a rating.
- Variant `8` on some Media Kind rules, which `RuleVariant` doesn't have, and a Media Kind `0x8000` with no name. The
  parser throws on an unknown media kind.
- Field ids with no names that the dialog doesn't offer (the highest is `0xEC`). They look like cloud or sync features,
  and the parser throws on a rule that uses one.
- The list header's byte 14 (set if the conjunction has bit 1), which nothing sets.
- There is no table of operators allowed per field, so the validator checks by kind of rule.

The code analysis was wrong about booleans: it said iTunes builds "is 1" or "is 0" with a positive sign. A playlist
iTunes wrote shows what the dialog does, which is in `BooleanStorage`.

## Running the tests that need a private library

The tests in `Xml/SmartPlaylistRealLibraryTests.cs` and the other real-library tests are `[Explicit]` and `LocalOnly`.
They read a real library, which isn't in source control (`/*.xml` is ignored). The test project copies
`iTunes Music Library.xml` from the repo root to the output as `iTunesMusicLibrary.xml` when it exists:

    dotnet test iTunesParserTests/iTunesParserTests.csproj --filter "Category=LocalOnly"

## Next steps

1. **API:** a `PATCH /Playlist/{id}` that follows `TrackController.Patch` (`[RequireWritable]`, a locked read-modify-write
   like `TrackWriter`, cache invalidation), a patch DTO that can read rules (the rule DTOs only write today), and DTO to
   model converters. Call `ConjunctionValidator.Validate` and `LimitValidator.Validate` first and return their errors as
   validation errors. The paths go under `RuleConjunction.` and `Limit.`, and the limit's are `Limit`'s property names,
   which the DTO may rename.
2. **`Playlist Items`**, the saved list of tracks, isn't recomputed when the rules change. Clear it, leave it for iTunes
   to rebuild, or write a rule evaluator.
3. **Creating playlists:** `InfoWriter.Encode(smartInfo)` and `CriteriaEncoder.Encode` are ready, but adding the playlist
   element to the XML (ids, persistent id, key order) isn't done, and nothing has been imported into iTunes yet to see it
   accept a generated playlist. That is the check that would settle everything above.
4. **Front end editing.**

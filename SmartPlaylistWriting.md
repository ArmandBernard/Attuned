# Writing smart playlists: where we are

Notes for picking up the work on editing and creating smart playlists. The back-end writer is done and tested. The
controller, DTOs and front end are not started.

## What exists

All in `iTunesParser/`:

| Piece | What it does |
|---|---|
| `Playlists/CriteriaLayout.cs` | **The byte layout of `Smart Criteria`**, documented at the top of the file, with the names of the offsets. Shared by the parser and the encoder. |
| `Playlists/CriteriaEncoder.cs` | `Conjunction` to the bytes of `Smart Criteria`. The inverse of `CriteriaParser`. |
| `Validation/ConjunctionValidator.cs` | Finds everything that stops rules being stored (operator or sign that doesn't suit the rule, range without an end, date or time span that can't be stored, unknown list value, rules about playlists). Returns every problem with a path such as `SubConjunctions[0].Rules[1]`. The encoder calls it and throws `InvalidConjunctionException` if there are any. |
| `Validation/LimitValidator.cs` | The same for a limit: unit and way of selecting must exist, amount can't be below 0. `InfoWriter.SetLimit` calls it and throws `InvalidLimitException`. |
| `Playlists/InfoWriter.cs` | Sets values in the 112 bytes of `Smart Info` (limit, live updating, matching). The inverse of `InfoHelper`. |
| `Xml/PlaylistWriter.cs` | `ApplyPatch(doc, id, PlaylistPatch)` edits a playlist in the XML document in place. Follows `TrackListWriter`. |
| `Data/PlaylistPatch.cs` | Partial update: name, limit, live updating, rules. A `null` rules value turns matching off and keeps the saved rules. |
| `Xml/PlistDataFormatter.cs` | Writes base64 `<data>` text with the line length and indentation of the text it replaces. |
| `Xml/PlistDictWriter.cs` | Set or remove a key in a plist dict. Moved out of `TrackListWriter` so both writers share it. |

Parser fixes that were needed so the writer and parser agree:

- **Strings** are a byte length followed by big endian UTF-16. The parser used to read them with a one-byte shifted
  little endian read, which only works for Latin-1.
- **Dates** are an unsigned count of seconds since 1904. The parser used to treat them as milliseconds.

## What is proven

Proven by comparing with smart playlists iTunes wrote (the 52 in the old test library, and the "TEST" playlists made in
iTunes on 2026-11-28):

- **`Smart Info`:** generated from scratch it matches iTunes except for byte 21 (see below).
- **`Smart Criteria`:** generated from scratch it matches iTunes for every playlist, except that the order of rules and
  groups within one list can differ (see below).
- Rules that have been checked against iTunes output: strings (is, contains, starts with, ends with, and negated),
  ratings (every operator the dialog offers: is, is not, greater than, less than, in the range), absolute dates (range
  and greater than), "in the last N days/weeks/months" (and negated), media kind (every kind the dialog offers) and
  location lists, playlist rules (is and is not), booleans (Ticked, Purchased and Has Artwork, true and false), Japanese
  text in a string (stored as big endian UTF-16), a Disc Number range, "match any" in the group that holds the person's
  rules, Size in bytes (the dialog's only unit is megabytes, which are 1,048,576 bytes each), the fields Album Love, Album Rating, Movement
  Name, Movement Number and Work, nesting to three levels, all/any.
- Editing keeps every `Smart Info` byte that is not understood, so an edit never loses anything iTunes put there.

## What is NOT proven

These have not been compared with iTunes output. Some are written from a read of iTunes' own code (see the next
section), which is better than a guess but is not the same as seeing iTunes write them.

- **Numbers:** Plays, Skips, BPM, Bit Rate, Duration, Year, Track Number, Compilation. Ratings, Size, a Disc Number
  range and Movement Number are proven, and the others are assumed to be stored the same way. The code builds them
  unscaled, so a rule on Duration or Sample Rate should hold the plain number, but what units the dialog shows for
  those has not been checked. Size is in bytes, so 3000 MB is more than 4 bytes hold, which the parser used to get
  wrong.
- **Lists:** Love, iCloud Status. (Media Kind and Location are proven.)
- **Dates:** "is" and "less than" (only "range" and "greater than" are proven).
- **Limits:** only the defaults (25 items, random) and "most played" have been compared. iTunes' code confirms the five
  units and their numbers. "Match only checked items" and "least" rather than "most" are written from the known byte
  offsets (bytes 12 and 13), whose meaning the code didn't make clear, and which have never been seen set.
- **Sort Artist** (field 0x50) was added because iTunes' code has a string field there and it fills the gap among the
  other sort fields. The name is inferred.
- **"Any" at the very top of the criteria.** When a kind of media is chosen, the person's rules are in a group inside
  the top list, which is why "match any" has been seen on that group but the top list has always been "all". It only
  has the person's rules directly in it when "all media" is chosen. The byte is the same one, so it should work.

### `Smart Info` byte 21

It is 0 in some playlists and 1 in others (18 of the 63 in the newer library). It does not follow the rules, sort
order, limit, live updating, number of tracks, or any other key saved with the playlist. Every playlist made fresh in
iTunes (the three "TEST Byte 21" playlists) has 0, so new playlists are generated with 0.

**What iTunes' code says (inferred, not confirmed).** A subagent read iTunes 12.13.12.3's `iTunes.exe` (static
analysis only, nothing was run) and found the only place that sets this byte to 1. It is in the code that runs when
iTunes loads a library that was saved by an older version (the same code that mentions `Migration.plist`). For each
ordinary smart playlist whose rules don't mention Media Kind, it works out the kind of the playlist's tracks, adds a
group of Media Kind rules in front of the existing rules, and sets the byte. The "new playlist" and "edit" dialogs add
the same group themselves, when a kind of media is chosen at the top of the dialog (with "all media" there is no
group, and the rules are directly under the top), and leave the byte at 0. That fits what we see: every playlist with the byte set has a Media
Kind group first, but so do most with it unset, and the built-in playlists (Music, Films and so on) don't have it set.
It was not found being read, apart from copying it, so nothing seems to treat it differently afterwards.

What follows for writing playlists:
- New playlists get 0, and editing keeps whatever is there, which is what `InfoWriter` does.
- The shape iTunes makes for a new playlist is all of [any of the Media Kind rules, all of the person's rules]. The
  kind group depends on the kind chosen in the dialog (Music is two rules, Music and Music Video), and there is no
  group for "all media". The front end already hides these rules (`Conjunctions.tsx`), so creating a playlist needs
  to add that group (unless it is for all media), and editing needs to keep it.
- A media kind rule for Podcast or iTunes Extras is stored as one of a list, and the parser reads it as "is" and the
  encoder writes "is" for these as one of a list. iTunes U is taken to be the same from iTunes' code.
- The rest of the info is plain copies of settings, with no other flags found. Byte 19 (always 7) is the number that
  iTunes' default for "selected by" is stored as in a second place (bytes 16 to 19), not a flag.

What has not been checked: whether the migration is the only way to get a 1, and which iTunes version the library
version it compares with belongs to.

### What else iTunes' code says

Two static analyses of iTunes 12.13.12.3's `iTunes.exe` (nothing was run; the findings are inferred from the code)
gave the above, and:

- **Seen and now used:** the group flag (a rule prefix's byte 8 is 1 for a group, now named `PREFIX_GROUP`), the
  constant list header bytes and the playlist rule layout. The analysis of the booleans did not match what the dialog
  writes: it said iTunes builds one as "is 1" or "is 0" with a positive sign, but that is one function for building
  rules. In a playlist that iTunes wrote, false is a rule that "is" a number and true is the same rule negated, with
  the number 1 for Ticked and 0 for Purchased and Has Artwork (see `BooleanStorage`). Everything else from the analysis
  that has been checked against iTunes output has matched.
- **Not in our tables, and not understood:**
  - **Operators:** iTunes' code also uses operator bytes `0x20` (for Rating) and `0x80` (for Disc Number). Our
    `Operator` doesn't have them. Every operator the dialog offers for a rating is one we have, so `0x20` is not
    something the dialog makes. A Disc Number range doesn't use `0x80`, and the other Disc Number operators have not
    been tried.
  - **Variants:** variant `8` is used for some Media Kind rules, and `RuleVariant` doesn't have it.
  - **Fields:** string fields `0x11`, `0x68`, `0x90`, `0x91`, `0x94`, `0x95`, `0x9F`, `0xA0`, and many number
    fields (`0x14`, `0x1A`, `0x1B`, `0x1C`, `0x1E`, `0x20` to `0x22`, `0x24`, `0x2A` to `0x30`, `0x35`,
    `0x3A`, `0x3B`, `0x49`, `0x4D`, `0x5A`, `0x5B`, `0x60` to `0x67`, `0x75`, `0x76`, `0x7D`, `0x88`,
    `0x8D`, `0x8E`, `0x97`, `0x9C`, `0x9E`, `0xA1` to `0xA7`, `0xBF`, `0xE9`, `0xEC`). The code has no
    names and only says string or number, so the parser still throws on a rule that uses one. iTunes itself builds rules
    on `0x1E`, `0x4D`, `0x8D`, `0xA4`, `0xBF`, `0xE5`, `0xE6`, `0xE9` and `0x93`, probably for cloud or sync
    features, not for the playlists a person makes. The highest field is `0xEC`.
  - **Media Kind:** `0x8000` is a valid kind with no name.
  - There is **no table of which operators each field allows**, so the validator checks by kind of rule, not by field.
- **Not determined:** the units of Duration, Sample Rate and Bit Rate in the dialog (Size is in bytes), and the meaning of the
  list header's byte 14 (set if the conjunction has bit 1, which nothing seen sets).

The details are in a scratch file (`ituneslook2b/findings.md` in the session's scratchpad), which is not kept in the
repository because it quotes the code.

### Fields in the dialog

Every field in the dialog's list (49 fields) is in our tables. Five were missing, and a playlist made in iTunes with a
rule on each gave their ids: **Album Love** `0x9C` (a list, with the same values as Love), **Album Rating** `0x5A`
(stars, stored like a rating), **Movement Name** `0xA0` and **Work** `0x9F` (strings), and **Movement Number**
`0xA1` (a number). The other names differ from ours only in spelling: Ticked is `Checked`, Time is `Duration`, Disc
Number is `DiskNumber`, Content Rating is probably `VideoRating`. We also have `Podcast` (0x39), which the dialog
doesn't offer. Because the dialog has no other fields, the unnamed ids listed above are not something a person can
make in a smart playlist.

### Known limitation: order of rules and groups

iTunes lets a rule come before or after a group in the same list. `Conjunction` keeps rules and groups in separate lists,
so it forgets the order. The old library had both orders. `CriteriaEncoder.Encode` takes the playlist's existing
criteria as an optional second argument, and uses it to keep the order of any list whose number of rules and groups has
not changed. A new playlist gets rules first. Fixing this properly means putting the order in the model, which also
affects the DTOs and front end.

## Tests

Run everything that does not need a private library:

    dotnet test iTunesParserTests/iTunesParserTests.csproj

(336 tests at the time of writing.)

| File | Covers |
|---|---|
| `Playlists/CriteriaEncoderTests.cs` | Bytes against what iTunes wrote, hand-built bytes, every rule type, ordering |
| `Validation/ConjunctionValidatorTests.cs`, `LimitValidatorTests.cs` | Accept everything iTunes wrote, and each way a value can be rejected, with paths |
| `Playlists/InfoWriterTests.cs` | Known bytes, unknown bytes are kept, from-scratch output against iTunes, validation |
| `Xml/PlaylistWriterTests.cs` | Patching, the document being unchanged for no-op patches and failures, layout of the data text |
| `Xml/TestPlaylists/*.xml` | Playlists saved by iTunes. The four `Test*.xml` were made on purpose, and have their track lists removed. |
| `Xml/TestPlaylists/SmartPlaylistTestData.cs` | Shared fixtures and helpers to build criteria by hand |
| `Playlists/EncodedCriteria.cs`, `EncodedInfo.cs` | Read encoded bytes by the names the format gives them, so tests say what is stored instead of where. Their offsets are written separately from the code under test on purpose. |

### Tests that need the private library

`Xml/SmartPlaylistRealLibraryTests.cs` (and the older real library tests) are `[Explicit]` and `LocalOnly`. They read a
real library, which is not in source control (`/*.xml` is ignored). The test project copies
`iTunes Music Library.xml` from the repo root to the output folder as `iTunesMusicLibrary.xml` when it exists. To run
them:

    dotnet test iTunesParserTests/iTunesParserTests.csproj --filter "Category=LocalOnly"

They check, for every smart playlist in the library: `Smart Info` re-encodes exactly, criteria generated from scratch
matches iTunes (except for order), criteria re-encoded with the order hint matches exactly, and applying a playlist's
own values with `PlaylistWriter` changes nothing in the saved file.

Note that `iTunesParserTests/iTunesMusicLibrary.xml` (the old copy, 52 smart playlists) was deleted, and a manual test
that used it needs it put back.

## Playlists still wanted from iTunes

Make smart playlists with these rules, then export the library (or save it, as the root `iTunes Music Library.xml` is
a copy of the live file) and compare. Name them starting with "TEST".

1. Numbers: Plays, Skips, BPM, Bit Rate, Duration, Year, Track Number, Compilation. For Duration, Sample Rate and
   Bit Rate use a value that shows what unit it is stored in. For Disc Number try the operators other than the range
   (is, greater than, less than), since iTunes' code uses an operator we don't have (`0x80`). Rating and Size are done.
2. (Done: Ticked, Purchased and Has Artwork, true and false, are checked against iTunes output.)
3. Lists: Kind, Love, Cloud Status, and Location with "is not". Also a Media Kind other than the ones we have.
4. (Done: "Playlist is X" and "is not" are checked against iTunes output.)
5. Dates: Date Added, Last Played and Last Skipped with "is" and "is before".
6. Limits: every unit, every "selected by" option with both most and least variants, "match only checked items", live
   updating off, and a limit with rule matching off.
7. Top level "any", and a list with a group before a rule and another with a rule before a group.
8. (Done: Japanese text.)
9. For byte 21: it would settle it to open an old library backup in iTunes (the "Previous iTunes Libraries" or
   CopyTrans backups) and see whether playlists without a Media Kind group get one, with the byte set.

For each one, the quickest check is to add the playlist to the fixtures as an XML file in `Xml/TestPlaylists/` (a
playlist's `<dict>` up to the end of `Smart Criteria`) and list it in `SmartPlaylistTestData.SmartPlaylists`. That
gives it all of the from-scratch and unchanged-patch tests.

## Next steps

1. Compare the playlists above, fix whatever the encoder gets wrong, and move rules from "not proven" to "proven".
2. Back-end for the web API: a `PATCH /Playlist/{id}` that follows `TrackController.Patch` (`[RequireWritable]`, a
   locked read-modify-write in a `PlaylistWriter`-using class like `TrackWriter`, cache invalidation), a patch DTO that
   can read rules (the rule DTOs only write today), and DTO to model converters. Call `ConjunctionValidator.Validate`
   and `LimitValidator.Validate` before the writer and return their errors as validation errors (the paths go under
   `RuleConjunction.` and `Limit.`, and the limit's are the names of `Limit`'s properties, which the DTO renames). `Dtos.ts` is regenerated by building
   `AttunedWeb`.
3. `Playlist Items` (the saved list of tracks) is not recomputed after the rules change. Decide whether to clear it,
   leave it for iTunes to rebuild, or write a rule evaluator.
4. Creating new smart playlists: the encoders are written for it (`InfoWriter.Encode(smartInfo)` and
   `CriteriaEncoder.Encode`), but adding the playlist element to the XML (ids, persistent id, key order) is not done.
5. Front end editing.

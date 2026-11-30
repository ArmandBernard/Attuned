using iTunesParserTests.Xml.TestPlaylists;
using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;
using iTunesSmartParser.Data.Rules;
using iTunesSmartParser.Fields;
using iTunesSmartParser.Playlists;
using iTunesSmartParser.Validation;

namespace iTunesParserTests.Playlists;

[TestFixture]
public class CriteriaEncoderTests
{
    private static Conjunction And(IList<IRule> rules, params Conjunction[] groups) =>
        new(ConjunctionType.And, groups, rules);

    private static Conjunction Or(IList<IRule> rules, params Conjunction[] groups) =>
        new(ConjunctionType.Or, groups, rules);

    private static IList<IRule> Rules(params IRule[] rules) => rules;

    private static EncodedRule OnlyRule(byte[] criteria) => new EncodedCriteria(criteria).Rules.Single();

    private static void AssertRoundTrips(Conjunction conjunction) =>
        CriteriaParser.Parse(CriteriaEncoder.Encode(conjunction)).Should()
            .BeEquivalentTo(conjunction, options => options.IncludingAllRuntimeProperties());

    #region matching what iTunes writes

    [TestCaseSource(typeof(SmartPlaylistTestData), nameof(SmartPlaylistTestData.SmartPlaylists))]
    public void Encode_GivenWhatTheParserReadsFromITunes_GivesTheSameBytes(string playlistXml)
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(playlistXml);

        var result = CriteriaEncoder.Encode(CriteriaParser.Parse(criteria));

        result.Should().Equal(criteria);
    }

    [Test]
    public void Encode_GivenAStringRule_HasTheBytesITunesGives()
    {
        // built by hand, from what was found by comparing the criteria of real playlists
        var expected = SmartPlaylistTestData.ListOfRules(1, false,
            SmartPlaylistTestData.StringRule(field: 0x04, sign: 1, @operator: 2, "Waveshaper"));

        var result = CriteriaEncoder.Encode(And(Rules(
            new StringRule(StringFields.Artist, Operator.Contains, Sign.StringPositive, "Waveshaper"))));

        result.Should().Equal(expected);
    }

    [Test]
    public void Encode_GivenNestedGroups_HasTheLengthsOfTheGroupsInThem()
    {
        var result = CriteriaEncoder.Encode(And(Rules(),
            Or(Rules(new StringRule(StringFields.Genre, Operator.Is, Sign.StringPositive, "Jazz")))));

        var criteria = new EncodedCriteria(result);
        criteria.Length.Should().Be(result.Length, "everything in the bytes is a rule");

        // the group is a rule that has a list of its own, and says how many bytes the list has
        var group = criteria.Rules.Should().ContainSingle().Which;
        group.Field.Should().Be(0);
        group.DataLength.Should().Be(group.List.Length);
        // the list in it is any, with one rule
        group.List.Type.Should().Be(ConjunctionType.Or);
        group.List.Rules.Should().ContainSingle();
    }

    #endregion

    #region strings

    [TestCase("")]
    [TestCase("Waveshaper")]
    [TestCase("Ünïcödé")]
    [TestCase("日本語のアーティスト")]
    [TestCase("Fish & Chips <3 \"quoted\"")]
    [TestCase("emoji 😀 and 𝄞")]
    public void Encode_GivenAString_ReadsBackTheSame(string value) =>
        AssertRoundTrips(And(Rules(new StringRule(StringFields.Album, Operator.Contains, Sign.StringPositive, value))));

    [Test]
    public void Encode_GivenAStringWithCharactersOutsideLatin1_WritesBigEndianUtf16()
    {
        var result = CriteriaEncoder.Encode(And(Rules(
            new StringRule(StringFields.Artist, Operator.Is, Sign.StringPositive, "日本"))));

        // 日 is U+65E5, 本 is U+672C
        var rule = OnlyRule(result);
        rule.DataLength.Should().Be(4);
        rule.Data.Should().Equal(0x65, 0xE5, 0x67, 0x2C);
    }

    [Test]
    public void Parse_GivenAStringThatIsNotLatin1_ReadsIt()
    {
        var criteria = SmartPlaylistTestData.ListOfRules(2, false,
            SmartPlaylistTestData.StringRule(field: 0x04, sign: 1, @operator: 2, "日本語"),
            SmartPlaylistTestData.StringRule(field: 0x03, sign: 3, @operator: 4, "after"));

        var result = CriteriaParser.Parse(criteria);

        result.Rules.Should().BeEquivalentTo(new IRule[]
        {
            new StringRule(StringFields.Artist, Operator.Contains, Sign.StringPositive, "日本語"),
            new StringRule(StringFields.Album, Operator.Starts, Sign.StringNegative, "after"),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Parse_GivenARuleAboutSortArtist_ReadsIt()
    {
        // 0x50 is the only string field that iTunes has between the other fields that are for sorting
        var criteria = SmartPlaylistTestData.ListOfRules(1, false,
            SmartPlaylistTestData.StringRule(field: 0x50, sign: 1, @operator: 2, "Beatles"));

        CriteriaParser.Parse(criteria).Rules.Should().BeEquivalentTo(new IRule[]
        {
            new StringRule(StringFields.SortArtist, Operator.Contains, Sign.StringPositive, "Beatles")
        }, options => options.IncludingAllRuntimeProperties());
    }

    [TestCase(Operator.Is)]
    [TestCase(Operator.Contains)]
    [TestCase(Operator.Starts)]
    [TestCase(Operator.Ends)]
    public void Encode_GivenEachStringOperator_ReadsBackTheSame(Operator @operator) =>
        AssertRoundTrips(And(Rules(
            new StringRule(StringFields.Name, @operator, Sign.StringNegative, "x"))));

    #endregion

    #region numbers

    [Test]
    public void Encode_GivenARatingRange_StoresTwentyForEachStarUpToTheEndOfTheLastOne()
    {
        var result = CriteriaEncoder.Encode(And(Rules(
            new IntRule(IntFields.Rating, Operator.Other, Sign.IntPositive, 3, 5))));

        var rule = OnlyRule(result);
        rule.Variant.Should().Be(RuleVariant.Range);
        rule.FromValue.Should().Be(60);
        rule.ToValue.Should().Be(109);
    }

    [Test]
    public void Encode_GivenNoRating_StoresTheRangeFromZeroToNine() =>
        // it is how iTunes stores "not rated"
        OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new IntRule(IntFields.Rating, Operator.Other, Sign.IntPositive, 0, 0))))).ToValue.Should().Be(9);

    [TestCase(Operator.Greater, 29)] // above all of the 1 star ratings, as iTunes does
    [TestCase(Operator.Less, 20)] // below all of the 1 star ratings
    public void Encode_GivenARatingGreaterOrLessThan_StoresWhereTheStarsBegin(Operator @operator, int expected)
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new IntRule(IntFields.Rating, @operator, Sign.IntPositive, 1, null)))));

        rule.FromValue.Should().Be(expected);
        rule.ToValue.Should().Be(expected);
    }

    [Test]
    public void Parse_GivenTheRatingRulesITunesMakes_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestRatings"));

        var rules = CriteriaParser.Parse(criteria).SubConjunctions.Last().Rules;

        // every operator that the dialog has for a rating: is (no stars), is not, greater than, less than, and in the range
        rules.Should().BeEquivalentTo(new IRule[]
        {
            new IntRule(IntFields.Rating, Operator.Other, Sign.IntPositive, 0, 0),
            new IntRule(IntFields.Rating, Operator.Other, Sign.IntNegative, 1, 1),
            new IntRule(IntFields.Rating, Operator.Greater, Sign.IntPositive, 1, null),
            new IntRule(IntFields.Rating, Operator.Less, Sign.IntPositive, 5, null),
            new IntRule(IntFields.Rating, Operator.Other, Sign.IntPositive, 1, 5),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Parse_GivenTheRulesAboutPlaylistsITunesMakes_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestPlaylistIs"));

        var rules = CriteriaParser.Parse(criteria).SubConjunctions.Last().Rules;

        // "is not" the playlist with all of the downloaded music, then "is" two others
        rules.Should().BeEquivalentTo(new IRule[]
        {
            new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntNegative, "A4B3C2A30C16DE3A"),
            new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntPositive, "4C6FF7456A9154C3"),
            new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntPositive, "8ACA2FF55D61EB2F"),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Parse_GivenTheRulesOnTheFieldsThatWereMissing_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestMissingFields"));

        var rules = CriteriaParser.Parse(criteria).SubConjunctions.Last().Rules;

        // Album Love is Loved, Album Rating is 5 stars, Movement Name and Work contain nothing, Movement Number is 1
        rules.Should().BeEquivalentTo(new IRule[]
        {
            new DictionaryRule(DictionaryFields.AlbumLove, Operator.Is, Sign.IntPositive, "Loved"),
            new IntRule(IntFields.AlbumRating, Operator.Other, Sign.IntPositive, 5, 5),
            new StringRule(StringFields.MovementName, Operator.Contains, Sign.StringPositive, ""),
            new IntRule(IntFields.MovementNumber, Operator.Is, Sign.IntPositive, 1, null),
            new StringRule(StringFields.Work, Operator.Contains, Sign.StringPositive, ""),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [TestCase(Operator.Greater, 29)]
    [TestCase(Operator.Less, 20)]
    public void Encode_GivenAnAlbumRating_StoresStarsLikeARating(Operator @operator, int expected) =>
        OnlyRule(CriteriaEncoder.Encode(And(Rules(
                new IntRule(IntFields.AlbumRating, @operator, Sign.IntPositive, 1, null)))))
            .FromValue.Should().Be(expected);

    [Test]
    public void Encode_GivenAMovementNumber_IsNotScaledLikeARating() =>
        OnlyRule(CriteriaEncoder.Encode(And(Rules(
                new IntRule(IntFields.MovementNumber, Operator.Is, Sign.IntPositive, 3, null)))))
            .FromValue.Should().Be(3);

    [Test]
    public void Parse_GivenTheSizeRulesITunesMakes_ReadsThemInBytes()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestSize"));

        var rules = CriteriaParser.Parse(criteria).SubConjunctions.Last().Rules;

        // The dialog only has megabytes. It was given 5, 2000 and 10000, and a megabyte is 1,048,576 bytes. The last is
        // more than 4 bytes hold, and is "is not".
        rules.Should().BeEquivalentTo(new IRule[]
        {
            new IntRule(IntFields.Size, Operator.Greater, Sign.IntPositive, 5 * 1_048_576L, null),
            new IntRule(IntFields.Size, Operator.Less, Sign.IntPositive, 2000 * 1_048_576L, null),
            new IntRule(IntFields.Size, Operator.Is, Sign.IntNegative, 10_000 * 1_048_576L, null),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Parse_GivenTheJapaneseRulesITunesMakes_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestJapanese"));

        var conjunction = CriteriaParser.Parse(criteria);

        // Made with "all media" chosen and "match any of the rules", so the rules are directly in the top list, and it is
        // any. (When a kind of media is chosen they are in a group in it, and the top list is all.)
        conjunction.Type.Should().Be(ConjunctionType.Or);
        conjunction.SubConjunctions.Should().BeEmpty();

        // the artist contains 日本語, and the disc number is from 1 to 5
        conjunction.Rules.Should().BeEquivalentTo(new IRule[]
        {
            new StringRule(StringFields.Artist, Operator.Contains, Sign.StringPositive, "日本語"),
            new IntRule(IntFields.DiskNumber, Operator.Other, Sign.IntPositive, 1, 5),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Parse_GivenTheMediaKindRulesITunesMakes_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestMediaKind"));

        // Made with "all media" chosen, which has no group of media kind rules of its own. It has a rule for every kind
        // that the dialog offers. Podcast and iTunes Extras are stored as one of a list, and are read as "is".
        var conjunction = CriteriaParser.Parse(criteria);

        conjunction.SubConjunctions.Should().BeEmpty();
        conjunction.Rules.Should().BeEquivalentTo(new IRule[]
        {
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Music"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Music Video"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Movie"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "TV Show"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Podcast"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Audiobook"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Voice Memo"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "iTunes Extras"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Home Video"),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Parse_GivenTheDateRulesITunesMakes_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestDates"));

        var rules = CriteriaParser.Parse(criteria).SubConjunctions.Last().Rules;

        // chosen in iTunes as the whole of 28 November 2026, a time zone without daylight saving
        rules.Should().BeEquivalentTo(new IRule[]
        {
            new DateRule(DateFields.DateAdded, Operator.Other, Sign.IntPositive,
                new DateTime(2026, 11, 28, 0, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 11, 28, 23, 59, 59, DateTimeKind.Utc)),
            new DateRule(DateFields.LastSkipped, Operator.Greater, Sign.IntPositive,
                new DateTime(2026, 11, 28, 23, 59, 59, DateTimeKind.Utc), null),
            new TimeSpanRule(DateFields.DateModified, Operator.Other, Sign.IntNegative, TimeSpan.FromDays(1)),
            new TimeSpanRule(DateFields.LastPlayed, Operator.Other, Sign.IntPositive, TimeSpan.FromDays(14)),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [Test]
    public void Encode_GivenAnIntRuleThatIsNotARange_StoresTheValueAsBothEnds()
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new IntRule(IntFields.Plays, Operator.Greater, Sign.IntPositive, 25, null)))));

        rule.Operator.Should().Be(Operator.Greater);
        rule.FromValue.Should().Be(25);
        rule.ToValue.Should().Be(25);
    }

    [TestCase(Operator.Is, null)]
    [TestCase(Operator.Greater, null)]
    [TestCase(Operator.Less, null)]
    [TestCase(Operator.Other, 40L)]
    public void Encode_GivenEachIntOperator_ReadsBackTheSame(Operator @operator, long? valueB) =>
        AssertRoundTrips(And(Rules(
            new IntRule(IntFields.Year, @operator, Sign.IntNegative, 1999, valueB))));

    [TestCase(Operator.Is, null)]
    [TestCase(Operator.Other, 5L)]
    public void Encode_GivenRatings_ReadsBackTheSame(Operator @operator, long? valueB) =>
        AssertRoundTrips(And(Rules(new IntRule(IntFields.Rating, @operator, Sign.IntPositive, 2, valueB))));

    // Sizes are in bytes, so 3000 megabytes is more than a signed 4 byte number holds
    [TestCase(int.MaxValue)]
    [TestCase(2_147_483_648L)]
    [TestCase(3000 * 1_048_576L)]
    [TestCase(10_000_000_000L)]
    public void Encode_GivenALargeNumber_ReadsBackTheSame(long value) =>
        AssertRoundTrips(And(Rules(new IntRule(IntFields.Size, Operator.Greater, Sign.IntPositive, value, null))));

    [Test]
    public void Parse_GivenASizeOfMoreThanTwoGigabytes_ReadsAllOfTheNumber()
    {
        var criteria = SmartPlaylistTestData.ListOfRules(1, false,
            SmartPlaylistTestData.NumberRule((byte) IntFields.Size, 0, (byte) Operator.Greater, 3000 * 1_048_576L,
                3000 * 1_048_576L));

        CriteriaParser.Parse(criteria).Rules.Should().BeEquivalentTo(new IRule[]
        {
            new IntRule(IntFields.Size, Operator.Greater, Sign.IntPositive, 3000 * 1_048_576L, null)
        }, options => options.IncludingAllRuntimeProperties());
    }

    #endregion

    #region dates

    [Test]
    public void Encode_GivenADate_StoresSecondsSince1904()
    {
        // 1 Jan 2020 is 3,660,681,600 seconds after 1 Jan 1904
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(new DateRule(DateFields.DateModified, Operator.Greater,
            Sign.IntPositive, new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc), null)))));

        rule.FromValue.Should().Be(3660681600);
    }

    [Test]
    public void Parse_GivenADateInTheLastCentury_ReadsTheDate()
    {
        // 1 Jan 1970 is 2,082,844,800 seconds after 1 Jan 1904
        var criteria = CriteriaEncoder.Encode(And(Rules(new DateRule(DateFields.DateAdded, Operator.Less,
            Sign.IntPositive, new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc), null))));

        OnlyRule(criteria).FromValue.Should().Be(2082844800);
        ((DateRule) CriteriaParser.Parse(criteria).Rules.Single()).ValueA.Should()
            .Be(new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc));
    }

    [TestCase(Operator.Is, false)]
    [TestCase(Operator.Greater, false)]
    [TestCase(Operator.Less, false)]
    [TestCase(Operator.Other, true)]
    public void Encode_GivenEachDateOperator_ReadsBackTheSame(Operator @operator, bool isRange) =>
        AssertRoundTrips(And(Rules(new DateRule(DateFields.LastPlayed, @operator, Sign.IntNegative,
            new DateTime(2019, 6, 1, 12, 30, 15, DateTimeKind.Utc),
            isRange ? new DateTime(2021, 2, 3, 4, 5, 6, DateTimeKind.Utc) : null))));

    [Test]
    public void Encode_GivenALocalDate_StoresItAsTheSameMoment()
    {
        var local = new DateTime(2020, 6, 1, 12, 0, 0, DateTimeKind.Local);

        var result = CriteriaParser.Parse(CriteriaEncoder.Encode(And(Rules(
            new DateRule(DateFields.DateAdded, Operator.Is, Sign.IntPositive, local, null)))));

        ((DateRule) result.Rules.Single()).ValueA.ToUniversalTime().Should().Be(local.ToUniversalTime());
    }

    #endregion

    #region time spans

    [TestCase(2, TimeUnits.Months, 2 * 2628000)]
    [TestCase(2, TimeUnits.Weeks, 2 * 604800)]
    [TestCase(10, TimeUnits.Days, 10 * 86400)]
    public void Encode_GivenATimeSpan_StoresANumberOfTheLargestUnitThatFits(int number, TimeUnits unit, int seconds)
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(new TimeSpanRule(DateFields.LastPlayed, Operator.Other,
            Sign.IntPositive, TimeSpan.FromSeconds(seconds))))));

        rule.Variant.Should().Be(RuleVariant.TimeSpan);
        // the number of units before now, so below 0
        rule.FromDate.Should().Be(-number);
        // and how many seconds long a unit is
        rule.FromUnits.Should().Be((long) unit);
    }

    [Test]
    public void Encode_GivenATimeSpan_FillsTheUnusedValuesTheWayITunesDoes()
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(new TimeSpanRule(DateFields.DateAdded, Operator.Other,
            Sign.IntPositive, TimeSpan.FromDays(7))))));

        const long unused = 0x2dae2dae2dae2dae;
        rule.FromValue.Should().Be(unused);
        rule.ToValue.Should().Be(unused);
    }

    [TestCase(1)]
    [TestCase(3)]
    [TestCase(14)]
    [TestCase(30)]
    [TestCase(7 * 4)]
    [TestCase(91.25)] // 3 months
    public void Encode_GivenATimeSpan_ReadsBackTheSame(double days) =>
        AssertRoundTrips(And(Rules(new TimeSpanRule(DateFields.DateAdded, Operator.Other, Sign.IntNegative,
            TimeSpan.FromDays(days)))));

    #endregion

    #region booleans, lists of values and playlists

    [TestCase(BoolFields.Checked, Sign.IntPositive)]
    [TestCase(BoolFields.Purchased, Sign.IntNegative)]
    [TestCase(BoolFields.HasArtwork, Sign.IntPositive)]
    public void Encode_GivenABoolean_ReadsBackTheSame(BoolFields field, Sign sign) =>
        AssertRoundTrips(And(Rules(new BooleanRule(field, Operator.Is, sign))));

    [Test]
    public void Parse_GivenTheBooleanRulesITunesMakes_ReadsThem()
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(SmartPlaylistTestData.Load("TestBool"));

        // made in iTunes as "is false" and then "is true" for Ticked, Purchased and Has Artwork
        CriteriaParser.Parse(criteria).Rules.Should().BeEquivalentTo(new IRule[]
        {
            new BooleanRule(BoolFields.Checked, Operator.Is, Sign.IntNegative),
            new BooleanRule(BoolFields.Checked, Operator.Is, Sign.IntPositive),
            new BooleanRule(BoolFields.Purchased, Operator.Is, Sign.IntNegative),
            new BooleanRule(BoolFields.Purchased, Operator.Is, Sign.IntPositive),
            new BooleanRule(BoolFields.HasArtwork, Operator.Is, Sign.IntNegative),
            new BooleanRule(BoolFields.HasArtwork, Operator.Is, Sign.IntPositive),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    // In every field, true is the rule that is negated, and false is the one that isn't. Ticked is about 1, and the others
    // are about 0.
    [TestCase(BoolFields.Checked, Sign.IntPositive, Sign.IntNegative, 1)]
    [TestCase(BoolFields.Checked, Sign.IntNegative, Sign.IntPositive, 1)]
    [TestCase(BoolFields.Purchased, Sign.IntPositive, Sign.IntNegative, 0)]
    [TestCase(BoolFields.Purchased, Sign.IntNegative, Sign.IntPositive, 0)]
    [TestCase(BoolFields.HasArtwork, Sign.IntPositive, Sign.IntNegative, 0)]
    [TestCase(BoolFields.HasArtwork, Sign.IntNegative, Sign.IntPositive, 0)]
    public void Encode_GivenABoolean_StoresTrueAsTheNegatedRuleAboutTheFieldsNumber(BoolFields field, Sign sign,
        Sign storedSign, long value)
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(new BooleanRule(field, Operator.Is, sign)))));

        rule.Operator.Should().Be(Operator.Is);
        rule.Sign.Should().Be(storedSign);
        rule.FromValue.Should().Be(value);
        rule.ToValue.Should().Be(value);
    }

    // The value, then the sign that it is stored with, then what it is read as, for a field that is about 0.
    [TestCase(0, 0, Sign.IntNegative)] // "is 0": how iTunes stores false
    [TestCase(0, 2, Sign.IntPositive)] // "is not 0": how iTunes stores true
    [TestCase(1, 0, Sign.IntPositive)] // a rule about another number is read as the opposite
    [TestCase(1, 2, Sign.IntNegative)]
    public void Parse_GivenABoolean_ReadsItFromTheValueAndTheSign(long value, byte sign, Sign expected)
    {
        var criteria = SmartPlaylistTestData.ListOfRules(1, false,
            SmartPlaylistTestData.NumberRule(0x25, sign, 1, value, value));

        CriteriaParser.Parse(criteria).Rules.Should().BeEquivalentTo(new IRule[]
        {
            new BooleanRule(BoolFields.HasArtwork, Operator.Is, expected)
        }, options => options.IncludingAllRuntimeProperties());
    }

    [TestCase(DictionaryFields.MediaKind, "Podcast", Operator.Is)]
    [TestCase(DictionaryFields.MediaKind, "Music Video", Operator.Is)]
    [TestCase(DictionaryFields.MediaKind, "Undesired Music", Operator.Other)]
    [TestCase(DictionaryFields.Location, "iCloud", Operator.Is)]
    [TestCase(DictionaryFields.Location, "Computer", Operator.Other)]
    [TestCase(DictionaryFields.Love, "Loved", Operator.Is)]
    [TestCase(DictionaryFields.iCloudStatus, "Matched", Operator.Is)]
    public void Encode_GivenAValueFromAList_ReadsBackTheSame(DictionaryFields field, string value, Operator @operator) =>
        AssertRoundTrips(And(Rules(new DictionaryRule(field, @operator, Sign.IntPositive, value))));

    // Podcast and iTunes Extras are in a playlist that iTunes wrote, iTunes U is from reading iTunes' code
    [TestCase("Podcast", 0x4)]
    [TestCase("iTunes Extras", 0x10000)]
    [TestCase("iTunes U", 0x200000)]
    public void Encode_GivenIsForSomeMediaKinds_StoresOneOfAList(string kind, int number)
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, kind)))));

        rule.Operator.Should().Be(Operator.Other);
        rule.Variant.Should().Be(RuleVariant.AnyOf);
        rule.FromValue.Should().Be(number);
    }

    [TestCase("Music")]
    [TestCase("Movie")]
    [TestCase("Home Video")]
    public void Encode_GivenIsForOtherMediaKinds_StoresIs(string kind)
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, kind)))));

        rule.Operator.Should().Be(Operator.Is);
        rule.Variant.Should().Be(RuleVariant.None);
    }

    [Test]
    public void Parse_GivenAMediaKindStoredAsOneOfAList_ReadsIt_AsIsOnlyForTheKindsThatAreStoredThatWay()
    {
        var criteria = SmartPlaylistTestData.ListOfRules(2, false,
            SmartPlaylistTestData.NumberRule(0x3c, 0, 0, 4, 4, variant: 4), // Podcast
            SmartPlaylistTestData.NumberRule(0x3c, 2, 0, 0x208004, 0x208004, variant: 4)); // Undesired Music

        CriteriaParser.Parse(criteria).Rules.Should().BeEquivalentTo(new IRule[]
        {
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Is, Sign.IntPositive, "Podcast"),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Other, Sign.IntNegative, "Undesired Music"),
        }, options => options.IncludingAllRuntimeProperties().WithStrictOrdering());
    }

    [TestCase(Operator.Is, 0x01)]
    [TestCase(Operator.Other, 0x1021B1)]
    public void Encode_GivenMusic_UsesTheNumberThatTheKindOfRuleUses(Operator @operator, int expected)
    {
        // the playlist with all music, and a playlist that has been chosen to have music, say "Music" differently
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new DictionaryRule(DictionaryFields.MediaKind, @operator, Sign.IntPositive, "Music")))));

        rule.FromValue.Should().Be(expected);
        rule.Variant.Should().Be(@operator == Operator.Other ? RuleVariant.AnyOf : RuleVariant.None);
    }

    private const string PLAYLIST_ID = "0AB4B9146BF18882";
    private const long PLAYLIST_ID_NUMBER = 0x0AB4B9146BF18882;

    [TestCase(Sign.IntPositive)]
    [TestCase(Sign.IntNegative)]
    public void Encode_GivenARuleAboutAPlaylist_StoresTheIdAsANumberAtBothEnds(Sign sign)
    {
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(
            new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, sign, PLAYLIST_ID)))));

        rule.Field.Should().Be((int) PlaylistFields.PlaylistPersistentId);
        rule.Operator.Should().Be(Operator.Is);
        rule.Sign.Should().Be(sign);
        rule.FromValue.Should().Be(PLAYLIST_ID_NUMBER);
        rule.ToValue.Should().Be(PLAYLIST_ID_NUMBER);
    }

    [Test]
    public void Encode_GivenARuleAboutAPlaylist_HasTheBytesOfARuleWithANumber()
    {
        // from how iTunes builds a rule about a playlist: the id as the number, from and to
        var expected = SmartPlaylistTestData.ListOfRules(1, false,
            SmartPlaylistTestData.NumberRule(0x28, 0, 1, PLAYLIST_ID_NUMBER, PLAYLIST_ID_NUMBER));

        CriteriaEncoder.Encode(And(Rules(
                new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntPositive, PLAYLIST_ID))))
            .Should().Equal(expected);
    }

    [Test]
    public void Parse_GivenARuleAboutAPlaylist_ReadsTheId()
    {
        var criteria = SmartPlaylistTestData.ListOfRules(1, false,
            SmartPlaylistTestData.NumberRule(0x28, 2, 1, PLAYLIST_ID_NUMBER, PLAYLIST_ID_NUMBER));

        CriteriaParser.Parse(criteria).Rules.Should().BeEquivalentTo(new IRule[]
        {
            new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntNegative, PLAYLIST_ID)
        }, options => options.IncludingAllRuntimeProperties());
    }

    [TestCase("0000000000000000")]
    [TestCase("FFFFFFFFFFFFFFFF")]
    [TestCase("0AB4B9146BF18882")]
    public void Encode_GivenAPlaylistId_ReadsBackTheSame(string id) =>
        AssertRoundTrips(And(Rules(
            new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntPositive, id))));

    #endregion

    #region groups and order

    [Test]
    public void Encode_GivenAnyAndAll_ReadsBackTheSame() =>
        AssertRoundTrips(Or(Rules(new StringRule(StringFields.Genre, Operator.Is, Sign.StringPositive, "Jazz")),
            And(Rules(new IntRule(IntFields.Year, Operator.Greater, Sign.IntPositive, 1990, null),
                    new IntRule(IntFields.Year, Operator.Less, Sign.IntPositive, 2000, null)),
                Or(Rules(new StringRule(StringFields.Artist, Operator.Starts, Sign.StringPositive, "A"),
                    new StringRule(StringFields.Artist, Operator.Ends, Sign.StringNegative, "Z"))))));

    [Test]
    public void Encode_GivenNothing_ReadsBackNothing() => AssertRoundTrips(And(Rules()));

    [Test]
    public void Encode_GivenRulesAndGroups_WritesRulesFirst()
    {
        var group = And(Rules(new StringRule(StringFields.Genre, Operator.Is, Sign.StringPositive, "Jazz")));
        var rule = new IntRule(IntFields.Year, Operator.Is, Sign.IntPositive, 2000, null);

        var result = CriteriaEncoder.Encode(And(Rules(rule), group));

        new EncodedCriteria(result).Rules[0].Field.Should().Be((int) IntFields.Year);
    }

    private static readonly Conjunction _group =
        Or(Rules(new StringRule(StringFields.Genre, Operator.Is, Sign.StringPositive, "Jazz")));

    private static readonly IntRule _rule = new(IntFields.Year, Operator.Is, Sign.IntPositive, 2000, null);

    /// <summary>
    /// Criteria with a group, and then a rule. This is an order that can't be told from the one with a rule and then a
    /// group once it is read.
    /// </summary>
    private static byte[] GroupThenRule()
    {
        var group = OnlyRule(CriteriaEncoder.Encode(And(Rules(), _group))).Bytes;
        var rule = OnlyRule(CriteriaEncoder.Encode(And(Rules(_rule)))).Bytes;

        return SmartPlaylistTestData.ListOfRules(2, false, group, rule);
    }

    [Test]
    public void Encode_GivenTheExistingCriteria_KeepsTheOrderOfRulesAndGroups()
    {
        var existing = GroupThenRule();
        var conjunction = CriteriaParser.Parse(existing);

        CriteriaEncoder.Encode(conjunction).Should().NotEqual(existing, "it would put the rule first");
        CriteriaEncoder.Encode(conjunction, existing).Should().Equal(existing);
    }

    [Test]
    public void Encode_GivenAnEditedListAndTheExistingCriteria_KeepsTheOrderOfOtherLists()
    {
        var existing = GroupThenRule();
        var conjunction = CriteriaParser.Parse(existing);

        // a rule is added to the group, which doesn't change the order of the list that it is in
        var edited = conjunction with
        {
            SubConjunctions = [conjunction.SubConjunctions.Single() with
            {
                Rules = Rules(_group.Rules.Single(),
                    new StringRule(StringFields.Artist, Operator.Is, Sign.StringPositive, "Added"))
            }]
        };

        var result = CriteriaEncoder.Encode(edited, existing);

        new EncodedCriteria(result).Rules[0].Field.Should().Be(0, "the group is still first");
        CriteriaParser.Parse(result).Should().BeEquivalentTo(edited, o => o.IncludingAllRuntimeProperties());
    }

    [Test]
    public void Encode_GivenExistingCriteriaThatDoesNotMatchTheListsInIt_WritesRulesFirst()
    {
        var existing = GroupThenRule();

        // the list now has two rules and no group, which isn't what the existing criteria has
        var result = CriteriaEncoder.Encode(And(Rules(_rule, _rule)), existing);

        CriteriaParser.Parse(result).Rules.Should().HaveCount(2);
    }

    [TestCase(new byte[0])]
    [TestCase(new byte[] {1, 2, 3})]
    public void Encode_GivenExistingCriteriaThatIsNotCriteria_IgnoresIt(byte[] existing)
    {
        var conjunction = And(Rules(_rule), _group);

        CriteriaEncoder.Encode(conjunction, existing).Should().Equal(CriteriaEncoder.Encode(conjunction));
    }

    #endregion

    #region rejecting rules

    // what is wrong with each kind of rule is tested in ConjunctionValidatorTests
    [Test]
    public void Encode_GivenRulesThatCantBeStored_ThrowsWithWhatIsWrong()
    {
        var act = () => CriteriaEncoder.Encode(And(Rules(
            new StringRule(StringFields.Artist, Operator.Greater, Sign.StringPositive, "x"))));

        act.Should().Throw<InvalidConjunctionException>().Which.Errors.Should().ContainSingle()
            .Which.Path.Should().Be("Rules[0]");
    }

    #endregion
}

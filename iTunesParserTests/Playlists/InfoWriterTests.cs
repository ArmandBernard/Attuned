using iTunesParserTests.Xml.TestPlaylists;
using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Limits;
using iTunesSmartParser.Playlists;
using iTunesSmartParser.Validation;

namespace iTunesParserTests.Playlists;

[TestFixture]
public class InfoWriterTests
{
    // a byte that no known setting is at, filled with something that isn't what any setting would write
    private const byte UNKNOWN = 0xAB;

    private static byte[] InfoOf(string playlistXml) => SmartPlaylistTestData.Blobs(playlistXml).Info;

    private static SmartPlaylistInformation ParseInfo(byte[] info)
    {
        var helper = new InfoHelper(info);

        return new SmartPlaylistInformation(
            new Limit(helper.IsLimited, helper.LimitUnits, helper.LimitNumber, helper.OnlyChecked, helper.SortBy,
                helper.SortDescending),
            helper.Match ? new Conjunction(ConjunctionType.And, [], []) : null,
            helper.LiveUpdate);
    }

    private static byte[] FilledWithUnknown()
    {
        var info = new byte[InfoWriter.LENGTH];
        Array.Fill(info, UNKNOWN);
        return info;
    }

    private static IEnumerable<int> ChangedOffsets(byte[] before, byte[] after) =>
        Enumerable.Range(0, before.Length).Where(i => before[i] != after[i]);

    #region matching what iTunes writes

    [TestCaseSource(typeof(SmartPlaylistTestData), nameof(SmartPlaylistTestData.SmartPlaylists))]
    public void Encode_GivenTheInfoThatITunesWrote_GivesTheSameBytes(string playlistXml)
    {
        var info = InfoOf(playlistXml);

        InfoWriter.Encode(info, ParseInfo(info)).Should().Equal(info);
    }

    [TestCaseSource(typeof(SmartPlaylistTestData), nameof(SmartPlaylistTestData.SmartPlaylists))]
    public void Encode_ForANewPlaylist_IsTheSameAsITunesExceptForOneByteNothingIsKnownAbout(string playlistXml)
    {
        var info = InfoOf(playlistXml);

        var result = InfoWriter.Encode(ParseInfo(info));

        // iTunes sets a byte in about a third of playlists. See InfoWriter.
        ChangedOffsets(info, result).Should().BeSubsetOf([EncodedInfo.UNEXPLAINED_OFFSET]);
    }

    [Test]
    public void Encode_ForALimitThatTakesTheLeast_HasTheBytesITunesGives()
    {
        // The playlist was made limited to 25 items, selected by the least recently played
        var expected = InfoOf(SmartPlaylistTestData.Load("TestJapanese"));

        new EncodedInfo(expected).TakesLeast.Should().BeTrue();

        var result = InfoWriter.Encode(new SmartPlaylistInformation(
            new Limit(true, LimitUnits.Items, 25, false, SelectionMethods.RecentlyPlayed, false),
            new Conjunction(ConjunctionType.Or, [], []), true));

        result.Should().Equal(expected);
    }

    [Test]
    public void Encode_ForANewPlaylist_HasTheBytesITunesGives()
    {
        // The playlist "Most played" in iTunes: live, no rules, limited to 50 items by most often played
        var expected = InfoOf(SmartPlaylistTestData.Load("MostPlayed"));

        var result = InfoWriter.Encode(new SmartPlaylistInformation(
            new Limit(true, LimitUnits.Items, 50, false, SelectionMethods.OftenPlayed, true), null, true));

        result.Should().Equal(expected);
    }

    #endregion

    #region changing known values

    [Test]
    public void SetLimit_OnlyChangesTheBytesAboutTheLimit()
    {
        var original = FilledWithUnknown();

        var result = InfoWriter.SetLimit(original,
            new Limit(true, LimitUnits.GB, 7, true, SelectionMethods.RecentlyAdded, false));

        ChangedOffsets(original, result).Should().BeSubsetOf(EncodedInfo.LimitOffsets);
    }

    [Test]
    public void SetLimit_IsReadBackTheSame()
    {
        var limit = new Limit(true, LimitUnits.Hours, 2000, true, SelectionMethods.LowestRating, false);

        var result = InfoWriter.SetLimit(InfoWriter.NewInfo(), limit);

        ParseInfo(result).Limit.Should().Be(limit);
    }

    [Test]
    public void SetLimit_StoresTheAmountAsFourBigEndianBytes() =>
        new EncodedInfo(InfoWriter.SetLimit(InfoWriter.NewInfo(),
                new Limit(true, LimitUnits.Items, 2000, false, SelectionMethods.Random, true)))
            .Amount.Should().Be(2000);

    [TestCase(LimitUnits.Minutes, 1)]
    [TestCase(LimitUnits.MB, 2)]
    [TestCase(LimitUnits.Items, 3)]
    [TestCase(LimitUnits.Hours, 4)]
    [TestCase(LimitUnits.GB, 5)]
    public void SetLimit_StoresTheUnits(LimitUnits units, byte expected) =>
        new EncodedInfo(InfoWriter.SetLimit(InfoWriter.NewInfo(),
                new Limit(true, units, 1, false, SelectionMethods.Random, true)))
            .Units.Should().Be(expected);

    [TestCase(true, false)]
    [TestCase(false, true)]
    public void SetLimit_StoresWhetherTheMostOrTheLeastIsTaken(bool descending, bool takesLeast) =>
        new EncodedInfo(InfoWriter.SetLimit(InfoWriter.NewInfo(),
                new Limit(true, LimitUnits.Items, 1, false, SelectionMethods.Name, descending)))
            .TakesLeast.Should().Be(takesLeast);

    // what is wrong with a limit is tested in LimitValidatorTests
    [Test]
    public void SetLimit_GivenALimitThatCantBeStored_Throws()
    {
        var act = () => InfoWriter.SetLimit(InfoWriter.NewInfo(),
            new Limit(true, LimitUnits.Items, -1, false, SelectionMethods.Random, true));

        act.Should().Throw<InvalidLimitException>().Which.Errors.Should().ContainSingle().Which.Path.Should().Be("Amount");
    }

    [TestCase(true)]
    [TestCase(false)]
    public void SetLiveUpdating_OnlyChangesTheLiveUpdatingByte(bool live)
    {
        var original = FilledWithUnknown();

        var result = InfoWriter.SetLiveUpdating(original, live);

        ChangedOffsets(original, result).Should().BeSubsetOf(EncodedInfo.LiveUpdatingOffsets);
        new EncodedInfo(result).LiveUpdating.Should().Be(live);
    }

    [TestCase(true)]
    [TestCase(false)]
    public void SetMatching_OnlyChangesTheMatchingByte(bool matching)
    {
        var original = FilledWithUnknown();

        var result = InfoWriter.SetMatching(original, matching);

        ChangedOffsets(original, result).Should().BeSubsetOf(EncodedInfo.MatchingOffsets);
        new EncodedInfo(result).Matching.Should().Be(matching);
    }

    [Test]
    public void Encode_KeepsEveryByteThatIsNotUnderstood()
    {
        var original = FilledWithUnknown();

        var result = InfoWriter.Encode(original, new SmartPlaylistInformation(
            new Limit(true, LimitUnits.Items, 25, true, SelectionMethods.Genre, false),
            new Conjunction(ConjunctionType.Or, [], []), true));

        ChangedOffsets(original, result).Should().BeSubsetOf(
            [.. EncodedInfo.LiveUpdatingOffsets, .. EncodedInfo.MatchingOffsets, .. EncodedInfo.LimitOffsets]);
        var info = new EncodedInfo(result);
        info.AlwaysSeven.Should().Be(UNKNOWN);
        info.Unexplained.Should().Be(UNKNOWN);
    }

    [Test]
    public void Setters_DoNotChangeTheInfoTheyAreGiven()
    {
        var original = InfoWriter.NewInfo();
        var copy = (byte[]) original.Clone();

        InfoWriter.SetLimit(original, new Limit(true, LimitUnits.GB, 5, true, SelectionMethods.Album, false));
        InfoWriter.SetLiveUpdating(original, true);
        InfoWriter.SetMatching(original, true);

        original.Should().Equal(copy);
    }

    [Test]
    public void SetLiveUpdating_GivenInfoOfTheWrongLength_Throws()
    {
        var act = () => InfoWriter.SetLiveUpdating(new byte[10], true);

        act.Should().Throw<ArgumentException>().WithMessage("*112 bytes*");
    }

    #endregion

    [Test]
    public void NewInfo_IsAllZerosExceptForTheSevenITunesAlwaysWrites()
    {
        var info = InfoWriter.NewInfo();

        info.Should().HaveCount(112);
        info.Select((value, index) => (value, index)).Where(x => x.value != 0).Should()
            .BeEquivalentTo([(value: (byte) 7, index: EncodedInfo.ALWAYS_SEVEN_OFFSET)]);
    }
}

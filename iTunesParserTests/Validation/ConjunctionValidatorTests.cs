using iTunesParserTests.Xml.TestPlaylists;
using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;
using iTunesSmartParser.Data.Rules;
using iTunesSmartParser.Fields;
using iTunesSmartParser.Playlists;
using iTunesSmartParser.Validation;

namespace iTunesParserTests.Validation;

[TestFixture]
public class ConjunctionValidatorTests
{
    private static Conjunction And(params IRule[] rules) => new(ConjunctionType.And, [], rules);

    private static Conjunction And(IList<Conjunction> groups, params IRule[] rules) =>
        new(ConjunctionType.And, groups, rules);

    private static IReadOnlyList<ValidationError> Validate(params IRule[] rules) =>
        ConjunctionValidator.Validate(And(rules));

    private static readonly DateTime _fine = new(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    #region what is allowed

    [TestCaseSource(typeof(SmartPlaylistTestData), nameof(SmartPlaylistTestData.SmartPlaylists))]
    public void Validate_GivenTheRulesOfAPlaylistThatITunesWrote_FindsNothingWrong(string playlistXml)
    {
        var (_, criteria) = SmartPlaylistTestData.Blobs(playlistXml);

        ConjunctionValidator.Validate(CriteriaParser.Parse(criteria)).Should().BeEmpty();
    }

    [Test]
    public void Validate_GivenOneOfEachKindOfRule_FindsNothingWrong() =>
        Validate(
            new StringRule(StringFields.Artist, Operator.Contains, Sign.StringNegative, "x"),
            new IntRule(IntFields.Year, Operator.Greater, Sign.IntPositive, 1990, null),
            new IntRule(IntFields.Rating, Operator.Other, Sign.IntPositive, 3, 5),
            new DateRule(DateFields.DateAdded, Operator.Other, Sign.IntPositive, _fine, _fine.AddDays(1)),
            new TimeSpanRule(DateFields.LastPlayed, Operator.Other, Sign.IntNegative, TimeSpan.FromDays(14)),
            new BooleanRule(BoolFields.Checked, Operator.Is, Sign.IntNegative),
            new DictionaryRule(DictionaryFields.MediaKind, Operator.Other, Sign.IntPositive, "Undesired Music"))
            .Should().BeEmpty();

    [Test]
    public void Validate_GivenNoRules_FindsNothingWrong() => ConjunctionValidator.Validate(And()).Should().BeEmpty();

    #endregion

    #region operators and signs

    [TestCase(Operator.Greater)]
    [TestCase(Operator.Less)]
    [TestCase(Operator.Other)]
    public void Validate_GivenAStringRuleWithAnOperatorForNumbers_SaysWhichAreAllowed(Operator @operator) =>
        Validate(new StringRule(StringFields.Artist, @operator, Sign.StringPositive, "x")).Should().ContainSingle()
            .Which.Message.Should().Be(
                $"StringRule can't use the operator {@operator}. It can use Is, Contains, Starts, Ends.");

    [Test]
    public void Validate_GivenAStringRuleWithASignForNumbers_SaysWhichAreAllowed() =>
        Validate(new StringRule(StringFields.Artist, Operator.Is, Sign.IntPositive, "x")).Should().ContainSingle()
            .Which.Message.Should().Be("StringRule can't use the sign IntPositive. It can use StringPositive, StringNegative.");

    [Test]
    public void Validate_GivenANumberRuleWithASignForStrings_SaysWhichAreAllowed() =>
        Validate(new IntRule(IntFields.Year, Operator.Is, Sign.StringPositive, 1, null)).Should().ContainSingle()
            .Which.Message.Should().Be("IntRule can't use the sign StringPositive. It can use IntPositive, IntNegative.");

    [TestCase(Operator.Contains)]
    [TestCase(Operator.Starts)]
    public void Validate_GivenANumberRuleWithAStringOperator_FindsAProblem(Operator @operator) =>
        Validate(new IntRule(IntFields.Year, @operator, Sign.IntPositive, 1, null)).Should().ContainSingle()
            .Which.Message.Should().StartWith($"IntRule can't use the operator {@operator}");

    [TestCase(Operator.Is)]
    [TestCase(Operator.Greater)]
    public void Validate_GivenATimeSpanThatIsNotInTheLast_FindsAProblem(Operator @operator) =>
        Validate(new TimeSpanRule(DateFields.DateAdded, @operator, Sign.IntPositive, TimeSpan.FromDays(1)))
            .Should().ContainSingle().Which.Message.Should().StartWith("TimeSpanRule can't use the operator");

    [Test]
    public void Validate_GivenABooleanThatIsNotIs_FindsAProblem() =>
        Validate(new BooleanRule(BoolFields.Checked, Operator.Less, Sign.IntPositive)).Should().ContainSingle()
            .Which.Message.Should().StartWith("BooleanRule can't use the operator Less");

    [Test]
    public void Validate_GivenAnOperatorAndSignThatAreBothWrong_ReportsBoth() =>
        Validate(new StringRule(StringFields.Artist, Operator.Greater, Sign.IntNegative, "x")).Should().HaveCount(2);

    #endregion

    #region values

    [Test]
    public void Validate_GivenANumberRangeWithoutAnEnd_FindsAProblem() =>
        Validate(new IntRule(IntFields.Year, Operator.Other, Sign.IntPositive, 1999, null)).Should().ContainSingle()
            .Which.Message.Should().Be("A range needs two values, but this IntRule has one.");

    [Test]
    public void Validate_GivenADateRangeWithoutAnEnd_FindsAProblem() =>
        Validate(new DateRule(DateFields.DateAdded, Operator.Other, Sign.IntPositive, _fine, null)).Should()
            .ContainSingle().Which.Message.Should().Be("A range needs two values, but this DateRule has one.");

    [Test]
    public void Validate_GivenAnEndThatIsNotNeeded_FindsNothingWrong() =>
        Validate(new IntRule(IntFields.Year, Operator.Greater, Sign.IntPositive, 1999, 2005)).Should().BeEmpty();

    [TestCase(2100)]
    [TestCase(1800)]
    public void Validate_GivenADateThatCantBeStored_FindsAProblem(int year) =>
        Validate(new DateRule(DateFields.DateAdded, Operator.Is, Sign.IntPositive,
                new DateTime(year, 1, 1, 0, 0, 0, DateTimeKind.Utc), null)).Should().ContainSingle()
            .Which.Message.Should().Contain("Dates must be between 1904 and 2040");

    [Test]
    public void Validate_GivenARangeEndThatCantBeStored_FindsAProblem() =>
        Validate(new DateRule(DateFields.DateAdded, Operator.Other, Sign.IntPositive, _fine,
            new DateTime(2100, 1, 1, 0, 0, 0, DateTimeKind.Utc))).Should().ContainSingle();

    [TestCase(36)] // hours
    [TestCase(0)]
    [TestCase(-24)]
    public void Validate_GivenATimeSpanThatIsNotWholeDays_FindsAProblem(int hours) =>
        Validate(new TimeSpanRule(DateFields.DateAdded, Operator.Other, Sign.IntPositive, TimeSpan.FromHours(hours)))
            .Should().ContainSingle().Which.Message.Should().Contain("whole number of days, weeks or months");

    [Test]
    public void Validate_GivenAValueThatIsNotInTheList_FindsAProblem() =>
        Validate(new DictionaryRule(DictionaryFields.Love, Operator.Is, Sign.IntPositive, "Adored")).Should()
            .ContainSingle().Which.Message.Should().Be("'Adored' is not a value of Love.");

    [Test]
    public void Validate_GivenARuleAboutAPlaylist_FindsNothingWrong() =>
        Validate(new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntNegative, "0AB4B9146BF18882"))
            .Should().BeEmpty();

    [TestCase("")]
    [TestCase("0AB4")]
    [TestCase("0AB4B9146BF1888G")]
    [TestCase("0AB4B9146BF188820")]
    public void Validate_GivenAPlaylistIdThatIsNotSixteenHexDigits_FindsAProblem(string id) =>
        Validate(new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Is, Sign.IntPositive, id))
            .Should().ContainSingle().Which.Message.Should().Contain("is not a playlist's persistent id");

    [Test]
    public void Validate_GivenARuleAboutAPlaylistThatIsNotIs_FindsAProblem() =>
        Validate(new PlaylistRule(PlaylistFields.PlaylistPersistentId, Operator.Contains, Sign.IntPositive,
                "0AB4B9146BF18882")).Should().ContainSingle()
            .Which.Message.Should().StartWith("PlaylistRule can't use the operator Contains");

    [Test]
    public void Validate_GivenAFieldThatDoesntExist_FindsAProblem() =>
        Validate(new StringRule((StringFields) 0x7f, Operator.Is, Sign.StringPositive, "x")).Should().ContainSingle()
            .Which.Message.Should().Be("127 is not a field that StringFields has.");

    [Test]
    public void Validate_GivenADictionaryFieldThatDoesntExist_OnlyReportsTheField() =>
        Validate(new DictionaryRule((DictionaryFields) 0x7f, Operator.Is, Sign.IntPositive, "x")).Should()
            .ContainSingle().Which.Message.Should().Contain("is not a field");

    #endregion

    #region where problems are

    [Test]
    public void Validate_GivenAProblemInARule_SaysWhichRule()
    {
        var errors = Validate(
            new IntRule(IntFields.Year, Operator.Is, Sign.IntPositive, 1, null),
            new IntRule(IntFields.Year, Operator.Contains, Sign.IntPositive, 1, null),
            new IntRule(IntFields.Year, Operator.Is, Sign.IntPositive, 1, null));

        errors.Should().ContainSingle().Which.Path.Should().Be("Rules[1]");
    }

    [Test]
    public void Validate_GivenAProblemInAGroup_SaysTheWayToIt()
    {
        var bad = new StringRule(StringFields.Artist, Operator.Greater, Sign.StringPositive, "x");
        var good = new StringRule(StringFields.Artist, Operator.Is, Sign.StringPositive, "x");

        var errors = ConjunctionValidator.Validate(And(
            [And(good), And([And(good, bad)], good)],
            good));

        errors.Should().ContainSingle().Which.Path.Should().Be("SubConjunctions[1].SubConjunctions[0].Rules[1]");
    }

    [Test]
    public void Validate_GivenSeveralProblems_ReportsAllOfThem()
    {
        var bad = new StringRule(StringFields.Artist, Operator.Greater, Sign.StringPositive, "x");

        var errors = ConjunctionValidator.Validate(And([And(bad)], bad));

        errors.Select(x => x.Path).Should().BeEquivalentTo("Rules[0]", "SubConjunctions[0].Rules[0]");
    }

    #endregion

    #region throwing

    [Test]
    public void ThrowIfInvalid_GivenValidRules_DoesNotThrow()
    {
        var act = () => ConjunctionValidator.ThrowIfInvalid(
            And(new IntRule(IntFields.Year, Operator.Is, Sign.IntPositive, 1, null)));

        act.Should().NotThrow();
    }

    [Test]
    public void ThrowIfInvalid_GivenInvalidRules_ThrowsWithTheErrorsAndTheirPaths()
    {
        var bad = new StringRule(StringFields.Artist, Operator.Greater, Sign.StringPositive, "x");

        var act = () => ConjunctionValidator.ThrowIfInvalid(And([And(bad)], bad));

        var exception = act.Should().Throw<InvalidConjunctionException>().Which;
        exception.Errors.Should().HaveCount(2);
        exception.Message.Should().Contain("Rules[0]: StringRule can't use the operator Greater")
            .And.Contain("SubConjunctions[0].Rules[0]: StringRule can't use the operator Greater");
    }

    [Test]
    public void InvalidConjunctionException_IsAnArgumentException() =>
        new InvalidConjunctionException([new ValidationError("", "Bad")]).Should().BeAssignableTo<ArgumentException>();

    #endregion
}

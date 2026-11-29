using iTunesSmartParser.Data.Limits;
using iTunesSmartParser.Validation;

namespace iTunesParserTests.Validation;

[TestFixture]
public class LimitValidatorTests
{
    private static Limit ALimit => new(true, LimitUnits.Items, 25, false, SelectionMethods.Random, true);

    [Test]
    public void Validate_GivenALimitThatCanBeStored_FindsNothingWrong() =>
        LimitValidator.Validate(ALimit).Should().BeEmpty();

    [TestCase(LimitUnits.Minutes)]
    [TestCase(LimitUnits.MB)]
    [TestCase(LimitUnits.Items)]
    [TestCase(LimitUnits.Hours)]
    [TestCase(LimitUnits.GB)]
    public void Validate_GivenEachUnit_FindsNothingWrong(LimitUnits units) =>
        LimitValidator.Validate(ALimit with { Units = units }).Should().BeEmpty();

    [TestCase(SelectionMethods.Random)]
    [TestCase(SelectionMethods.Name)]
    [TestCase(SelectionMethods.Album)]
    [TestCase(SelectionMethods.Artist)]
    [TestCase(SelectionMethods.Genre)]
    [TestCase(SelectionMethods.HighestRating)]
    [TestCase(SelectionMethods.LowestRating)]
    [TestCase(SelectionMethods.RecentlyPlayed)]
    [TestCase(SelectionMethods.OftenPlayed)]
    [TestCase(SelectionMethods.RecentlyAdded)]
    public void Validate_GivenEachWayOfSelecting_FindsNothingWrong(SelectionMethods sortBy) =>
        LimitValidator.Validate(ALimit with { SortBy = sortBy }).Should().BeEmpty();

    [Test]
    public void Validate_GivenAnAmountOfZero_FindsNothingWrong() =>
        LimitValidator.Validate(ALimit with { Amount = 0 }).Should().BeEmpty();

    [Test]
    public void Validate_GivenAnUnknownUnit_SaysWhere() =>
        LimitValidator.Validate(ALimit with { Units = (LimitUnits) 9 }).Should().ContainSingle()
            .Which.Should().Be(new ValidationError("Units", "9 is not a unit that a limit can be in."));

    [Test]
    public void Validate_GivenAnUnknownWayOfSelecting_SaysWhere() =>
        LimitValidator.Validate(ALimit with { SortBy = (SelectionMethods) 0x7f }).Should().ContainSingle()
            .Which.Should().Be(new ValidationError("SortBy", "127 is not a way that a limit can select songs."));

    [Test]
    public void Validate_GivenANegativeAmount_SaysWhere() =>
        LimitValidator.Validate(ALimit with { Amount = -1 }).Should().ContainSingle()
            .Which.Should().Be(new ValidationError("Amount", "A limit can't be below 0."));

    [Test]
    public void Validate_GivenSeveralProblems_ReportsAllOfThem() =>
        LimitValidator.Validate(new Limit(true, (LimitUnits) 9, -1, false, (SelectionMethods) 0x7f, true))
            .Select(x => x.Path).Should().BeEquivalentTo("Units", "SortBy", "Amount");

    [Test]
    public void ThrowIfInvalid_GivenAValidLimit_DoesNotThrow()
    {
        var act = () => LimitValidator.ThrowIfInvalid(ALimit);

        act.Should().NotThrow();
    }

    [Test]
    public void ThrowIfInvalid_GivenAnInvalidLimit_ThrowsWithTheErrors()
    {
        var act = () => LimitValidator.ThrowIfInvalid(ALimit with { Amount = -5, Units = (LimitUnits) 9 });

        var exception = act.Should().Throw<InvalidLimitException>().Which;
        exception.Errors.Should().HaveCount(2);
        exception.Message.Should().Contain("Amount: A limit can't be below 0.").And.Contain("Units: 9 is not a unit");
    }

    [Test]
    public void ValidationExceptions_AreArgumentExceptions()
    {
        new InvalidLimitException([new ValidationError("Amount", "Bad")]).Should().BeAssignableTo<ArgumentException>();
        new InvalidConjunctionException([new ValidationError("", "Bad")]).Should().BeAssignableTo<ValidationFailedException>();
    }
}

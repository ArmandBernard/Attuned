using System.Text.Json;
using System.Text.Json.Serialization;
using AttunedWebApi.Converters;
using AttunedWebApi.Dtos.Playlists;
using AttunedWebApi.Dtos.Rules;

namespace AttunedWebTests;

public class RuleDtoJsonConverterTests
{
    // the same as Program.cs, as that is what the front end is talking to
    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = null,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Converters = {new TimeSpanJsonConverter(), new JsonStringEnumConverter(), new OptionJsonConverterFactory()}
    };

    [TestCase("Boolean", """{"Field":"HasArtwork","Operator":"Is","Sign":"Positive"}""", typeof(BooleanRuleDto))]
    [TestCase("Date", """{"Field":"LastPlayed","Operator":"Greater","Sign":"Positive","ValueA":"2020-01-01T00:00:00Z"}""", typeof(DateRuleDto))]
    [TestCase("Dictionary", """{"Field":"MediaKind","Operator":"Is","Sign":"Positive","ValueA":"Music"}""", typeof(DictionaryRuleDto))]
    [TestCase("Int", """{"Field":"Bpm","Operator":"Is","Sign":"Positive","ValueA":100}""", typeof(IntRuleDto))]
    [TestCase("Playlist", """{"Field":"PlaylistPersistentID","Operator":"Is","Sign":"Positive","ValueA":"ABC"}""", typeof(PlaylistRuleDto))]
    [TestCase("String", """{"Field":"Album","Operator":"Contains","Sign":"Positive","ValueA":"a"}""", typeof(StringRuleDto))]
    [TestCase("TimeSpan", """{"Field":"DateAdded","Operator":"Between","Sign":"Positive","ValueA":86400000}""", typeof(TimeSpanRuleDto))]
    [TestCase("Rating", """{"Field":"Rating","Operator":"Between","Sign":"Positive","ValueA":3,"ValueB":5}""", typeof(RatingRuleDto))]
    public void Read_MakesTheTypeOfRuleThatRuleTypeSays(string ruleType, string fields, Type expected)
    {
        var rule = JsonSerializer.Deserialize<IRuleDto>(Json(ruleType, fields), Options);

        rule.Should().BeOfType(expected);
        rule!.RuleType.ToString().Should().Be(ruleType);
    }

    [Test]
    public void Read_DoesNotNeedRuleTypeToBeFirst()
    {
        var rule = JsonSerializer.Deserialize<IRuleDto>(
            """{"Field":"Album","Operator":"Contains","RuleType":"String","Sign":"Positive","ValueA":"a"}""", Options);

        rule.Should().BeOfType<StringRuleDto>();
    }

    [Test]
    public void Write_ThenRead_GivesTheSameRule()
    {
        IRuleDto rule = new StringRuleDto(AttunedWebApi.Dtos.Fields.StringFieldsDto.Album,
            AttunedWebApi.Dtos.Logic.OperatorDto.Contains, AttunedWebApi.Dtos.Logic.SignDto.Negative, "a");

        var json = JsonSerializer.Serialize(rule, Options);

        json.Should().Contain("\"RuleType\":\"String\"").And.Contain("\"ValueA\":\"a\"");
        JsonSerializer.Deserialize<IRuleDto>(json, Options).Should().Be(rule);
    }

    [TestCase("""{"Field":"Album","Operator":"Contains","Sign":"Positive","ValueA":"a"}""")]
    [TestCase("""{"RuleType":"Nonsense","Field":"Album"}""")]
    [TestCase("""{"RuleType":7}""")]
    [TestCase("""{"RuleType":"99"}""")]
    [TestCase("""["String"]""")]
    public void Read_RejectsARuleWithoutAKnownRuleType(string json)
    {
        var act = () => JsonSerializer.Deserialize<IRuleDto>(json, Options);

        act.Should().Throw<JsonException>();
    }

    [Test]
    public void PlaylistPatchDto_ReadsNestedRules()
    {
        // as the front end sends them when a smart playlist is saved
        var dto = JsonSerializer.Deserialize<PlaylistPatchDto>(
            """
            {"Rules":{"Rules":[],"SubConjunctions":[{"Rules":[
              {"Field":"MediaKind","Operator":"Is","RuleType":"Dictionary","Sign":"Positive","ValueA":"Music"},
              {"Field":"Album","Operator":"Contains","RuleType":"String","Sign":"Positive","ValueA":"Ace Attorney 1"},
              {"Field":"Rating","Operator":"Between","RuleType":"Rating","Sign":"Positive","ValueA":3,"ValueB":5}
            ],"SubConjunctions":[],"Type":"Or"}],"Type":"And"}}
            """, Options)!;

        dto.Rules.HasValue.Should().BeTrue();
        var rules = dto.Rules.Value!.SubConjunctions.Single().Rules.ToList();
        rules.Select(x => x.GetType()).Should()
            .Equal(typeof(DictionaryRuleDto), typeof(StringRuleDto), typeof(RatingRuleDto));
    }

    // JSON.stringify leaves out a second value that is undefined, as for any operator that isn't a range
    [Test]
    public void Read_AcceptsARatingWithoutASecondValue()
    {
        var rule = JsonSerializer.Deserialize<IRuleDto>(
            """{"Field":"Rating","Operator":"Is","RuleType":"Rating","Sign":"Positive","ValueA":3}""", Options);

        rule.Should().BeOfType<RatingRuleDto>().Which.ValueB.Should().BeNull();
    }

    private static string Json(string ruleType, string fields) =>
        $$"""{"RuleType":"{{ruleType}}",{{fields.TrimStart('{')}}""";
}

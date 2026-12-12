using System.Reflection;
using AttunedWebApi.Dtos.FieldValues;
using iTunesSmartParser.Fields;
using Reinforced.Typings.Attributes;

namespace AttunedWebTests;

/// <summary>
/// The enums in AttunedWebApi.Dtos.FieldValues exist to give the front-end the values that a dictionary rule can have.
/// A rule sends and receives those values as plain strings, the ones iTunes uses (<see cref="Dictionaries"/>). The enums
/// are a copy of them that has to be kept in step by hand, which these tests check.
/// </summary>
[TestFixture]
public class DictionaryValueDtoTests
{
    private static readonly Dictionary<DictionaryFields, Type> _enumsByField = new()
    {
        {DictionaryFields.MediaKind, typeof(MediaDto)},
        {DictionaryFields.Location, typeof(LocationDto)},
        {DictionaryFields.iCloudStatus, typeof(iCloudStatusDto)},
        {DictionaryFields.Love, typeof(LoveDto)},
        {DictionaryFields.AlbumLove, typeof(LoveDto)},
    };

    private static IEnumerable<DictionaryFields> Fields => Enum.GetValues<DictionaryFields>();

    /// <summary>
    /// What the member is in TypeScript, and so what the front-end sends: the TsValue if there is one, as that's what
    /// the generated enum uses, and the name if not
    /// </summary>
    private static string TypeScriptValue(FieldInfo member) =>
        member.GetCustomAttribute<TsValueAttribute>()?.Initializer ?? member.Name;

    private static string[] EnumValues(Type enumType) => enumType
        .GetFields(BindingFlags.Public | BindingFlags.Static)
        .Select(TypeScriptValue)
        .ToArray();

    [TestCaseSource(nameof(Fields))]
    public void EveryDictionaryField_HasAnEnumOfItsValues(DictionaryFields field)
    {
        _enumsByField.Should().ContainKey(field,
            "the front-end needs the values that a rule about {0} can have", field);
    }

    [TestCaseSource(nameof(Fields))]
    public void EnumValues_AreTheValuesThatITunesUses(DictionaryFields field)
    {
        var enumValues = EnumValues(_enumsByField[field]);
        var iTunesValues = Dictionaries.For(field).Values.Distinct().ToArray();

        // The rule keeps the value as a string, so a value that iTunes doesn't have can't be saved, and one that the enum
        // doesn't have can't be chosen. Media kinds have "Music" twice, which is why the values are compared as sets.
        enumValues.Should().BeEquivalentTo(iTunesValues);
    }
}

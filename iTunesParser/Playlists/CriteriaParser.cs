using iTunesSmartParser.Data;
using iTunesSmartParser.Data.Logic;
using iTunesSmartParser.Data.Rules;
using iTunesSmartParser.Fields;

namespace iTunesSmartParser.Playlists;

public static class CriteriaParser
{
    private class StackItem(int numberOfSubConjunctions, Conjunction conjunction)
    {
        public int NumberOfSubConjunctions = numberOfSubConjunctions;
        public readonly Conjunction Conjunction = conjunction;
    }

    public static Conjunction Parse(byte[] criteria)
    {
        var criteriaHelper = new CriteriaHelper(criteria);

        var offset = CriteriaHelper.StartingOffset;

        // is it an "or" (any) or "and" (all) general statement?
        var mainConjunction = new Conjunction(Type: criteriaHelper.LogicType,
            SubConjunctions: new List<Conjunction>(), Rules: new List<IRule>());

        var subStack = new Stack<StackItem>();

        var currentConjunction = mainConjunction;

        while (true)
        {
            // if there's anything left on the substack
            if (subStack.Count > 0)
            {
                // if there is nothing left to read in the subexpression
                if (subStack.Peek().NumberOfSubConjunctions == 0)
                {
                    subStack.Pop();

                    // if there are more subconjunctions to handle
                    if (subStack.Count > 0)
                    {
                        // move onto the next one
                        currentConjunction = subStack.Peek().Conjunction;
                    }
                    else
                    {
                        // move back up to the main conjunction
                        currentConjunction = mainConjunction;
                    }
                }
                else
                {
                    // decrease the number of subexpressions
                    subStack.Peek().NumberOfSubConjunctions--;
                }
            }

            // if you're are the end of the criteria, end
            if (offset >= criteria.Length)
            {
                break;
            }

            var field = criteriaHelper.Field(offset);

            var logicRule = criteriaHelper.GetRule(offset);

            var logicSign = criteriaHelper.GetSign(offset);

            IRule? rule = null;

            // is this a string field
            if (Enum.IsDefined(typeof(StringFields), field))
            {
                var content = criteriaHelper.ReadStringContent(offset);

                rule = new StringRule(Field: (StringFields) field, Operator: logicRule, Sign: logicSign,
                    Value: content);

                offset = CriteriaHelper.PostStringOffset(offset, content);
            }
            else if (Enum.IsDefined(typeof(IntFields), field))
            {
                rule = new IntRule(Field: (IntFields) field, Operator: logicRule, Sign: logicSign,
                    ValueA: criteriaHelper.IntA(offset), // Only range rule has two values.
                    ValueB: criteriaHelper.IsRangeField(offset) ? criteriaHelper.IntB(offset) : null);

                offset = CriteriaHelper.PostFixedLengthFieldOffset(offset);
            }
            else if (Enum.IsDefined(typeof(DateFields), field))
            {
                if (criteriaHelper.IsTimeSpanRule(offset))
                {
                    rule = new TimeSpanRule(Field: (DateFields) field, Operator: Operator.Other, Sign: logicSign,
                        Value: TimeSpan.FromSeconds(
                            (int) criteriaHelper.TimeUnits(offset) * criteriaHelper.TimeSpanValue(offset)));
                }
                else
                {
                    rule = new DateRule(Field: (DateFields) field, Operator: logicRule, Sign: logicSign,
                        ValueA: criteriaHelper.DateA(offset), // Only range rule has two values.
                        ValueB: criteriaHelper.IsRangeField(offset) ? criteriaHelper.DateB(offset) : null);
                }
                offset = CriteriaHelper.PostFixedLengthFieldOffset(offset);
            }
            else if (Enum.IsDefined(typeof(BoolFields), field))
            {
                rule = new BooleanRule(Field: (BoolFields) field,
                    Operator: Operator.Is,
                    Sign: criteriaHelper.IsTrueBoolean(offset) ? Sign.IntPositive : Sign.IntNegative); // positive means true

                offset = CriteriaHelper.PostFixedLengthFieldOffset(offset);
            }
            else if (Enum.IsDefined(typeof(DictionaryFields), field))
            {
                var dictionaryField = (DictionaryFields) field;
                var number = (int) criteriaHelper.IntA(offset);

                // iTunes stores "is" for some media kinds as one of a list, which is the same to a person
                var dictionaryOperator = logicRule == Operator.Other && criteriaHelper.IsListField(offset) &&
                                         Dictionaries.IsStoredAsList(dictionaryField, number)
                    ? Operator.Is
                    : logicRule;

                rule = new DictionaryRule(Field: dictionaryField, Operator: dictionaryOperator, Sign: logicSign,
                    Value: Dictionaries.For(dictionaryField)[number]);

                offset = CriteriaHelper.PostFixedLengthFieldOffset(offset);
            }
            else if (Enum.IsDefined(typeof(PlaylistFields), field))
            {
                rule = new PlaylistRule(Field: (PlaylistFields) field, Operator: logicRule, Sign: logicSign,
                    Value: criteriaHelper.PlaylistId(offset));

                offset = CriteriaHelper.PostFixedLengthFieldOffset(offset);
            }

            if (rule != null)
            {
                currentConjunction.Rules.Add(rule);

                continue;
            }

            if (!criteriaHelper.KeepReading(offset))
            {
                break;
            }

            // if field is null, reached the statement 
            if (field == 0)
            {
                // determine the number of subexpressions in the current statement
                var numberOfSubExpressions = criteriaHelper.NumberOfSubExpressions(offset);

                var childConjunction = new Conjunction(Type: criteriaHelper.SubLogicType(offset),
                    SubConjunctions: new List<Conjunction>(), Rules: new List<IRule>());

                currentConjunction.SubConjunctions.Add(childConjunction);

                subStack.Push(new StackItem(numberOfSubExpressions, childConjunction));

                // interrupt current conjunction
                currentConjunction = childConjunction;

                // increase offset for next loop
                offset = CriteriaHelper.PostSubExpressionOffset(offset);
            }
            else
            {
                throw new Exception($"Unhandled field code: {field}");
            }
        }

        return mainConjunction;
    }
}
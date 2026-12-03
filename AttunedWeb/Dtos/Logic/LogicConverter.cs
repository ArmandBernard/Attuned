using iTunesSmartParser.Data.Logic;

namespace AttunedWebApi.Dtos.Logic;

public static class LogicConverter
{
    public static SignDto ToDto(this Sign sign)
    {
        return sign switch
        {
            Sign.IntPositive => SignDto.Positive,
            Sign.StringPositive => SignDto.Positive,
            Sign.IntNegative => SignDto.Negative,
            Sign.StringNegative => SignDto.Negative,
            _ => throw new ArgumentOutOfRangeException(nameof(sign), sign, null)
        };
    }

    /// <summary>
    /// Only string rules use the string signs. Every other kind of rule uses the number signs.
    /// </summary>
    public static Sign ToSign(this SignDto sign, bool isStringRule)
    {
        return (sign, isStringRule) switch
        {
            (SignDto.Positive, true) => Sign.StringPositive,
            (SignDto.Negative, true) => Sign.StringNegative,
            (SignDto.Positive, false) => Sign.IntPositive,
            (SignDto.Negative, false) => Sign.IntNegative,
            _ => throw new ArgumentOutOfRangeException(nameof(sign), sign, null)
        };
    }

    public static Operator ToOperator(this OperatorDto operatorDto)
    {
        return operatorDto switch
        {
            OperatorDto.Between => Operator.Other,
            OperatorDto.Is => Operator.Is,
            OperatorDto.Contains => Operator.Contains,
            OperatorDto.Starts => Operator.Starts,
            OperatorDto.Ends => Operator.Ends,
            OperatorDto.Greater => Operator.Greater,
            OperatorDto.Less => Operator.Less,
            _ => throw new ArgumentOutOfRangeException(nameof(operatorDto), operatorDto, null)
        };
    }

    public static OperatorDto ToDto(this Operator operatorEnum)
    {
        return operatorEnum switch
        {
            Operator.Other => OperatorDto.Between,
            Operator.Is => OperatorDto.Is,
            Operator.Contains => OperatorDto.Contains,
            Operator.Starts => OperatorDto.Starts,
            Operator.Ends => OperatorDto.Ends,
            Operator.Greater => OperatorDto.Greater,
            Operator.Less => OperatorDto.Less,
            _ => throw new ArgumentOutOfRangeException(nameof(operatorEnum), operatorEnum, null)
        };
    }
}
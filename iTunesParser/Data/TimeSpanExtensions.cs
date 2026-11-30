namespace iTunesSmartParser.Data;

public static class TimeSpanExtensions
{
    private static readonly TimeUnits[] _largestFirst = [TimeUnits.Months, TimeUnits.Weeks, TimeUnits.Days];

    /// <summary>
    /// A time span in a smart playlist is a number of one unit. This is the largest unit that the span is a whole number
    /// of, so 14 days is "2 weeks". It is null if there isn't one, which is the case for 0 and for less than a day.
    /// </summary>
    public static TimeUnits? LargestWholeUnit(this TimeSpan span)
    {
        var seconds = (long) span.TotalSeconds;

        foreach (var unit in _largestFirst)
        {
            if (seconds > 0 && seconds % (int) unit == 0)
            {
                return unit;
            }
        }

        return null;
    }
}

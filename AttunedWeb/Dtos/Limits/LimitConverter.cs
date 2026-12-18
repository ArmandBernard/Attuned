using iTunesSmartParser.Data.Limits;

namespace AttunedWebApi.Dtos.Limits;

public static class LimitConverter
{
    public static LimitDto ToDto(this Limit limit)
    {
        return new LimitDto
        {
            IsLimited = limit.IsLimited,
            OnlyChecked = limit.OnlyChecked,
            SortField = limit.SortBy.ToDto(),
            SortDirection = limit.SortBy switch
            {
                SelectionMethods.HighestRating => SortDirection.Descending,
                SelectionMethods.LowestRating => SortDirection.Ascending,
                _ => limit.SortByDescending ? SortDirection.Descending : SortDirection.Ascending
            },
            Units = limit.Units.ToDto(),
            Amount = limit.Amount
        };
    }

    public static Limit ToLimit(this LimitDto limitDto)
    {
        return new Limit(
            limitDto.IsLimited,
            limitDto.Units.ToUnits(),
            limitDto.Amount,
            limitDto.OnlyChecked,
            limitDto.SortField.ToSelectionMethod(limitDto.SortDirection),
            limitDto.SortDirection switch
            {
                SortDirection.Descending => true,
                SortDirection.Ascending => false,
                _ => throw new ArgumentOutOfRangeException(nameof(limitDto), limitDto.SortDirection, null)
            });
    }

    private static SortFieldDto ToDto(this SelectionMethods method) => method switch
    {
        SelectionMethods.Random => SortFieldDto.Random,
        SelectionMethods.Name => SortFieldDto.Name,
        SelectionMethods.Album => SortFieldDto.Album,
        SelectionMethods.Artist => SortFieldDto.Artist,
        SelectionMethods.Genre => SortFieldDto.Genre,
        SelectionMethods.HighestRating => SortFieldDto.Rating,
        SelectionMethods.LowestRating => SortFieldDto.Rating,
        SelectionMethods.RecentlyPlayed => SortFieldDto.LastPlayed,
        SelectionMethods.OftenPlayed => SortFieldDto.PlayCount,
        SelectionMethods.RecentlyAdded => SortFieldDto.DateAdded,
        _ => throw new ArgumentOutOfRangeException(nameof(method), method, null)
    };

    private static SelectionMethods ToSelectionMethod(this SortFieldDto field, SortDirection direction) => field switch
    {
        SortFieldDto.Random => SelectionMethods.Random,
        SortFieldDto.Name => SelectionMethods.Name,
        SortFieldDto.Album => SelectionMethods.Album,
        SortFieldDto.Artist => SelectionMethods.Artist,
        SortFieldDto.Genre => SelectionMethods.Genre,
        SortFieldDto.Rating => direction == SortDirection.Descending
            ? SelectionMethods.HighestRating
            : SelectionMethods.LowestRating,
        SortFieldDto.LastPlayed => SelectionMethods.RecentlyPlayed,
        SortFieldDto.PlayCount => SelectionMethods.OftenPlayed,
        SortFieldDto.DateAdded => SelectionMethods.RecentlyAdded,
        _ => throw new ArgumentOutOfRangeException(nameof(field), field, null)
    };

    private static LimitUnitsDto ToDto(this LimitUnits units) => units switch
    {
        LimitUnits.Minutes => LimitUnitsDto.Minutes,
        LimitUnits.MB => LimitUnitsDto.MB,
        LimitUnits.Items => LimitUnitsDto.Items,
        LimitUnits.Hours => LimitUnitsDto.Hours,
        LimitUnits.GB => LimitUnitsDto.GB,
        _ => throw new ArgumentOutOfRangeException(nameof(units), units, null)
    };

    private static LimitUnits ToUnits(this LimitUnitsDto units) => units switch
    {
        LimitUnitsDto.Minutes => LimitUnits.Minutes,
        LimitUnitsDto.MB => LimitUnits.MB,
        LimitUnitsDto.Items => LimitUnits.Items,
        LimitUnitsDto.Hours => LimitUnits.Hours,
        LimitUnitsDto.GB => LimitUnits.GB,
        _ => throw new ArgumentOutOfRangeException(nameof(units), units, null)
    };
}

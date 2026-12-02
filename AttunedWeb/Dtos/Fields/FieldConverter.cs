using iTunesSmartParser.Fields;

namespace AttunedWebApi.Dtos.Fields;

public static class FieldConverter
{
    public static BoolFieldsDto ToDto(this BoolFields fields) => fields switch
    {
        BoolFields.HasArtwork => BoolFieldsDto.HasArtwork,
        BoolFields.Purchased => BoolFieldsDto.Purchased,
        BoolFields.Checked => BoolFieldsDto.Checked,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static BoolFields ToField(this BoolFieldsDto fields) => fields switch
    {
        BoolFieldsDto.HasArtwork => BoolFields.HasArtwork,
        BoolFieldsDto.Purchased => BoolFields.Purchased,
        BoolFieldsDto.Checked => BoolFields.Checked,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static DateFieldsDto ToDto(this DateFields fields) => fields switch
    {
        DateFields.DateAdded => DateFieldsDto.DateAdded,
        DateFields.DateModified => DateFieldsDto.DateModified,
        DateFields.LastPlayed => DateFieldsDto.LastPlayed,
        DateFields.LastSkipped => DateFieldsDto.LastSkipped,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static DateFields ToField(this DateFieldsDto fields) => fields switch
    {
        DateFieldsDto.DateAdded => DateFields.DateAdded,
        DateFieldsDto.DateModified => DateFields.DateModified,
        DateFieldsDto.LastPlayed => DateFields.LastPlayed,
        DateFieldsDto.LastSkipped => DateFields.LastSkipped,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static DictionaryFieldsDto ToDto(this DictionaryFields fields) => fields switch
    {
        DictionaryFields.MediaKind => DictionaryFieldsDto.MediaKind,
        DictionaryFields.Location => DictionaryFieldsDto.Location,
        DictionaryFields.iCloudStatus => DictionaryFieldsDto.iCloudStatus,
        DictionaryFields.Love => DictionaryFieldsDto.Love,
        DictionaryFields.AlbumLove => DictionaryFieldsDto.AlbumLove,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static DictionaryFields ToField(this DictionaryFieldsDto fields) => fields switch
    {
        DictionaryFieldsDto.MediaKind => DictionaryFields.MediaKind,
        DictionaryFieldsDto.Location => DictionaryFields.Location,
        DictionaryFieldsDto.iCloudStatus => DictionaryFields.iCloudStatus,
        DictionaryFieldsDto.Love => DictionaryFields.Love,
        DictionaryFieldsDto.AlbumLove => DictionaryFields.AlbumLove,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static IntFieldsDto ToDto(this IntFields fields) => fields switch
    {
        IntFields.Bpm => IntFieldsDto.Bpm,
        IntFields.BitRate => IntFieldsDto.BitRate,
        IntFields.Compilation => IntFieldsDto.Compilation,
        IntFields.DiskNumber => IntFieldsDto.DiskNumber,
        IntFields.Plays => IntFieldsDto.Plays,
        IntFields.Podcast => IntFieldsDto.Podcast,
        IntFields.SampleRate => IntFieldsDto.SampleRate,
        IntFields.Season => IntFieldsDto.Season,
        IntFields.Size => IntFieldsDto.Size,
        IntFields.Skips => IntFieldsDto.Skips,
        IntFields.Duration => IntFieldsDto.Duration,
        IntFields.MovementNumber => IntFieldsDto.MovementNumber,
        IntFields.TrackNumber => IntFieldsDto.TrackNumber,
        IntFields.Year => IntFieldsDto.Year,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };
    
    public static RatingFieldsDto ToRatingsDto(this IntFields fields) => fields switch
    {
        IntFields.Rating => RatingFieldsDto.Rating,
        IntFields.AlbumRating => RatingFieldsDto.AlbumRating,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static IntFields ToField(this IntFieldsDto fields) => fields switch
    {
        IntFieldsDto.Bpm => IntFields.Bpm,
        IntFieldsDto.BitRate => IntFields.BitRate,
        IntFieldsDto.Compilation => IntFields.Compilation,
        IntFieldsDto.DiskNumber => IntFields.DiskNumber,
        IntFieldsDto.Plays => IntFields.Plays,
        IntFieldsDto.Podcast => IntFields.Podcast,
        IntFieldsDto.SampleRate => IntFields.SampleRate,
        IntFieldsDto.Season => IntFields.Season,
        IntFieldsDto.Size => IntFields.Size,
        IntFieldsDto.Skips => IntFields.Skips,
        IntFieldsDto.Duration => IntFields.Duration,
        IntFieldsDto.MovementNumber => IntFields.MovementNumber,
        IntFieldsDto.TrackNumber => IntFields.TrackNumber,
        IntFieldsDto.Year => IntFields.Year,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static StringFieldsDto ToDto(this StringFields fields) => fields switch
    {
        StringFields.Album => StringFieldsDto.Album,
        StringFields.AlbumArtist => StringFieldsDto.AlbumArtist,
        StringFields.Artist => StringFieldsDto.Artist,
        StringFields.Category => StringFieldsDto.Category,
        StringFields.Comments => StringFieldsDto.Comments,
        StringFields.Composer => StringFieldsDto.Composer,
        StringFields.Description => StringFieldsDto.Description,
        StringFields.Genre => StringFieldsDto.Genre,
        StringFields.Grouping => StringFieldsDto.Grouping,
        StringFields.Kind => StringFieldsDto.Kind,
        StringFields.MovementName => StringFieldsDto.MovementName,
        StringFields.Name => StringFieldsDto.Name,
        StringFields.Show => StringFieldsDto.Show,
        StringFields.SortAlbum => StringFieldsDto.SortAlbum,
        StringFields.SortAlbumArtist => StringFieldsDto.SortAlbumArtist,
        StringFields.SortArtist => StringFieldsDto.SortArtist,
        StringFields.SortComposer => StringFieldsDto.SortComposer,
        StringFields.SortName => StringFieldsDto.SortName,
        StringFields.SortShow => StringFieldsDto.SortShow,
        StringFields.VideoRating => StringFieldsDto.VideoRating,
        StringFields.Work => StringFieldsDto.Work,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static StringFields ToField(this StringFieldsDto fields) => fields switch
    {
        StringFieldsDto.Album => StringFields.Album,
        StringFieldsDto.AlbumArtist => StringFields.AlbumArtist,
        StringFieldsDto.Artist => StringFields.Artist,
        StringFieldsDto.Category => StringFields.Category,
        StringFieldsDto.Comments => StringFields.Comments,
        StringFieldsDto.Composer => StringFields.Composer,
        StringFieldsDto.Description => StringFields.Description,
        StringFieldsDto.Genre => StringFields.Genre,
        StringFieldsDto.Grouping => StringFields.Grouping,
        StringFieldsDto.Kind => StringFields.Kind,
        StringFieldsDto.MovementName => StringFields.MovementName,
        StringFieldsDto.Name => StringFields.Name,
        StringFieldsDto.Show => StringFields.Show,
        StringFieldsDto.SortAlbum => StringFields.SortAlbum,
        StringFieldsDto.SortAlbumArtist => StringFields.SortAlbumArtist,
        StringFieldsDto.SortArtist => StringFields.SortArtist,
        StringFieldsDto.SortComposer => StringFields.SortComposer,
        StringFieldsDto.SortName => StringFields.SortName,
        StringFieldsDto.SortShow => StringFields.SortShow,
        StringFieldsDto.VideoRating => StringFields.VideoRating,
        StringFieldsDto.Work => StringFields.Work,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };

    public static PlaylistFields ToField(this PlaylistFieldsDto fields) => fields switch
    {
        PlaylistFieldsDto.PlaylistPersistentID => PlaylistFields.PlaylistPersistentId,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };
    
    public static IntFields ToField(this RatingFieldsDto fields) => fields switch
    {
        RatingFieldsDto.AlbumRating => IntFields.AlbumRating,
        RatingFieldsDto.Rating => IntFields.Rating,
        _ => throw new ArgumentOutOfRangeException(nameof(fields), fields, null)
    };
}

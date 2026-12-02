using AttunedWebApi.CodeGen;
using Reinforced.Typings.Attributes;

namespace AttunedWebApi.Dtos.FieldValues;

[TypescriptEnum]
public enum MediaDto
{
    Music,
    Movie,
    Podcast,
    Audiobook,
    MusicVideo,
    TvShow,
    HomeVideo,
    iTunesExtras,
    VoiceMemo,
    iTunesU,
    Book,
    BookOrAudiobook,
    UndesiredMusic,
    UndesiredOther,
}